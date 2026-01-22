import { Job } from 'bullmq';
import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { logger } from '../utils/logger.js';
import { calculatePopularityScore } from '../utils/helpers.js';

export async function feedRefreshProcessor(job: Job): Promise<void> {
    const log = logger.child({ jobId: job.id });

    log.info('Refreshing discover feed');

    // Get all active polls and recalculate popularity scores
    const polls = await prisma.poll.findMany({
        where: { status: 'ACTIVE' },
        select: {
            id: true,
            createdAt: true,
            voteCount: true,
            commentCount: true,
        },
    });

    log.info({ count: polls.length }, 'Found active polls to refresh');

    // Batch update popularity scores
    const updates: Array<{ id: string; score: number }> = [];

    for (const poll of polls) {
        const score = calculatePopularityScore(
            poll.createdAt,
            poll.voteCount,
            poll.commentCount
        );
        updates.push({ id: poll.id, score });
    }

    // Update in database (in batches to avoid overwhelming)
    const batchSize = 100;
    for (let i = 0; i < updates.length; i += batchSize) {
        const batch = updates.slice(i, i + batchSize);

        await prisma.$transaction(
            batch.map((u) =>
                prisma.poll.update({
                    where: { id: u.id },
                    data: { popularityScore: u.score },
                })
            )
        );
    }

    // Rebuild Redis sorted set
    const discoverKey = RedisKeys.discoverFeed();

    // Clear existing feed
    await redis.del(discoverKey);

    // Add all polls with their new scores
    if (updates.length > 0) {
        const pipeline = redis.pipeline();

        for (const update of updates) {
            pipeline.zadd(discoverKey, update.score, update.id);
        }

        // Keep only top 1000 for performance
        pipeline.zremrangebyrank(discoverKey, 0, -1001);

        // Set TTL
        pipeline.expire(discoverKey, 7200); // 2 hours

        await pipeline.exec();
    }

    log.info({ updated: updates.length }, 'Discover feed refreshed');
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
