import { Queue, Worker, Job } from 'bullmq';
import { redis } from '../config/redis.js';
import { prisma } from '../config/database.js';
import { firebaseAdmin } from '../config/firebase.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';

const QUEUE_NAME = 'cleanup';

// Create a separate Redis connection for BullMQ Worker
// Workers require maxRetriesPerRequest: null
const workerConnectionOptions = {
    connection: {
        host: new URL(config.REDIS_URL).hostname,
        port: parseInt(new URL(config.REDIS_URL).port || '6379'),
        password: new URL(config.REDIS_URL).password || undefined,
        maxRetriesPerRequest: null,
    },
};

// Queue options (same as other queues)
const queueOptions = {
    // @ts-ignore - ioredis version mismatch with bullmq
    connection: redis,
    defaultJobOptions: {
        removeOnComplete: true,
        removeOnFail: 100,
        attempts: 3,
        backoff: {
            type: 'exponential' as const,
            delay: 5000,
        },
    },
} as any;

// Create queue
export const cleanupQueue = new Queue(QUEUE_NAME, queueOptions);

// Worker to process cleanup jobs
export const cleanupWorker = new Worker(
    QUEUE_NAME,
    async (job: Job) => {
        switch (job.name) {
            case 'orphaned-users':
                await cleanupOrphanedUsers();
                break;
            default:
                logger.warn({ jobName: job.name }, 'Unknown cleanup job');
        }
    },
    {
        ...workerConnectionOptions,
        concurrency: 1,
    }
);

/**
 * Clean up users that exist in database but not in Firebase
 * This can happen if Firebase delete succeeds but backend delete fails
 */
async function cleanupOrphanedUsers(): Promise<void> {
    logger.info('Starting orphaned users cleanup...');

    const batchSize = 100;
    let processedCount = 0;
    let deletedCount = 0;
    let cursor: string | undefined;

    try {
        // Process users in batches
        while (true) {
            const users = await prisma.user.findMany({
                take: batchSize,
                skip: cursor ? 1 : 0,
                ...(cursor && { cursor: { id: cursor } }),
                select: { id: true, email: true },
                orderBy: { id: 'asc' },
            });

            if (users.length === 0) break;

            for (const user of users) {
                processedCount++;

                try {
                    // Check if user exists in Firebase
                    await firebaseAdmin.auth().getUser(user.id);
                    // User exists in Firebase, skip
                } catch (error: any) {
                    if (error.code === 'auth/user-not-found') {
                        // User doesn't exist in Firebase, delete from database
                        logger.info({ userId: user.id, email: user.email }, 'Deleting orphaned user');

                        await prisma.user.delete({
                            where: { id: user.id },
                        });

                        deletedCount++;
                    } else {
                        // Some other error, log and continue
                        logger.error({ userId: user.id, error: String(error) }, 'Error checking Firebase user');
                    }
                }
            }

            cursor = users[users.length - 1].id;

            // Small delay to avoid rate limiting
            await new Promise((resolve) => setTimeout(resolve, 100));
        }

        logger.info({ processedCount, deletedCount }, 'Orphaned users cleanup complete');
    } catch (error) {
        logger.error({ error: String(error) }, 'Orphaned users cleanup failed');
        throw error;
    }
}

/**
 * Schedule the orphaned users cleanup job
 * Runs daily at 3 AM
 */
export async function scheduleCleanupJobs(): Promise<void> {
    // Remove existing scheduled jobs
    const existingJobs = await cleanupQueue.getRepeatableJobs();
    for (const job of existingJobs) {
        await cleanupQueue.removeRepeatableByKey(job.key);
    }

    // Schedule daily cleanup at 3 AM
    await cleanupQueue.add(
        'orphaned-users',
        {},
        {
            repeat: {
                pattern: '0 3 * * *', // Every day at 3:00 AM
            },
        }
    );

    logger.info('Cleanup jobs scheduled');
}

// Error handlers
cleanupWorker.on('completed', (job) => {
    logger.info({ jobId: job.id, jobName: job.name }, 'Cleanup job completed');
});

cleanupWorker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, jobName: job?.name, error: err.message }, 'Cleanup job failed');
});
