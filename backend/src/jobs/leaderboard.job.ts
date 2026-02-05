import { Queue, Worker } from 'bullmq';
import { redis } from '../config/redis.js';
import { refreshAllLeaderboards, calculateLeaderboardsWithBadges } from '../services/leaderboard.service.js';
import { logger } from '../utils/logger.js';

const queueName = 'leaderboards';

// BullMQ connection config
const connection = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
};

// Create queue
export const leaderboardQueue = new Queue(queueName, {
    connection,
});

/**
 * Schedule leaderboard calculation jobs
 * All resets happen at 17:00 UTC (20:00 Turkey time / UTC+3)
 * Uses upsertJobScheduler which creates or updates the scheduler
 * 
 * IMPORTANT: 
 * - Period reset jobs (daily/weekly/monthly) AWARD BADGES to top 3
 * - Refresh job (every 15 min) only updates cache, NO BADGES
 */
export async function scheduleLeaderboardJobs(): Promise<void> {
    try {
        // Retry options for all scheduled jobs
        const retryOpts = {
            attempts: 3,
            backoff: {
                type: 'exponential' as const,
                delay: 60000, // Start with 1 minute, then 2min, 4min
            },
        };

        // Daily at 17:00 UTC (20:00 Turkey time) - AWARDS BADGES
        await leaderboardQueue.upsertJobScheduler(
            'daily-leaderboard-scheduler',
            {
                pattern: '0 17 * * *', // Every day at 17:00 UTC
            },
            {
                name: 'period-reset',
                data: { period: 'DAILY', awardBadges: true },
                opts: retryOpts,
            }
        );

        // Weekly on Sunday at 17:00 UTC (20:00 Turkey time) - AWARDS BADGES
        await leaderboardQueue.upsertJobScheduler(
            'weekly-leaderboard-scheduler',
            {
                pattern: '0 17 * * 0', // Every Sunday at 17:00 UTC
            },
            {
                name: 'period-reset',
                data: { period: 'WEEKLY', awardBadges: true },
                opts: retryOpts,
            }
        );

        // Monthly on 1st at 17:00 UTC (20:00 Turkey time) - AWARDS BADGES
        await leaderboardQueue.upsertJobScheduler(
            'monthly-leaderboard-scheduler',
            {
                pattern: '0 17 1 * *', // First day of month at 17:00 UTC
            },
            {
                name: 'period-reset',
                data: { period: 'MONTHLY', awardBadges: true },
                opts: retryOpts,
            }
        );

        // Every 15 minutes - refresh cache only, NO BADGES
        await leaderboardQueue.upsertJobScheduler(
            'refresh-all-leaderboards-scheduler',
            {
                pattern: '*/15 * * * *', // Every 15 minutes
            },
            {
                name: 'cache-refresh',
                data: { refreshOnly: true },
                opts: retryOpts,
            }
        );

        logger.info('Leaderboard jobs scheduled: reset at 17:00 UTC (awards badges), refresh every 15 min (cache only)');
    } catch (error) {
        logger.error({ error }, 'Failed to schedule leaderboard jobs');
        throw error;
    }
}

/**
 * Create worker to process leaderboard jobs
 */
export const leaderboardWorker = new Worker(
    queueName,
    async (job) => {
        const { period, awardBadges, refreshOnly } = job.data;

        if (refreshOnly) {
            // 15-minute refresh: update cache only, NO badge awarding
            logger.info('Starting cache-only refresh of all leaderboards');
            try {
                await refreshAllLeaderboards();
                logger.info('Completed cache-only refresh of all leaderboards');
            } catch (error) {
                logger.error({ error }, 'Failed to refresh leaderboards');
                throw error;
            }
        } else if (awardBadges && period) {
            // Period reset: calculate and AWARD BADGES
            logger.info(`Starting ${period} period reset with badge awarding`);
            try {
                await calculateLeaderboardsWithBadges(period);
                logger.info(`Completed ${period} period reset with badge awarding`);
            } catch (error) {
                logger.error({ error, period }, 'Failed to calculate leaderboards with badges');
                throw error;
            }
        }
    },
    {
        connection,
        concurrency: 1, // Process one at a time
        // Retry configuration
        settings: {
            backoffStrategy: (attemptsMade: number) => {
                // Exponential backoff: 1min, 2min, 4min
                return Math.min(1000 * 60 * Math.pow(2, attemptsMade - 1), 1000 * 60 * 4);
            },
        },
    }
);

// Default job options with retry settings
export const defaultJobOptions = {
    attempts: 3, // Retry up to 3 times
    backoff: {
        type: 'exponential' as const,
        delay: 60000, // Start with 1 minute
    },
    removeOnComplete: 100, // Keep last 100 completed jobs
    removeOnFail: 50, // Keep last 50 failed jobs
};

// Worker event handlers
leaderboardWorker.on('completed', (job) => {
    logger.info(`Leaderboard job ${job.id} completed`);
});

leaderboardWorker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, error: err }, 'Leaderboard job failed');
});

/**
 * Cleanup worker on shutdown
 */
export async function cleanupLeaderboardWorker(): Promise<void> {
    await leaderboardWorker.close();
    await leaderboardQueue.close();
}
