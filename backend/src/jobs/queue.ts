import { Queue, Worker, Job, QueueEvents } from 'bullmq';
import { redis } from '../config/redis.js';
import { logger } from '../utils/logger.js';
import { badgeProcessor } from './badge.job.js';
import { pollExpiryProcessor } from './poll-expiry.job.js';
import { feedRefreshProcessor } from './feed-refresh.job.js';

// Queue names
export const QueueNames = {
    BADGE: 'badge-calculation',
    POLL_EXPIRY: 'poll-expiry',
    FEED_REFRESH: 'feed-refresh',
} as const;

// Queue options
const defaultQueueOptions = {
    connection: redis,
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
export const badgeQueue = new Queue(QueueNames.BADGE, defaultQueueOptions);
export const pollExpiryQueue = new Queue(QueueNames.POLL_EXPIRY, defaultQueueOptions);
export const feedRefreshQueue = new Queue(QueueNames.FEED_REFRESH, defaultQueueOptions);

// Worker options
const workerOptions = {
    connection: redis,
    concurrency: 5,
};

// Create workers
export function initializeWorkers(): void {
    // Badge calculation worker
    const badgeWorker = new Worker(
        QueueNames.BADGE,
        badgeProcessor,
        workerOptions
    );

    badgeWorker.on('completed', (job: Job) => {
        logger.info({ jobId: job.id, name: job.name }, 'Badge job completed');
    });

    badgeWorker.on('failed', (job: Job | undefined, err: Error) => {
        logger.error({ jobId: job?.id, err }, 'Badge job failed');
    });

    // Poll expiry worker
    const pollExpiryWorker = new Worker(
        QueueNames.POLL_EXPIRY,
        pollExpiryProcessor,
        workerOptions
    );

    pollExpiryWorker.on('completed', (job: Job) => {
        logger.info({ jobId: job.id }, 'Poll expiry job completed');
    });

    pollExpiryWorker.on('failed', (job: Job | undefined, err: Error) => {
        logger.error({ jobId: job?.id, err }, 'Poll expiry job failed');
    });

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

// Schedule recurring jobs
export async function scheduleRecurringJobs(): Promise<void> {
    // Badge calculation - daily at midnight
    await badgeQueue.add(
        'daily-badge-calculation',
        { timeframe: 'DAILY' },
        {
            repeat: {
                pattern: '0 0 * * *', // Every day at midnight
            },
        }
    );

    // Weekly badge calculation - every Sunday at midnight
    await badgeQueue.add(
        'weekly-badge-calculation',
        { timeframe: 'WEEKLY' },
        {
            repeat: {
                pattern: '0 0 * * 0', // Every Sunday at midnight
            },
        }
    );

    // Poll expiry check - every 5 minutes
    await pollExpiryQueue.add(
        'check-expired-polls',
        {},
        {
            repeat: {
                every: 5 * 60 * 1000, // Every 5 minutes
            },
        }
    );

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
