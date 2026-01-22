import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { CreatePollInput } from '../types/index.js';
import { NotFoundError } from '../middleware/errorHandler.js';
import { trackEvent } from '../utils/analytics.js';
import { calculatePopularityScore, chunkArray } from '../utils/helpers.js';
import type { Poll, Media, PollType, PollStatus, Gender, Prisma } from '@prisma/client';

type PollWithMedia = Poll & { media: Media[]; creator: { id: string; username: string; avatarUrl: string | null } };

/**
 * Create a new poll
 */
export async function createPoll(
    creatorId: string,
    input: CreatePollInput
): Promise<PollWithMedia> {
    const poll = await prisma.$transaction(async (tx) => {
        // Create the poll
        const newPoll = await tx.poll.create({
            data: {
                creatorId,
                type: input.type,
                title: input.title,
                commentsAllowed: input.commentsAllowed ?? true,
                messagesAllowed: input.messagesAllowed ?? true,
                status: input.type === 'COMPETITION' ? 'ACCUMULATING' : 'ACTIVE',
                isReady: input.type !== 'COMPETITION',
                expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
                media: {
                    create: input.media.map((m, index) => ({
                        url: m.url,
                        type: m.type,
                        order: m.order ?? index,
                        userId: m.userId,
                    })),
                },
            },
            include: {
                media: true,
                creator: {
                    select: { id: true, username: true, avatarUrl: true },
                },
            },
        });

        // Increment creator's poll count
        await tx.user.update({
            where: { id: creatorId },
            data: { pollsCount: { increment: 1 } },
        });

        return newPoll;
    });

    // Fan-out to followers' feeds (async, don't wait)
    fanOutPollToFollowers(poll.id, creatorId, poll.createdAt).catch(console.error);

    // Add to discover feed
    await redis.zadd(
        RedisKeys.discoverFeed(),
        poll.createdAt.getTime(),
        poll.id
    );

    trackEvent(creatorId, 'poll_created', { pollType: poll.type });

    return poll;
}

/**
 * Get poll by ID
 */
export async function getPollById(pollId: string): Promise<PollWithMedia | null> {
    return prisma.poll.findUnique({
        where: { id: pollId },
        include: {
            media: { orderBy: { order: 'asc' } },
            creator: {
                select: { id: true, username: true, avatarUrl: true },
            },
        },
    });
}

/**
 * Get polls by user
 */
export async function getPollsByUser(
    userId: string,
    cursor?: string,
    limit = 20
): Promise<{ polls: PollWithMedia[]; nextCursor: string | null }> {
    const polls = await prisma.poll.findMany({
        where: { creatorId: userId },
        include: {
            media: { orderBy: { order: 'asc' } },
            creator: {
                select: { id: true, username: true, avatarUrl: true },
            },
        },
        orderBy: { createdAt: 'desc' },
        take: limit + 1,
        ...(cursor && {
            cursor: { id: cursor },
            skip: 1,
        }),
    });

    const hasMore = polls.length > limit;
    const items = hasMore ? polls.slice(0, -1) : polls;

    return {
        polls: items,
        nextCursor: hasMore ? items[items.length - 1].id : null,
    };
}

/**
 * Update poll status
 */
export async function updatePollStatus(
    pollId: string,
    status: PollStatus
): Promise<Poll> {
    return prisma.poll.update({
        where: { id: pollId },
        data: { status },
    });
}

/**
 * Update popularity score for a poll
 */
export async function updatePollPopularity(pollId: string): Promise<void> {
    const poll = await prisma.poll.findUnique({
        where: { id: pollId },
        select: { createdAt: true, voteCount: true, commentCount: true },
    });

    if (!poll) return;

    const score = calculatePopularityScore(
        poll.createdAt,
        poll.voteCount,
        poll.commentCount
    );

    await prisma.poll.update({
        where: { id: pollId },
        data: { popularityScore: score },
    });

    // Update in discover feed
    await redis.zadd(RedisKeys.discoverFeed(), score, pollId);
}

/**
 * Delete a poll
 */
export async function deletePoll(pollId: string, userId: string): Promise<void> {
    const poll = await prisma.poll.findUnique({
        where: { id: pollId },
        select: { creatorId: true },
    });

    if (!poll) {
        throw NotFoundError('Poll');
    }

    if (poll.creatorId !== userId) {
        throw new Error('Not authorized to delete this poll');
    }

    await prisma.$transaction(async (tx) => {
        await tx.poll.delete({ where: { id: pollId } });
        await tx.user.update({
            where: { id: userId },
            data: { pollsCount: { decrement: 1 } },
        });
    });

    // Remove from discover feed
    await redis.zrem(RedisKeys.discoverFeed(), pollId);
}

/**
 * Fan out poll to followers' feeds
 */
async function fanOutPollToFollowers(
    pollId: string,
    creatorId: string,
    createdAt: Date
): Promise<void> {
    // Get all followers
    const followers = await prisma.follow.findMany({
        where: { followingId: creatorId },
        select: { followerId: true },
    });

    if (followers.length === 0) return;

    const pipeline = redis.pipeline();
    const timestamp = createdAt.getTime();

    for (const { followerId } of followers) {
        const feedKey = RedisKeys.userFollowingFeed(followerId);
        pipeline.zadd(feedKey, timestamp, pollId);
        // Keep only last 500 items
        pipeline.zremrangebyrank(feedKey, 0, -501);
    }

    await pipeline.exec();
}

/**
 * Get expired polls that need to be closed
 */
export async function getExpiredPolls(): Promise<Poll[]> {
    return prisma.poll.findMany({
        where: {
            status: 'ACTIVE',
            expiresAt: {
                lte: new Date(),
            },
        },
    });
}
