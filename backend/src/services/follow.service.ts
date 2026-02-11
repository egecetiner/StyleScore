import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { NotFoundError } from '../middleware/errorHandler.js';
import { trackEvent } from '../utils/analytics.js';
import { getErrorText, getUserLanguage } from '../utils/error-i18n.js';
import { chunkArray } from '../utils/helpers.js';
import { processNotificationEvent, FOLLOWER_MILESTONES } from './notification-engine.service.js';

/**
 * Follow a user
 */
export async function followUser(
    followerId: string,
    followingId: string
): Promise<{ success: boolean }> {
    if (followerId === followingId) {
        const lang = await getUserLanguage(followerId);
        throw new Error(getErrorText(lang, 'cannotFollowSelf'));
    }

    // Check if target user exists
    const targetUser = await prisma.user.findUnique({
        where: { id: followingId },
        select: { id: true },
    });

    if (!targetUser) {
        throw NotFoundError('User not found');
    }

    // Check if blocked by target user (can't follow someone who blocked you)
    const isBlockedByTarget = await prisma.block.findUnique({
        where: {
            blockerId_blockedId: {
                blockerId: followingId,
                blockedId: followerId,
            },
        },
    });

    if (isBlockedByTarget) {
        throw NotFoundError('User not found');
    }

    // Check if already following
    const existingFollow = await prisma.follow.findUnique({
        where: {
            followerId_followingId: {
                followerId,
                followingId,
            },
        },
    });

    if (existingFollow) {
        return { success: true }; // Already following
    }

    // Use transaction to ensure consistency
    const newFollowerCount = await prisma.$transaction(async (tx) => {
        // Create follow relationship
        await tx.follow.create({
            data: {
                followerId,
                followingId,
            },
        });

        // Increment following count for follower
        await tx.user.update({
            where: { id: followerId },
            data: { followingCount: { increment: 1 } },
        });

        // Increment followers count for following
        const updatedFollowingUser = await tx.user.update({
            where: { id: followingId },
            data: { followersCount: { increment: 1 } },
        });

        return updatedFollowingUser.followersCount;
    });

    // ── Notification Engine Integration ──
    const now = new Date();

    if (newFollowerCount === 1) {
        // First follower → Tier 1 (instant)
        await processNotificationEvent({
            type: 'FIRST_FOLLOWER',
            actorId: followerId,
            targetUserId: followingId,
            createdAt: now,
        });
    } else {
        // Normal follow → Tier 2 (batch)
        await processNotificationEvent({
            type: 'NEW_FOLLOWER',
            actorId: followerId,
            targetUserId: followingId,
            createdAt: now,
        });
    }

    // Follower milestone check → Tier 2 (batch)
    if (FOLLOWER_MILESTONES.includes(newFollowerCount)) {
        await processNotificationEvent({
            type: 'FOLLOWER_MILESTONE',
            actorId: followerId,
            targetUserId: followingId,
            data: { milestoneCount: newFollowerCount },
            createdAt: now,
        });
    }

    // Add recent polls from following to follower's feed
    await addFollowingPollsToFeed(followerId, followingId);

    trackEvent(followerId, 'user_followed', { followingId });

    return { success: true };
}

/**
 * Unfollow a user
 */
export async function unfollowUser(
    followerId: string,
    followingId: string
): Promise<{ success: boolean }> {
    // Check if target user exists
    const targetUser = await prisma.user.findUnique({
        where: { id: followingId },
        select: { id: true },
    });

    if (!targetUser) {
        throw NotFoundError('User not found');
    }

    // Check if blocked by target user (can't interact with someone who blocked you)
    const isBlockedByTarget = await prisma.block.findUnique({
        where: {
            blockerId_blockedId: {
                blockerId: followingId,
                blockedId: followerId,
            },
        },
    });

    if (isBlockedByTarget) {
        throw NotFoundError('User not found');
    }

    const existingFollow = await prisma.follow.findUnique({
        where: {
            followerId_followingId: {
                followerId,
                followingId,
            },
        },
    });

    if (!existingFollow) {
        return { success: true }; // Not following anyway
    }

    await prisma.$transaction(async (tx) => {
        // Delete follow relationship
        await tx.follow.delete({
            where: {
                followerId_followingId: {
                    followerId,
                    followingId,
                },
            },
        });

        // Decrement following count for follower
        await tx.user.update({
            where: { id: followerId },
            data: { followingCount: { decrement: 1 } },
        });

        // Decrement followers count for following
        await tx.user.update({
            where: { id: followingId },
            data: { followersCount: { decrement: 1 } },
        });
    });

    // Remove following's polls from follower's feed
    await removeFollowingPollsFromFeed(followerId, followingId);

    return { success: true };
}

/**
 * Get followers of a user
 */
/**
 * Get followers of a user
 */
