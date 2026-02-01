import { Queue, Worker } from 'bullmq';
import { redis } from '../config/redis.js';
import { calculateLeaderboards } from '../services/leaderboard.service.js';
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
 */
export async function scheduleLeaderboardJobs(): Promise<void> {
    try {
        // Daily at 17:00 UTC (20:00 Turkey time)
        await leaderboardQueue.upsertJobScheduler(
            'daily-leaderboard-scheduler',
            {
                pattern: '0 17 * * *', // Every day at 17:00 UTC
            },
            {
                name: 'calculate-daily-leaderboards',
                data: { period: 'DAILY' },
            }
        );

        // Weekly on Sunday at 17:00 UTC (20:00 Turkey time)
        await leaderboardQueue.upsertJobScheduler(
            'weekly-leaderboard-scheduler',
            {
                pattern: '0 17 * * 0', // Every Sunday at 17:00 UTC
            },
            {
                name: 'calculate-weekly-leaderboards',
                data: { period: 'WEEKLY' },
            }
        );

        // Monthly on 1st at 17:00 UTC (20:00 Turkey time)
        await leaderboardQueue.upsertJobScheduler(
            'monthly-leaderboard-scheduler',
            {
                pattern: '0 17 1 * *', // First day of month at 17:00 UTC
            },
            {
                name: 'calculate-monthly-leaderboards',
                data: { period: 'MONTHLY' },
            }
        );

        logger.info('Leaderboard jobs scheduled successfully (reset at 17:00 UTC / 20:00 Turkey)');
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
        const { period } = job.data;

        logger.info(`Starting leaderboard calculation for period: ${period}`);

        try {
            await calculateLeaderboards(period);
            logger.info(`Completed leaderboard calculation for period: ${period}`);
        } catch (error) {
            logger.error({ error, period }, 'Failed to calculate leaderboards');
            throw error;
        }
    },
    {
        connection,
        concurrency: 1, // Process one at a time
    }
);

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
