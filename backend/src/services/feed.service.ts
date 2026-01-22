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
 * Get following feed (polls from people user follows)
 * Uses Redis sorted set for cached feed IDs
 */
export async function getFollowingFeed(
    userId: string,
    cursor?: string,
    limit = 20
): Promise<FeedResult> {
    const feedKey = RedisKeys.userFollowingFeed(userId);

    // Decode cursor (timestamp)
    let maxScore = '+inf';
    if (cursor) {
        const decoded = decodeCursor<{ ts: number }>(cursor);
        if (decoded) {
            maxScore = String(decoded.ts - 1); // Exclusive
        }
    }

    // Get poll IDs from Redis sorted set (by timestamp, descending)
    const pollIds = await redis.zrevrangebyscore(
        feedKey,
        maxScore,
        '-inf',
        'LIMIT',
        0,
        limit + 1
    );

    if (pollIds.length === 0) {
        // Fallback: Build feed from database if cache is empty
        return buildFollowingFeedFromDB(userId, cursor, limit);
    }

    const hasMore = pollIds.length > limit;
    const idsToFetch = hasMore ? pollIds.slice(0, -1) : pollIds;

    // Fetch full poll data
    const polls = await prisma.poll.findMany({
        where: {
            id: { in: idsToFetch },
            status: 'ACTIVE',
        },
        include: {
            media: { orderBy: { order: 'asc' } },
            creator: {
                select: { id: true, username: true, avatarUrl: true },
            },
        },
        orderBy: { createdAt: 'desc' },
    });

    // Check which polls user has voted on
    const votes = await prisma.vote.findMany({
        where: {
            pollId: { in: idsToFetch },
            voterId: userId,
        },
        select: { pollId: true },
    });
    const votedPollIds = new Set(votes.map((v) => v.pollId));

    const items: FeedItem[] = polls.map((poll) => ({
        ...poll,
        hasVoted: votedPollIds.has(poll.id),
    }));

    // Generate next cursor
    let nextCursor: string | null = null;
    if (hasMore && items.length > 0) {
        const lastItem = items[items.length - 1];
        nextCursor = encodeCursor({ ts: lastItem.createdAt.getTime() });
    }

    return { items, nextCursor, hasMore };
}

/**
 * Build following feed from database (fallback when cache is empty)
 */
async function buildFollowingFeedFromDB(
    userId: string,
    cursor?: string,
    limit = 20
): Promise<FeedResult> {
    // Get following IDs
    const following = await prisma.follow.findMany({
        where: { followerId: userId },
        select: { followingId: true },
    });

    const followingIds = following.map((f) => f.followingId);

    if (followingIds.length === 0) {
        return { items: [], nextCursor: null, hasMore: false };
    }

    // Decode cursor
    let cursorDate: Date | undefined;
    if (cursor) {
        const decoded = decodeCursor<{ ts: number }>(cursor);
        if (decoded) {
            cursorDate = new Date(decoded.ts);
        }
    }

    const polls = await prisma.poll.findMany({
        where: {
            creatorId: { in: followingIds },
            status: 'ACTIVE',
            ...(cursorDate && { createdAt: { lt: cursorDate } }),
        },
        include: {
            media: { orderBy: { order: 'asc' } },
            creator: {
                select: { id: true, username: true, avatarUrl: true },
            },
        },
        orderBy: { createdAt: 'desc' },
        take: limit + 1,
    });

    const hasMore = polls.length > limit;
    const items = hasMore ? polls.slice(0, -1) : polls;

    // Check votes
    const votes = await prisma.vote.findMany({
        where: {
            pollId: { in: items.map((p) => p.id) },
            voterId: userId,
        },
        select: { pollId: true },
    });
    const votedPollIds = new Set(votes.map((v) => v.pollId));

    const feedItems: FeedItem[] = items.map((poll) => ({
        ...poll,
        hasVoted: votedPollIds.has(poll.id),
    }));

    // Cache results in Redis for future requests
    if (feedItems.length > 0) {
        const feedKey = RedisKeys.userFollowingFeed(userId);
        const pipeline = redis.pipeline();
        for (const item of feedItems) {
            pipeline.zadd(feedKey, item.createdAt.getTime(), item.id);
        }
        pipeline.expire(feedKey, 3600); // 1 hour
        await pipeline.exec();
    }

    let nextCursor: string | null = null;
    if (hasMore && feedItems.length > 0) {
        const lastItem = feedItems[feedItems.length - 1];
        nextCursor = encodeCursor({ ts: lastItem.createdAt.getTime() });
    }

    return { items: feedItems, nextCursor, hasMore };
}

