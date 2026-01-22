import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import type { Poll, Media, PollType } from '@prisma/client';
import { decodeCursor, encodeCursor } from '../utils/helpers.js';

type PollWithMedia = Poll & {
    media: Media[];
    creator: { id: string; username: string; avatarUrl: string | null }
};

interface FeedItem extends PollWithMedia {
    hasVoted?: boolean;
}

interface FeedResult {
    items: FeedItem[];
    nextCursor: string | null;
    hasMore: boolean;
}

/**
 * Get blocked user IDs for a user (both directions)
 */
async function getBlockedUserIds(userId: string): Promise<Set<string>> {
    const blocks = await prisma.block.findMany({
        where: {
            OR: [
                { blockerId: userId },
                { blockedId: userId },
            ],
        },
        select: {
            blockerId: true,
            blockedId: true,
        },
    });

    const blockedIds = new Set<string>();
    for (const block of blocks) {
        if (block.blockerId === userId) {
            blockedIds.add(block.blockedId);
        } else {
            blockedIds.add(block.blockerId);
        }
    }
    return blockedIds;
}

/**
 * Get poll IDs that user has already voted on
 */
async function getVotedPollIds(userId: string): Promise<Set<string>> {
    const votes = await prisma.vote.findMany({
        where: { voterId: userId },
        select: { pollId: true },
    });
    return new Set(votes.map(v => v.pollId));
}

/**
 * Get recent voted poll IDs (limited for performance)
 * Only fetches the most recent N votes to avoid slow queries with heavy voters
 */
async function getRecentVotedPollIds(userId: string, limit: number): Promise<Set<string>> {
    const votes = await prisma.vote.findMany({
        where: { voterId: userId },
        select: { pollId: true },
        orderBy: { createdAt: 'desc' },
        take: limit,
    });
    return new Set(votes.map(v => v.pollId));
}

/**
 * Get discover feed (chronological, newest first)
 * Filters out:
 * - User's own polls
 * - Blocked users' polls
 * - Already voted polls
 * 
 * OPTIMIZED: Parallel queries + limited vote fetch
 */
export async function getDiscoverFeed(
    userId?: string,
    cursor?: string,
    limit = 20,
    pollType?: PollType
): Promise<FeedResult> {
    // Decode cursor first (no DB call)
    let cursorDate: Date | undefined;
    if (cursor) {
        const decoded = decodeCursor<{ ts: number }>(cursor);
        if (decoded) {
            cursorDate = new Date(decoded.ts);
        }
    }

    // Get exclusion lists in PARALLEL if user is logged in
    let excludeCreatorIds: string[] = [];
    let excludePollIds: string[] = [];
    
    if (userId) {
        // Run both queries in parallel
        const [blockedIds, votedPollIds] = await Promise.all([
            getBlockedUserIds(userId),
            getRecentVotedPollIds(userId, 500), // Limit to recent 500 votes for performance
        ]);
        
        excludeCreatorIds = [userId, ...Array.from(blockedIds)];
        excludePollIds = Array.from(votedPollIds);
    }

    // Build where clause
    const whereClause: any = {
        status: 'ACTIVE',
        ...(pollType && { type: pollType }),
        ...(cursorDate && { createdAt: { lt: cursorDate } }),
    };

    // Add exclusions if user is logged in
    if (excludeCreatorIds.length > 0) {
        whereClause.creatorId = { notIn: excludeCreatorIds };
    }
    if (excludePollIds.length > 0) {
        whereClause.id = { notIn: excludePollIds };
    }

    const polls = await prisma.poll.findMany({
        where: whereClause,
        include: {
            media: { orderBy: { order: 'asc' } },
            creator: {
                select: { id: true, username: true, avatarUrl: true },
            },
        },
        orderBy: { createdAt: 'desc' }, // Newest first
        take: limit + 1,
    });

    const hasMore = polls.length > limit;
    const items = hasMore ? polls.slice(0, -1) : polls;

    // Map to feed items (hasVoted will always be false since we exclude voted polls)
    const feedItems: FeedItem[] = items.map((poll) => ({
        ...poll,
        hasVoted: false,
    }));

    // Generate next cursor based on timestamp
    let nextCursor: string | null = null;
    if (hasMore && feedItems.length > 0) {
        const lastItem = feedItems[feedItems.length - 1];
        nextCursor = encodeCursor({ ts: lastItem.createdAt.getTime() });
    }

    return { items: feedItems, nextCursor, hasMore };
}

// ============ BLOCK MANAGEMENT ============

/**
 * Block a user
 */
export async function blockUser(blockerId: string, blockedId: string): Promise<void> {
    // Can't block yourself
    if (blockerId === blockedId) {
        throw new Error('Cannot block yourself');
    }

    await prisma.$transaction(async (tx) => {
        // Create block
        await tx.block.upsert({
            where: {
                blockerId_blockedId: { blockerId, blockedId },
            },
            create: { blockerId, blockedId },
            update: {},
        });

        // Remove any existing follow relationships
        await tx.follow.deleteMany({
            where: {
                OR: [
                    { followerId: blockerId, followingId: blockedId },
                    { followerId: blockedId, followingId: blockerId },
                ],
            },
        });
    });

    // Clear cached feeds for both users
    await Promise.all([
        redis.del(RedisKeys.userFollowingFeed(blockerId)),
        redis.del(RedisKeys.userFollowingFeed(blockedId)),
    ]);
}

/**
 * Unblock a user
 */
export async function unblockUser(blockerId: string, blockedId: string): Promise<void> {
    await prisma.block.deleteMany({
        where: { blockerId, blockedId },
    });
}

/**
 * Check if user is blocked
 */
export async function isBlocked(userId: string, targetId: string): Promise<boolean> {
    const block = await prisma.block.findFirst({
        where: {
            OR: [
                { blockerId: userId, blockedId: targetId },
                { blockerId: targetId, blockedId: userId },
            ],
        },
    });
    return !!block;
}

/**
 * Get blocked users list
 */
export async function getBlockedUsers(userId: string): Promise<{ id: string; username: string; avatarUrl: string | null }[]> {
    const blocks = await prisma.block.findMany({
        where: { blockerId: userId },
        select: { blockedId: true },
    });

    const blockedIds = blocks.map(b => b.blockedId);
    if (blockedIds.length === 0) return [];

    const users = await prisma.user.findMany({
        where: { id: { in: blockedIds } },
        select: { id: true, username: true, avatarUrl: true },
    });

    return users;
}
