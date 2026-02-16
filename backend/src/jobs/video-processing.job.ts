import { Job } from 'bullmq';
import { removeAudio, extractThumbnail } from '../utils/videoProcessor.js';
import { uploadMediaFromBuffer } from '../config/storage.js';
import { logger } from '../utils/logger.js';
import { getIoInstance } from '../sockets/index.js';

export interface VideoProcessingJobData {
    mediaId: string;
    userId: string; // needed to emit socket event to the right user
    filePath: string; // Local path to the video file
    mimetype: string;
}


export async function videoProcessingProcessor(job: Job<VideoProcessingJobData>): Promise<any> {
    const { mediaId, userId, filePath, mimetype } = job.data;

    logger.info({ mediaId, userId, jobId: job.id, filePath }, 'Starting video processing job');

    try {
        // Step 1: Remove audio (stream copy = very fast)
        // Now removeAudio accepts a file path directly
        const processedBuffer = await removeAudio(filePath);

        // Step 2: Extract thumbnail
        let thumbnailUrl: string | undefined;
        try {
            const thumbnailBuffer = await extractThumbnail(processedBuffer);
            const thumbnailResult = await uploadMediaFromBuffer(thumbnailBuffer, 'image/webp', 'polls/thumbnails');
            thumbnailUrl = thumbnailResult.url;
        } catch (thumbError) {
            logger.error({ err: thumbError, mediaId }, 'Thumbnail extraction failed');
            // Continue without thumbnail - not critical
        }

        // Step 3: Upload processed video to final GCS location
        const result = await uploadMediaFromBuffer(processedBuffer, mimetype, 'polls');

        // Step 4: Emit socket event to the user with processed URLs
        const io = getIoInstance();
        const resultPayload = {
            mediaId,
            status: 'ready' as const,
            url: result.url,
            thumbnailUrl,
            publicId: result.publicId,
            resourceType: 'video' as const,
        };

        if (io) {
            io.to(`user:${userId}`).emit('media:processed', resultPayload);
            logger.info({ mediaId, userId }, 'Emitted media:processed (ready) via socket');
        }

        logger.info({ mediaId, jobId: job.id }, 'Video processing job completed successfully');

        // Return result so it's available via job.returnvalue for recovery endpoint
        return resultPayload;
    } catch (error) {
        logger.error({ err: error, mediaId, jobId: job.id }, 'Video processing job failed');

        // Emit failure via socket
        const io = getIoInstance();
        if (io) {
            io.to(`user:${userId}`).emit('media:processed', {
                mediaId,
                status: 'failed',
            });
        }

        throw error; // Re-throw so BullMQ can retry
    } finally {
        // Cleanup the temporary input file
        try {
            const fs = await import('node:fs');
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
                logger.info({ mediaId, filePath }, 'Cleaned up temporary input file');
            }
        } catch (cleanupError) {
            logger.warn({ err: cleanupError, filePath }, 'Failed to cleanup temporary input file');
        }
    }
}
