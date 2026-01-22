import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { VoteInput, HotOrNotChoice, BestPieceChoice, RateItChoice, CompetitionChoice } from '../types/index.js';
import { BadRequestError, ConflictError, NotFoundError } from '../middleware/errorHandler.js';
import { trackEvent } from '../utils/analytics.js';
import { updatePollPopularity } from './poll.service.js';
import type { Vote, Gender, PollType } from '@prisma/client';

/**
 * Cast a vote on a poll
 */
export async function castVote(
    voterId: string,
    voterGender: Gender,
    input: VoteInput
): Promise<Vote> {
    const { pollId, choice } = input;

    // Check if poll exists and is active
    const poll = await prisma.poll.findUnique({
        where: { id: pollId },
        select: { id: true, type: true, status: true, creatorId: true },
    });

    if (!poll) {
        throw NotFoundError('Poll');
    }

    if (poll.status !== 'ACTIVE') {
        throw BadRequestError('Poll is not active');
    }

    // Validate vote choice matches poll type
    validateVoteChoice(poll.type, choice);

    // Check for existing vote
    const existingVote = await prisma.vote.findUnique({
        where: {
            pollId_voterId: {
                pollId,
                voterId,
            },
        },
    });

    if (existingVote) {
        throw ConflictError('Already voted on this poll');
    }

    // Create vote in transaction
    const vote = await prisma.$transaction(async (tx) => {
        const newVote = await tx.vote.create({
            data: {
                pollId,
                voterId,
                choice: choice as object,
                voterGender,
            },
        });

        // Increment vote count on poll
        await tx.poll.update({
            where: { id: pollId },
            data: { voteCount: { increment: 1 } },
        });

        // Increment voter's vote count
        await tx.user.update({
            where: { id: voterId },
            data: { votesCount: { increment: 1 } },
        });

        // Create notification for poll creator (if not self-vote)
        if (poll.creatorId !== voterId) {
            await tx.notification.create({
                data: {
                    userId: poll.creatorId,
                    type: 'NEW_VOTE',
                    title: 'New Vote',
                    body: 'Someone voted on your poll!',
                    data: { pollId, voterId },
                },
            });
        }

        return newVote;
    });

    // Update poll popularity (async)
    updatePollPopularity(pollId).catch(console.error);

    // Update real-time vote cache
    await updateVoteCache(pollId, poll.type, choice, voterGender);

    trackEvent(voterId, 'poll_voted', { pollType: poll.type });

    return vote;
}

/**
 * Get vote by user on a poll
 */
export async function getUserVote(
    pollId: string,
    voterId: string
): Promise<Vote | null> {
    return prisma.vote.findUnique({
        where: {
            pollId_voterId: {
                pollId,
                voterId,
            },
        },
    });
}

/**
 * Get aggregated vote results for a poll
 */
export async function getPollVoteResults(pollId: string): Promise<VoteResults> {
    const poll = await prisma.poll.findUnique({
        where: { id: pollId },
        select: { type: true, voteCount: true },
    });

    if (!poll) {
        throw NotFoundError('Poll');
    }

    // Try to get from cache first
    const cachedResults = await redis.hgetall(RedisKeys.pollVotes(pollId));

    if (Object.keys(cachedResults).length > 0) {
        return parseVoteCache(poll.type, cachedResults, poll.voteCount);
    }

    // Calculate from database
    const votes = await prisma.vote.findMany({
        where: { pollId },
        select: { choice: true, voterGender: true },
    });

    return calculateVoteResults(poll.type, votes);
}

/**
 * Validate vote choice matches poll type
 */
function validateVoteChoice(
    pollType: PollType,
    choice: HotOrNotChoice | BestPieceChoice | RateItChoice | CompetitionChoice
): void {
    switch (pollType) {
        case 'HOT_OR_NOT':
            if (!('choice' in choice) || !['HOT', 'NOT'].includes((choice as HotOrNotChoice).choice)) {
                throw BadRequestError('Invalid vote choice for HOT_OR_NOT poll');
            }
            break;
        case 'BEST_PIECE':
            if (!('rankings' in choice) || !(choice as BestPieceChoice).rankings) {
                throw BadRequestError('Invalid vote choice for BEST_PIECE poll');
            }
            break;
        case 'RATE_IT':
            if (!('ratings' in choice) || !Array.isArray((choice as RateItChoice).ratings)) {
                throw BadRequestError('Invalid vote choice for RATE_IT poll');
            }
            break;
        case 'COMPETITION':
            if (!('rankings' in choice) || !Array.isArray((choice as CompetitionChoice).rankings)) {
                throw BadRequestError('Invalid vote choice for COMPETITION poll');
            }
            break;
    }
}

/**
 * Update vote cache in Redis
 */
async function updateVoteCache(
    pollId: string,
    pollType: PollType,
    choice: HotOrNotChoice | BestPieceChoice | RateItChoice | CompetitionChoice,
    voterGender: Gender
): Promise<void> {
    const cacheKey = RedisKeys.pollVotes(pollId);
    const pipeline = redis.pipeline();

    pipeline.hincrby(cacheKey, 'total', 1);
    pipeline.hincrby(cacheKey, `gender:${voterGender}`, 1);

    switch (pollType) {
        case 'HOT_OR_NOT': {
            const hotOrNot = choice as HotOrNotChoice;
            pipeline.hincrby(cacheKey, hotOrNot.choice.toLowerCase(), 1);
            pipeline.hincrby(cacheKey, `${hotOrNot.choice.toLowerCase()}:${voterGender}`, 1);
            break;
        }
        case 'RATE_IT': {
            const rateIt = choice as RateItChoice;
            for (const rating of rateIt.ratings) {
                pipeline.hincrby(cacheKey, `media:${rating.mediaIndex}:total`, rating.score);
                pipeline.hincrby(cacheKey, `media:${rating.mediaIndex}:count`, 1);
            }
            break;
        }
        // Add more cases as needed
    }

    // Expire cache after 24 hours
    pipeline.expire(cacheKey, 86400);

    await pipeline.exec();
}

// Types for vote results
interface VoteResults {
    total: number;
    byGender: Record<Gender, number>;
    details: unknown;
}

function parseVoteCache(
    pollType: PollType,
    cache: Record<string, string>,
    total: number
): VoteResults {
    const byGender: Record<Gender, number> = {
        MEN: parseInt(cache['gender:MEN'] || '0'),
        WOMEN: parseInt(cache['gender:WOMEN'] || '0'),
        NONBINARY: parseInt(cache['gender:NONBINARY'] || '0'),
        OTHER: parseInt(cache['gender:OTHER'] || '0'),
    };

    return {
        total,
        byGender,
        details: cache, // Return raw cache for now
    };
}

function calculateVoteResults(
    pollType: PollType,
    votes: Array<{ choice: unknown; voterGender: Gender }>
): VoteResults {
    const total = votes.length;
    const byGender: Record<Gender, number> = {
        MEN: 0,
        WOMEN: 0,
        NONBINARY: 0,
        OTHER: 0,
    };

    for (const vote of votes) {
        byGender[vote.voterGender]++;
    }

    return {
        total,
        byGender,
        details: votes.map((v) => v.choice),
    };
}
