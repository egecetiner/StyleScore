import { Queue, Worker, Job } from 'bullmq';
import { logger } from '../utils/logger.js';

logger.info('📂 Loading queue.ts...');
import { config } from '../config/index.js';

import { feedRefreshProcessor } from './feed-refresh.job.js';
import { processChatNotificationBatch } from '../services/chat-notification.service.js';
import { runEveningDigest, processUserBatchQueue } from './notification-batch.job.js';
import { videoProcessingProcessor, VideoProcessingJobData } from './video-processing.job.js';

// Queue names
export const QueueNames = {
  FEED_REFRESH: 'feed-refresh',
  CHAT_NOTIFICATION: 'chat-notification',
  NOTIFICATION_BATCH: 'notification-batch',
  VIDEO_PROCESSING: 'video-processing',
} as const;

// Parse Redis URL for BullMQ connection options
const getRedisConnectionOptions = () => {
  const redisUrl = new URL(config.REDIS_URL);
  return {
    host: redisUrl.hostname,
    port: parseInt(redisUrl.port || '6379'),
    password: redisUrl.password || undefined,
  };
};

// Queue options - using parsed connection options to avoid ioredis version mismatch
const defaultQueueOptions = {
  connection: getRedisConnectionOptions(),
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential' as const,
      delay: 1000,
    },
    removeOnComplete: 100, // Keep last 100 completed jobs
    removeOnFail: 1000, // Keep last 1000 failed jobs
  },
};

// Create queues
export const feedRefreshQueue = new Queue(QueueNames.FEED_REFRESH, defaultQueueOptions);
export const chatNotificationQueue = new Queue(QueueNames.CHAT_NOTIFICATION, defaultQueueOptions);
export const notificationBatchQueue = new Queue(QueueNames.NOTIFICATION_BATCH, defaultQueueOptions);
export const videoProcessingQueue = new Queue<VideoProcessingJobData>(QueueNames.VIDEO_PROCESSING, defaultQueueOptions);

// Worker options - Workers require maxRetriesPerRequest: null
const workerOptions = {
  connection: {
    ...getRedisConnectionOptions(),
    maxRetriesPerRequest: null,
  },
  concurrency: 5,
};

// Create workers
export function initializeWorkers(): void {
  // Feed refresh worker
  const feedRefreshWorker = new Worker(
    QueueNames.FEED_REFRESH,
    feedRefreshProcessor,
    workerOptions
  );

  feedRefreshWorker.on('completed', (job: Job) => {
    logger.info({ jobId: job.id }, 'Feed refresh job completed');
  });

  feedRefreshWorker.on('failed', (job: Job | undefined, err: Error) => {
    logger.error({ jobId: job?.id, err }, 'Feed refresh job failed');
  });

  // Chat notification batch worker
  const chatNotificationWorker = new Worker(
    QueueNames.CHAT_NOTIFICATION,
    async (job: Job) => {
      const { receiverId } = job.data as { receiverId: string };
      await processChatNotificationBatch(receiverId);
    },
    workerOptions
  );

  chatNotificationWorker.on('completed', (job: Job) => {
    logger.debug({ jobId: job.id }, 'Chat notification batch job completed');
  });

  chatNotificationWorker.on('failed', (job: Job | undefined, err: Error) => {
    logger.error({ jobId: job?.id, err }, 'Chat notification batch job failed');
  });

  // Notification batch worker (15-min + evening digest)
  const notificationBatchWorker = new Worker(
    QueueNames.NOTIFICATION_BATCH,
    async (job: Job) => {
      const { jobType, userId } = job.data as { jobType: string; userId?: string };

      if (jobType === 'user-batch' && userId) {
        // Per-user batch processing (triggered by event)
        await processUserBatchQueue(userId);
      } else if (jobType === 'evening-digest') {
        await runEveningDigest();
      }
    },
    workerOptions
  );

  notificationBatchWorker.on('completed', (job: Job) => {
    logger.debug({ jobId: job.id }, 'Notification batch job completed');
  });

  notificationBatchWorker.on('failed', (job: Job | undefined, err: Error) => {
    logger.error({ jobId: job?.id, err }, 'Notification batch job failed');
  });

  logger.info('BullMQ workers initialized');

  // Video processing worker (low concurrency to avoid ffmpeg overload)
  const videoProcessingWorker = new Worker<VideoProcessingJobData>(
    QueueNames.VIDEO_PROCESSING,
    videoProcessingProcessor,
    {
      ...workerOptions,
      concurrency: 2, // Limit concurrent ffmpeg processes
    }
  );

  videoProcessingWorker.on('completed', (job: Job) => {
    logger.info({ jobId: job.id }, 'Video processing job completed');
  });

  videoProcessingWorker.on('failed', (job: Job | undefined, err: Error) => {
    logger.error({ jobId: job?.id, err }, 'Video processing job failed');
  });
}

// Schedule recurring jobs (Note: Badge calculation is handled by leaderboard.job.ts)
export async function scheduleRecurringJobs(): Promise<void> {
  // Feed refresh - every hour
  await feedRefreshQueue.add(
    'refresh-discover-feed',
    {},
    {
      repeat: {
        every: 60 * 60 * 1000, // Every hour
      },
    }
  );

  logger.info('Recurring jobs scheduled');
}

// Schedule notification-specific recurring jobs
export async function scheduleNotificationJobs(): Promise<void> {
  // Note: 15-minute global batch job is REMOVED in favor of per-user event-triggered scheduling.

  // Evening digest at 21:00 daily
  // Uses cron pattern: minute hour * * *
  await notificationBatchQueue.add(
    'notification-evening-digest',
    { jobType: 'evening-digest' },
    {
      repeat: {
        pattern: '0 21 * * *', // Every day at 21:00
      },
    }
  );

  logger.info('Notification recurring jobs scheduled (Evening digest only)');
}
