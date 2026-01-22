import { Job } from 'bullmq';
import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { logger } from '../utils/logger.js';

export async function pollExpiryProcessor(job: Job): Promise<void> {
    const log = logger.child({ jobId: job.id });

    log.info('Checking for expired polls');

    // Find polls that have expired
    const expiredPolls = await prisma.poll.findMany({
        where: {
            status: 'ACTIVE',
            expiresAt: {
                lte: new Date(),
            },
        },
        select: { id: true, creatorId: true },
    });

    if (expiredPolls.length === 0) {
        log.info('No expired polls found');
        return;
    }

    log.info({ count: expiredPolls.length }, 'Found expired polls');

    // Update all expired polls to ENDED status
    await prisma.poll.updateMany({
        where: {
            id: { in: expiredPolls.map((p) => p.id) },
        },
        data: { status: 'ENDED' },
    });

    // Create notifications for poll creators
    await prisma.notification.createMany({
        data: expiredPolls.map((poll) => ({
            userId: poll.creatorId,
            type: 'POLL_ENDED' as const,
            title: 'Poll Ended',
            body: 'Your poll has ended. Check out the results!',
            data: { pollId: poll.id },
        })),
    });

    // Remove expired polls from discover feed
    if (expiredPolls.length > 0) {
        await redis.zrem(
            RedisKeys.discoverFeed(),
            ...expiredPolls.map((p) => p.id)
        );
    }

    log.info({ count: expiredPolls.length }, 'Processed expired polls');
}

/**
 * Check and update competition polls that have all participants
 */
export async function checkCompetitionReadiness(): Promise<void> {
    const accumulatingPolls = await prisma.poll.findMany({
        where: {
            type: 'COMPETITION',
            status: 'ACCUMULATING',
        },
        include: {
            media: true,
        },
    });

    for (const poll of accumulatingPolls) {
        // Competition is ready when it has 4 media items (4 participants)
        if (poll.media.length >= 4) {
            await prisma.poll.update({
                where: { id: poll.id },
                data: {
                    status: 'ACTIVE',
                    isReady: true,
                },
            });

            // Notify all participants
            const participantIds = poll.media
                .map((m) => m.userId)
                .filter((id): id is string => !!id);

            if (participantIds.length > 0) {
                await prisma.notification.createMany({
                    data: participantIds.map((userId) => ({
                        userId,
                        type: 'COMPETITION_READY' as const,
                        title: 'Competition Started! 🎉',
                        body: 'Your competition poll is now live. Let the voting begin!',
                        data: { pollId: poll.id },
                    })),
                });
            }

            // Add to discover feed
            await redis.zadd(
                RedisKeys.discoverFeed(),
                poll.createdAt.getTime(),
                poll.id
            );

            logger.info({ pollId: poll.id }, 'Competition poll activated');
        }
    }
}