/**
 * Get discover feed (popular polls across platform)
 * Uses popularity score for ranking
 */
export async function getDiscoverFeed(
    userId?: string,
    cursor?: string,
    limit = 20,
    pollType?: PollType
): Promise<FeedResult> {
    // Decode cursor (score-based)
    let maxScore = '+inf';
    if (cursor) {
        const decoded = decodeCursor<{ score: number }>(cursor);
        if (decoded) {
            maxScore = String(decoded.score - 0.001);
        }
    }

    // Get from Redis sorted set
    const pollIds = await redis.zrevrangebyscore(
        RedisKeys.discoverFeed(),
        maxScore,
        '-inf',
        'LIMIT',
        0,
        limit + 1
    );

    if (pollIds.length === 0) {
        // Fallback to database
        return getDiscoverFeedFromDB(userId, cursor, limit, pollType);
    }

    const hasMore = pollIds.length > limit;
    const idsToFetch = hasMore ? pollIds.slice(0, -1) : pollIds;

    const polls = await prisma.poll.findMany({
        where: {
            id: { in: idsToFetch },
            status: 'ACTIVE',
            ...(pollType && { type: pollType }),
        },
        include: {
            media: { orderBy: { order: 'asc' } },
            creator: {
                select: { id: true, username: true, avatarUrl: true },
            },
        },
        orderBy: { popularityScore: 'desc' },
    });

    // Check votes if user is logged in
    let votedPollIds = new Set<string>();
    if (userId) {
        const votes = await prisma.vote.findMany({
            where: {
                pollId: { in: idsToFetch },
                voterId: userId,
            },
            select: { pollId: true },
        });
        votedPollIds = new Set(votes.map((v) => v.pollId));
    }

    const items: FeedItem[] = polls.map((poll) => ({
        ...poll,
        hasVoted: userId ? votedPollIds.has(poll.id) : undefined,
    }));

    let nextCursor: string | null = null;
    if (hasMore && items.length > 0) {
        const lastItem = items[items.length - 1];
        nextCursor = encodeCursor({ score: lastItem.popularityScore });
    }

    return { items, nextCursor, hasMore };
}

/**
 * Get discover feed from database (fallback)
 */
async function getDiscoverFeedFromDB(
    userId?: string,
    cursor?: string,
    limit = 20,
    pollType?: PollType
): Promise<FeedResult> {
    let cursorScore: number | undefined;
    if (cursor) {
        const decoded = decodeCursor<{ score: number }>(cursor);
        if (decoded) {
            cursorScore = decoded.score;
        }
    }

    const polls = await prisma.poll.findMany({
        where: {
            status: 'ACTIVE',
            ...(pollType && { type: pollType }),
            ...(cursorScore !== undefined && { popularityScore: { lt: cursorScore } }),
        },
        include: {
            media: { orderBy: { order: 'asc' } },
            creator: {
                select: { id: true, username: true, avatarUrl: true },
            },
        },
        orderBy: { popularityScore: 'desc' },
        take: limit + 1,
    });

    const hasMore = polls.length > limit;
    const items = hasMore ? polls.slice(0, -1) : polls;

    // Cache in Redis
    if (items.length > 0) {
        const pipeline = redis.pipeline();
        for (const poll of items) {
            pipeline.zadd(RedisKeys.discoverFeed(), poll.popularityScore, poll.id);
        }
        pipeline.expire(RedisKeys.discoverFeed(), 3600); // 1 hour
        await pipeline.exec();
    }

    let nextCursor: string | null = null;
    if (hasMore && items.length > 0) {
        const lastItem = items[items.length - 1];
        nextCursor = encodeCursor({ score: lastItem.popularityScore });
    }

    return {
        items: items.map((p) => ({ ...p, hasVoted: undefined })),
        nextCursor,
        hasMore,
    };
}
