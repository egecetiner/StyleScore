import { FastifyInstance } from 'fastify';
import { authMiddleware } from '../middleware/auth.js';
import { uploadImageFromBuffer, uploadMediaFromBuffer } from '../config/storage.js';
import { RateLimits } from '../middleware/rateLimiter.js';
import { parseBuffer } from 'music-metadata';
import { centerCropTo4x5, extractThumbnail } from '../utils/videoProcessor.js';
import { logger } from '../utils/logger.js';

export async function uploadRoutes(fastify: FastifyInstance): Promise<void> {
  /**
   * Upload avatar image (multipart/form-data)
   * Accepts a single file field named "file"
   */
  fastify.post(
    '/avatar',
    {
      preHandler: [authMiddleware],
      ...RateLimits.auth,
    },
    async (request, reply) => {
      const { uid } = request.user!;

      const data = await request.file();
      if (!data) {
        return reply.status(400).send({
          success: false,
          error: 'No file uploaded.',
        });
      }

      const buffer = await data.toBuffer();
      const mimetype = data.mimetype;

      if (!mimetype.startsWith('image/')) {
        return reply.status(400).send({
          success: false,
          error: 'Invalid image format. Expected an image file.',
        });
      }

      try {
        const result = await uploadImageFromBuffer(buffer, 'avatars', `user_${uid}`);

        return reply.send({
          success: true,
          data: {
            url: result.url,
            publicId: result.publicId,
          },
        });
      } catch (error: any) {
        logger.error({ err: error }, 'Upload error');
        return reply.status(500).send({
          success: false,
          error: error.message || 'Failed to upload image',
          details: process.env.NODE_ENV === 'development' ? error.toString() : undefined,
        });
      }
    }
  );

  /**
   * Upload poll media (multipart/form-data)
   * Media constraints:
   * - Video: max 20 seconds, max 35MB
   * - Image: max 10MB
   */
  fastify.post(
    '/media',
    {
      preHandler: [authMiddleware],
      ...RateLimits.createPoll,
    },
    async (request, reply) => {
      const data = await request.file();
      if (!data) {
        return reply.status(400).send({
          success: false,
          error: 'No file uploaded.',
          errorCode: 'NO_FILE',
        });
      }

      const buffer = await data.toBuffer();
      const mimetype = data.mimetype;

      const isVideo = mimetype.startsWith('video/');
      const isImage = mimetype.startsWith('image/');

      if (!isImage && !isVideo) {
        return reply.status(400).send({
          success: false,
          error: 'Invalid media format.',
          errorCode: 'INVALID_FORMAT',
        });
      }

      const fileSizeBytes = buffer.length;

      // Video size limit: 35MB
      const VIDEO_SIZE_LIMIT = 35 * 1024 * 1024;
      // Image size limit: 10MB
      const IMAGE_SIZE_LIMIT = 10 * 1024 * 1024;
      // Video duration limit: 20 seconds
      const VIDEO_DURATION_LIMIT = 20;

      // Check file size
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
        let processedBuffer = buffer;
        let thumbnailUrl: string | undefined;

        // Check video duration and apply center crop
        if (isVideo) {
          const metadata = await parseBuffer(buffer);

          if (metadata.format.duration && metadata.format.duration > VIDEO_DURATION_LIMIT) {
            return reply.status(400).send({
              success: false,
              error: 'The video cannot be longer than 20 seconds.',
              errorCode: 'VIDEO_TOO_LONG',
            });
          }

          // Apply 4:5 center crop using ffmpeg
          const croppedBuffer = await centerCropTo4x5(buffer);
          processedBuffer = croppedBuffer;

          // Extract and upload thumbnail
          try {
            const thumbnailBuffer = await extractThumbnail(croppedBuffer);
            const thumbnailResult = await uploadMediaFromBuffer(thumbnailBuffer, 'image/webp', 'polls/thumbnails');
            thumbnailUrl = thumbnailResult.url;
          } catch (thumbError) {
            logger.error({ err: thumbError }, 'Thumbnail extraction failed');
            // Continue without thumbnail - not critical
          }
        }

        const result = await uploadMediaFromBuffer(processedBuffer, mimetype, 'polls');

        return reply.send({
          success: true,
          data: {
            url: result.url,
            publicId: result.publicId,
            resourceType: result.resourceType,
            thumbnailUrl,
          },
        });
      } catch (error) {
        logger.error({ err: error }, 'Upload error');
        return reply.status(500).send({
          success: false,
          error: 'Failed to upload media',
          errorCode: 'UPLOAD_FAILED',
        });
      }
    }
  );
}
