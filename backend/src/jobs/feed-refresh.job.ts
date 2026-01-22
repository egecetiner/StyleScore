import { Job } from 'bullmq';
import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { logger } from '../utils/logger.js';

export async function feedRefreshProcessor(job: Job): Promise<void> {
    const log = logger.child({ jobId: job.id });

    log.info('Refreshing discover feed');

    // Get all active polls ordered by creation date
    const polls = await prisma.poll.findMany({
        where: { status: 'ACTIVE' },
        select: {
            id: true,
            createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 1000,
    });

    log.info({ count: polls.length }, 'Found active polls to refresh');

    // Rebuild Redis sorted set using createdAt as score
    const discoverKey = RedisKeys.discoverFeed();

    // Clear existing feed
    await redis.del(discoverKey);

    // Add all polls with their creation timestamp as score
    if (polls.length > 0) {
        const pipeline = redis.pipeline();

        for (const poll of polls) {
            pipeline.zadd(discoverKey, poll.createdAt.getTime(), poll.id);
        }

        // Set TTL
        pipeline.expire(discoverKey, 7200); // 2 hours

        await pipeline.exec();
    }

    log.info({ updated: polls.length }, 'Discover feed refreshed');
}

/**
 * Rebuild a specific user's following feed
 */
export async function rebuildUserFeed(userId: string): Promise<void> {
    // Get all users this person follows
    const following = await prisma.follow.findMany({
        where: { followerId: userId },
        select: { followingId: true },
    });

    const followingIds = following.map((f) => f.followingId);

    if (followingIds.length === 0) {
        return;
    }

    // Get recent polls from followed users
    const polls = await prisma.poll.findMany({
        where: {
            creatorId: { in: followingIds },
            status: 'ACTIVE',
        },
        select: { id: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 500,
    });

    const feedKey = RedisKeys.userFollowingFeed(userId);

    // Clear and rebuild
    await redis.del(feedKey);

    if (polls.length > 0) {
        const pipeline = redis.pipeline();

        for (const poll of polls) {
            pipeline.zadd(feedKey, poll.createdAt.getTime(), poll.id);
        }

        pipeline.expire(feedKey, 3600); // 1 hour TTL

        await pipeline.exec();
    }

    logger.info({ userId, pollCount: polls.length }, 'User feed rebuilt');
}
