import { Queue, Worker, Job } from 'bullmq';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { feedRefreshProcessor } from './feed-refresh.job.js';

// Queue names
export const QueueNames = {
    FEED_REFRESH: 'feed-refresh',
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

    logger.info('BullMQ workers initialized');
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
