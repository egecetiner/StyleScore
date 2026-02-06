import { FastifyInstance } from 'fastify';
import { authMiddleware } from '../middleware/auth.js';
import { generateSignedUploadParams, uploadImage, uploadMedia } from '../config/cloudinary.js';
import { RateLimits } from '../middleware/rateLimiter.js';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { parseBuffer } from 'music-metadata';
import { centerCropTo4x5, extractThumbnail } from '../utils/videoProcessor.js';

const uploadAvatarSchema = z.object({
    image: z.string().min(1), // Base64 encoded image
});

const signedUploadParamsSchema = z.object({
    folder: z.enum(['avatars', 'polls', 'media']).optional().default('avatars'),
});

export async function uploadRoutes(fastify: FastifyInstance): Promise<void> {
    /**
     * Get signed upload params for direct client upload to Cloudinary
     * This is the recommended approach to avoid sending large files through our server
     */
    fastify.get(
        '/signed-params',
        {
            preHandler: [authMiddleware],
            ...RateLimits.auth,
        },
        async (request, reply) => {
            const { folder } = request.query as { folder?: string };
            const params = generateSignedUploadParams(folder || 'avatars');
            return reply.send({ success: true, data: params });
        }
    );

    /**
     * Upload avatar image (server-side upload)
     * Use this for smaller images where direct upload is not needed
     * The image should be base64 encoded
     */
    fastify.post(
        '/avatar',
        {
            preHandler: [authMiddleware, validateBody(uploadAvatarSchema)],
            ...RateLimits.auth,
        },
        async (request, reply) => {
            const { uid } = request.user!;
            const { image } = request.body as { image: string };

            // Validate base64 image
            if (!image.startsWith('data:image/')) {
                return reply.status(400).send({
                    success: false,
                    error: 'Invalid image format. Expected base64 encoded image.',
                });
            }

            try {
                // Upload to Cloudinary with user ID as public ID for easy replacement
                const result = await uploadImage(image, 'avatars', `user_${uid}`);

                return reply.send({
                    success: true,
                    data: {
                        url: result.url,
                        publicId: result.publicId,
                    },
                });
            } catch (error: any) {
                console.error('Upload error:', error);
                return reply.status(500).send({
                    success: false,
                    error: error.message || 'Failed to upload image',
                    details: process.env.NODE_ENV === 'development' ? error.toString() : undefined,
                });
            }
        }
    );

    /**
     * Upload poll media
     * Media constraints:
     * - Video: max 20 seconds, max 30MB
     * - Image: max 10MB
     */
    fastify.post(
        '/media',
        {
            preHandler: [authMiddleware, validateBody(uploadAvatarSchema)],
            ...RateLimits.createPoll,
        },
        async (request, reply) => {
            const { image } = request.body as { image: string };

            const isVideo = image.startsWith('data:video/');
            const isImage = image.startsWith('data:image/');

            if (!isImage && !isVideo) {
                return reply.status(400).send({
                    success: false,
                    error: 'Invalid media format.',
                    errorCode: 'INVALID_FORMAT',
                });
            }

            // Calculate file size from base64 string
            // Base64 increases size by ~33%, so we need to account for that
            // Remove the data URL prefix to get actual base64 content
            const base64Content = image.split(',')[1] || image;
            const fileSizeBytes = Math.ceil((base64Content.length * 3) / 4);

            // Video size limit: 35MB
            const VIDEO_SIZE_LIMIT = 35 * 1024 * 1024; // 25MB in bytes
            // Image size limit: 10MB
            const IMAGE_SIZE_LIMIT = 10 * 1024 * 1024; // 10MB in bytes
            // Video duration limit:20 seconds
            const VIDEO_DURATION_LIMIT = 20; // seconds

            // Check file size before upload
            if (isVideo && fileSizeBytes > VIDEO_SIZE_LIMIT) {
                return reply.status(400).send({
                    success: false,
                    error: 'The video file size cannot exceed 35 MB.',
                    errorCode: 'VIDEO_TOO_LARGE',
                });
            }

            if (isImage && fileSizeBytes > IMAGE_SIZE_LIMIT) {
                return reply.status(400).send({
                    success: false,
                    error: 'The photo file size cannot exceed 10 MB.',
                    errorCode: 'IMAGE_TOO_LARGE',
                });
            }

            try {
                let uploadData = image;
                let thumbnailUrl: string | undefined;

                // Check video duration and apply center crop
                if (isVideo) {
                    const videoBuffer = Buffer.from(base64Content, 'base64');
                    // We assume mp4 based on frontend logic, but music-metadata handles various formats
                    const metadata = await parseBuffer(videoBuffer);

                    if (metadata.format.duration && metadata.format.duration > VIDEO_DURATION_LIMIT) {
                        return reply.status(400).send({
                            success: false,
                            error: 'The video cannot be longer than 20 seconds.',
                            errorCode: 'VIDEO_TOO_LONG',
                        });
                    }

                    // Apply 4:5 center crop using ffmpeg
                    const croppedBuffer = await centerCropTo4x5(videoBuffer);
                    uploadData = `data:video/mp4;base64,${croppedBuffer.toString('base64')}`;

                    // Extract and upload thumbnail
                    try {
                        const thumbnailBuffer = await extractThumbnail(croppedBuffer);
                        const thumbnailData = `data:image/webp;base64,${thumbnailBuffer.toString('base64')}`;
                        const thumbnailResult = await uploadMedia(thumbnailData, 'polls/thumbnails');
                        thumbnailUrl = thumbnailResult.url;
                    } catch (thumbError) {
                        console.error('Thumbnail extraction failed:', thumbError);
                        // Continue without thumbnail - not critical
                    }
                }

                const result = await uploadMedia(uploadData, 'polls');

                return reply.send({
                    success: true,
                    data: {
                        url: result.url,
                        publicId: result.publicId,
                        resourceType: result.resourceType,
                        thumbnailUrl, // Video thumbnail URL
                    },
                });
            } catch (error) {
                console.error('Upload error:', error);
                return reply.status(500).send({
                    success: false,
                    error: 'Failed to upload media',
                    errorCode: 'UPLOAD_FAILED',
                });
            }
        }
    );

    /**
     * Validate poll media (no upload)
     * Used to check constraints before proceeding to preview
     */
    fastify.post(
        '/media/validate',
        {
            preHandler: [authMiddleware, validateBody(uploadAvatarSchema)],
            ...RateLimits.createPoll,
        },
        async (request, reply) => {
            const { image } = request.body as { image: string };

            const isVideo = image.startsWith('data:video/');
            const isImage = image.startsWith('data:image/');

            if (!isImage && !isVideo) {
                return reply.status(400).send({
                    success: false,
                    error: 'Invalid media format.',
                    errorCode: 'INVALID_FORMAT',
                });
            }

            // Calculate file size from base64 string
            const base64Content = image.split(',')[1] || image;
            const fileSizeBytes = Math.ceil((base64Content.length * 3) / 4);

            const VIDEO_SIZE_LIMIT = 35 * 1024 * 1024;
            const IMAGE_SIZE_LIMIT = 10 * 1024 * 1024;
            const VIDEO_DURATION_LIMIT = 20;

            if (isVideo && fileSizeBytes > VIDEO_SIZE_LIMIT) {
                return reply.status(400).send({
                    success: false,
                    error: 'The video file size cannot exceed 35 MB.',
                    errorCode: 'VIDEO_TOO_LARGE',
                });
            }

            if (isImage && fileSizeBytes > IMAGE_SIZE_LIMIT) {
                return reply.status(400).send({
                    success: false,
                    error: 'The photo file size cannot exceed 10 MB.',
                    errorCode: 'IMAGE_TOO_LARGE',
                });
            }

            try {
                if (isVideo) {
                    const videoBuffer = Buffer.from(base64Content, 'base64');
                    const metadata = await parseBuffer(videoBuffer);

                    if (metadata.format.duration && metadata.format.duration > VIDEO_DURATION_LIMIT) {
                        return reply.status(400).send({
                            success: false,
                            error: 'The video cannot be longer than 20 seconds.',
                            errorCode: 'VIDEO_TOO_LONG',
                        });
                    }
                }

                return reply.send({ success: true });
            } catch (error) {
                console.error('Validation error:', error);
                return reply.status(500).send({
                    success: false,
                    error: 'Failed to validate media',
                    errorCode: 'VALIDATION_FAILED',
                });
            }
        }
    );
}
