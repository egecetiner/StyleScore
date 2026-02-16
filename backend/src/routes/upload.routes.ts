import { FastifyInstance } from 'fastify';
import { authMiddleware } from '../middleware/auth.js';
import { uploadImageFromBuffer, uploadMediaFromBuffer } from '../config/storage.js';
import { RateLimits } from '../middleware/rateLimiter.js';
import { parseBuffer } from 'music-metadata';
import { logger } from '../utils/logger.js';
import { videoProcessingQueue } from '../jobs/queue.js';
import { prisma } from '../config/database.js';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';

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
   * - Video: max 20 seconds, max 35MB → async processing (remove audio + thumbnail)
   * - Image: max 10MB → sync upload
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
        // ───── IMAGE: Sync upload (same as before) ─────
        if (isImage) {
          const result = await uploadMediaFromBuffer(buffer, mimetype, 'polls');

          return reply.send({
            success: true,
            data: {
              url: result.url,
              publicId: result.publicId,
              resourceType: result.resourceType,
            },
          });
        }

        // ───── VIDEO: Async processing ─────
        // 1. Check video duration
        const metadata = await parseBuffer(buffer);

        if (metadata.format.duration && metadata.format.duration > VIDEO_DURATION_LIMIT) {
          return reply.status(400).send({
            success: false,
            error: 'The video cannot be longer than 20 seconds.',
            errorCode: 'VIDEO_TOO_LONG',
          });
        }

        // 2. Generate a mediaId for tracking
        const mediaId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        // 3. Save raw video to local temp file (avoid Redis memory explosion & GCS roundtrip)
        const tempDir = os.tmpdir();
        const extension = mimetype.split('/')[1] === 'quicktime' ? 'mov' : (mimetype.split('/')[1] || 'mp4');
        const tempFilePath = path.join(tempDir, `${mediaId}.${extension}`);

        try {
          fs.writeFileSync(tempFilePath, buffer);
        } catch (writeErr) {
          logger.error({ err: writeErr, mediaId }, 'Failed to write temp file');
          return reply.status(500).send({
            success: false,
            error: 'Failed to process media upload',
          });
        }

        // 4. Add to BullMQ job queue (pass path, NOT buffer)
        await videoProcessingQueue.add(
          'process-video',
          {
            mediaId,
            userId: request.user!.uid,
            filePath: tempFilePath,
            mimetype,
          },
          {
            jobId: mediaId,
            removeOnComplete: 50,
            removeOnFail: 100,
          }
        );

        logger.info({ mediaId, tempFilePath }, 'Video processing job queued (local file)');

        // 5. Return immediately with processing status
        // Note: tempUrl is omitted because we are skipping the initial GCS upload
        return reply.send({
          success: true,
          data: {
            mediaId,
            status: 'processing',
            resourceType: 'video' as const,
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

  /**
   * Recovery endpoint for video processing status.
   * Used as fallback when socket misses the event (app backgrounded, socket disconnected).
   * NOT intended for polling — frontend uses Socket.IO as primary mechanism.
   */
  fastify.get(
    '/media/:mediaId/status',
    {
      preHandler: [authMiddleware],
      ...RateLimits.auth,
    },
    async (request, reply) => {
      const { mediaId } = request.params as { mediaId: string };

      // Check BullMQ job status first
      const job = await videoProcessingQueue.getJob(mediaId);

      if (!job) {
        return reply.status(404).send({
          success: false,
          error: 'Processing job not found',
        });
      }

      const state = await job.getState();

      if (state === 'completed') {
        // Job completed — return the result from returnvalue or reconstruct
        return reply.send({
          success: true,
          data: {
            status: 'ready',
            ...(job.returnvalue || {}),
          },
        });
      }

      if (state === 'failed') {
        return reply.send({
          success: true,
          data: { status: 'failed' },
        });
      }

      // Still processing (active, waiting, delayed)
      return reply.send({
        success: true,
        data: { status: 'processing' },
      });
    }
  );
}