export async function getFollowers(
    userId: string,
    viewerId?: string,
    cursor?: string,
    limit = 20
): Promise<{
    users: Array<{ id: string; username: string; avatarUrl: string | null; bio: string | null; isFollowing: boolean }>;
    nextCursor: string | null;
}> {
    const follows = await prisma.follow.findMany({
        where: { followingId: userId },
        include: {
            follower: {
                select: {
                    id: true,
                    username: true,
                    avatarUrl: true,
                    bio: true,
                },
            },
        },
        orderBy: { createdAt: 'desc' },
        take: limit + 1,
        ...(cursor && {
            cursor: { id: cursor },
            skip: 1,
        }),
    });

    const hasMore = follows.length > limit;
    const items = hasMore ? follows.slice(0, -1) : follows;
    const users = items.map((f) => f.follower);

    // If viewer is logged in, check follow status for each user
    let userFollowStatus: Record<string, boolean> = {};

    if (viewerId && users.length > 0) {
        const userIds = users.map(u => u.id);
        const following = await prisma.follow.findMany({
            where: {
                followerId: viewerId,
                followingId: { in: userIds }
            },
            select: { followingId: true }
        });

        following.forEach(f => {
            userFollowStatus[f.followingId] = true;
        });
    }

    return {
        users: users.map(u => ({
            ...u,
            isFollowing: viewerId === u.id ? false : !!userFollowStatus[u.id] // Cannot follow self
        })),
        nextCursor: hasMore ? items[items.length - 1].id : null,
    };
}

/**
 * Get users that a user is following
 */
/**
 * Get users that a user is following
 */
export async function getFollowing(
    userId: string,
    viewerId?: string,
    cursor?: string,
    limit = 20
): Promise<{
    users: Array<{ id: string; username: string; avatarUrl: string | null; bio: string | null; isFollowing: boolean }>;
    nextCursor: string | null;
}> {
    const follows = await prisma.follow.findMany({
        where: { followerId: userId },
        include: {
            following: {
                select: {
                    id: true,
                    username: true,
                    avatarUrl: true,
                    bio: true,
                },
            },
        },
        orderBy: { createdAt: 'desc' },
        take: limit + 1,
        ...(cursor && {
            cursor: { id: cursor },
            skip: 1,
        }),
    });

    const hasMore = follows.length > limit;
    const items = hasMore ? follows.slice(0, -1) : follows;
    const users = items.map((f) => f.following);

    // If viewer is logged in, check follow status for each user
    let userFollowStatus: Record<string, boolean> = {};

    if (viewerId && users.length > 0) {
        const userIds = users.map(u => u.id);
        const following = await prisma.follow.findMany({
            where: {
                followerId: viewerId,
                followingId: { in: userIds }
            },
            select: { followingId: true }
        });

        following.forEach(f => {
            userFollowStatus[f.followingId] = true;
        });
    }

    return {
        users: users.map(u => ({
            ...u,
            isFollowing: viewerId === u.id ? false : !!userFollowStatus[u.id] // Cannot follow self
        })),
        nextCursor: hasMore ? items[items.length - 1].id : null,
    };
}

/**
 * Get all user IDs that a user is following
 */
export async function getFollowingIds(userId: string): Promise<string[]> {
    const follows = await prisma.follow.findMany({
        where: { followerId: userId },
        select: { followingId: true },
    });

    return follows.map((f) => f.followingId);
}

/**
 * Add recent polls from following to feed (called when following)
 */
async function addFollowingPollsToFeed(
    followerId: string,
    followingId: string
): Promise<void> {
    // Get recent polls from the followed user (last 50)
    const recentPolls = await prisma.poll.findMany({
        where: {
            creatorId: followingId,
            status: 'ACTIVE',
        },
        select: { id: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 50,
    });

    if (recentPolls.length === 0) return;

    const feedKey = RedisKeys.userFollowingFeed(followerId);

    // Add polls to feed with timestamp as score
    const pipeline = redis.pipeline();
    for (const poll of recentPolls) {
        pipeline.zadd(feedKey, poll.createdAt.getTime(), poll.id);
    }

    // Keep only last 500 items in feed
    pipeline.zremrangebyrank(feedKey, 0, -501);

    await pipeline.exec();
}

/**
 * Remove following's polls from feed (called when unfollowing)
 */
async function removeFollowingPollsFromFeed(
    followerId: string,
    followingId: string
): Promise<void> {
    // Get all polls from the unfollowed user
    const polls = await prisma.poll.findMany({
        where: { creatorId: followingId },
        select: { id: true },
    });

    if (polls.length === 0) return;

    const feedKey = RedisKeys.userFollowingFeed(followerId);

    // Remove in chunks to avoid command too long error
    const chunks = chunkArray(polls.map((p) => p.id), 100);

    for (const chunk of chunks) {
        await redis.zrem(feedKey, ...chunk);
    }
}
