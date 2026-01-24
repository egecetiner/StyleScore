import { FastifyInstance } from 'fastify';
import { authMiddleware } from '../middleware/auth.js';
import { generateSignedUploadParams, uploadImage, uploadMedia } from '../config/cloudinary.js';
import { RateLimits } from '../middleware/rateLimiter.js';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';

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
     */
    fastify.post(
        '/media',
        {
            preHandler: [authMiddleware, validateBody(uploadAvatarSchema)],
            ...RateLimits.createPoll,
        },
        async (request, reply) => {
            const { uid } = request.user!;
            const { image } = request.body as { image: string };

            if (!image.startsWith('data:image/') && !image.startsWith('data:video/')) {
                return reply.status(400).send({
                    success: false,
                    error: 'Invalid media format.',
                });
            }

            try {
                const result = await uploadMedia(image, 'polls');

                return reply.send({
                    success: true,
                    data: {
                        url: result.url,
                        publicId: result.publicId,
                        resourceType: result.resourceType,
                    },
                });
            } catch (error) {
                console.error('Upload error:', error);
                return reply.status(500).send({
                    success: false,
                    error: 'Failed to upload media',
                });
            }
        }
    );
}
