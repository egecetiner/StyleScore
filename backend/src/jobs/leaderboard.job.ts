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
 */
export async function scheduleLeaderboardJobs(): Promise<void> {
    try {
        // Remove existing jobs
        const repeatableJobs = await leaderboardQueue.getRepeatableJobs();
        for (const job of repeatableJobs) {
            await leaderboardQueue.removeRepeatableByKey(job.key);
        }

        // Daily at midnight UTC
        await leaderboardQueue.add(
            'calculate-daily-leaderboards',
            { period: 'DAILY' },
            {
                repeat: {
                    pattern: '0 0 * * *', // Every day at midnight
                },
            }
        );

        // Weekly on Monday at midnight UTC
        await leaderboardQueue.add(
            'calculate-weekly-leaderboards',
            { period: 'WEEKLY' },
            {
                repeat: {
                    pattern: '0 0 * * 1', // Every Monday at midnight
                },
            }
        );

        // Monthly on 1st at midnight UTC
        await leaderboardQueue.add(
            'calculate-monthly-leaderboards',
            { period: 'MONTHLY' },
            {
                repeat: {
                    pattern: '0 0 1 * *', // First day of month at midnight
                },
            }
        );

        logger.info('Leaderboard jobs scheduled successfully');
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
