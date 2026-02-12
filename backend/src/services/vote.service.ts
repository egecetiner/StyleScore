import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { VoteInput, HotOrNotChoice, BestPieceChoice, RateItChoice, CompetitionChoice } from '../types/index.js';
import { BadRequestError, ConflictError, NotFoundError, ForbiddenError } from '../middleware/errorHandler.js';
import { trackEvent } from '../utils/analytics.js';
import { getErrorText, getUserLanguage } from '../utils/error-i18n.js';
import { calculateVotes as calculateVotesForPoll } from './feed.service.js';
import { processNotificationEvent, VOTE_MILESTONES } from './notification-engine.service.js';
import type { Vote, Gender, PollType } from '@prisma/client';

/**
 * Cast a vote on a poll
 */
export async function castVote(
    voterId: string,
    voterGender: Gender,
    input: VoteInput
): Promise<{ vote: Vote; pointsEarned: number; multiplierApplied: boolean }> {
    const { pollId, choice, source } = input;

    // Check if poll exists and is active
    const poll = await prisma.poll.findUnique({
        where: { id: pollId },
        select: {
            id: true,
            type: true,
            status: true,
            creatorId: true,
            voteCount: true,
            ratingAverage: true,
            resultsByGender: true,
        },
    });

    if (!poll) {
        throw NotFoundError('Poll');
    }

    if (poll.status !== 'ACTIVE') {
        const lang = await getUserLanguage(voterId);
        throw BadRequestError(getErrorText(lang, 'pollNotActive'));
    }

    // Check if user is voting on their own poll
    if (poll.creatorId === voterId) {
        const lang = await getUserLanguage(voterId);
        throw ForbiddenError(getErrorText(lang, 'cannotVoteOwnPoll'));
    }

    // Check if user is a participant in this competition
    if (poll.type === 'COMPETITION') {
        const isParticipant = await prisma.competitionEntry.findFirst({
            where: { pollId, userId: voterId, hasLeft: false },
        });
        if (isParticipant) {
            const lang = await getUserLanguage(voterId);
            throw ForbiddenError(getErrorText(lang, 'cannotVoteOwnCompetition'));
        }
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
        const lang = await getUserLanguage(voterId);
        throw ConflictError(getErrorText(lang, 'alreadyVoted'));
    }

    // Calculate stylist points (ONLY if source is home_feed and poll has 20+ votes)
    let pointsEarned = 0;
    let multiplierApplied = false;

    const user = await prisma.user.findUnique({
        where: { id: voterId },
        select: { votesCount: true },
    });

    let voteWeight = (user?.votesCount || 0) >= 10 ? 2 : 1;

    if (source === 'other_profile') {
        voteWeight = 0;
    }

    if (source === 'home_feed' && (poll.voteCount + voteWeight) >= 10 && voteWeight > 0) {
        pointsEarned = await calculateStylistPoints(
            poll.type,
            choice,
            poll,
            voterGender,
            voteWeight
        );

        if (voteWeight === 2) {
            pointsEarned *= 2;
            multiplierApplied = true;
        }
    }

    // Create vote in transaction
    const vote = await prisma.$transaction(async (tx) => {
        const newVote = await tx.vote.create({
            data: {
                pollId,
                voterId,
                choice: choice as object,
                voterGender,
                source,
                pointsEarned,
                weight: voteWeight,
            },
        });

        // Increment vote count on poll
        await tx.poll.update({
            where: { id: pollId },
            data: {
                voteCount: { increment: voteWeight },
                lastVoteAt: new Date(),
            },
        });

        // Update user stats and votedPolls
        const currentVotesCount = user?.votesCount || 0;

        // Only increment votesCount if this is a real vote (not from other_profile)
        const userUpdateData: any = {
            votedPolls: { push: pollId },
        };

        // Only update votesCount for real votes (weight > 0)
        if (voteWeight > 0) {
            const nextVotesCount = currentVotesCount >= 10 ? 1 : currentVotesCount + 1;
            userUpdateData.votesCount = nextVotesCount;
        }

        if (pointsEarned > 0) {
            userUpdateData.stylistPoints = { increment: pointsEarned };
        }

        await tx.user.update({
            where: { id: voterId },
            data: userUpdateData
        });

        // Update competition scores if applicable
        if (poll.type === 'COMPETITION') {
            await updateCompetitionScores(pollId, choice as CompetitionChoice, tx);
        }

        // Update results by gender
        await updateResultsByGender(pollId, poll.type, choice, voterGender, tx, voteWeight);

        return newVote;
    });

    // ── Notification Engine Integration (outside transaction) ──
    // For competitions, notify ALL participants (not just creator)
    const notifyUserIds: string[] = [];
    if (poll.type === 'COMPETITION') {
        const entries = await prisma.competitionEntry.findMany({
            where: { pollId, hasLeft: false },
            select: { userId: true },
        });
        for (const entry of entries) {
            if (entry.userId && entry.userId !== voterId) {
                notifyUserIds.push(entry.userId);
            }
        }
    } else if (poll.creatorId !== voterId) {
        notifyUserIds.push(poll.creatorId);
    }

    for (const targetUserId of notifyUserIds) {
        const now = new Date();
        const newVoteCount = poll.voteCount + voteWeight;

        if (newVoteCount === 1) {
            // First vote → Tier 1 (instant)
            await processNotificationEvent({
                type: 'FIRST_VOTE',
                actorId: voterId,
                targetUserId,
                pollId,
                createdAt: now,
            });
        }

        // Vote milestone check → Tier 2 (batch)
        for (const milestone of VOTE_MILESTONES) {
            if (poll.voteCount < milestone && newVoteCount >= milestone) {
                await processNotificationEvent({
                    type: 'VOTE_MILESTONE',
                    actorId: voterId,
                    targetUserId,
                    pollId,
                    data: { milestoneCount: milestone },
                    createdAt: now,
                });
                break; // Only one milestone per vote
            }
        }
    }

    // Update real-time vote cache
    await updateVoteCache(pollId, poll.type, choice, voterGender, voteWeight);

    trackEvent(voterId, 'poll_voted', { pollType: poll.type, pointsEarned });

    return { vote, pointsEarned, multiplierApplied };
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
        select: { choice: true, voterGender: true, weight: true },
    });

    return calculateVoteResults(poll.type, votes as any);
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
            const bestPieceChoice = choice as BestPieceChoice;
            if (!('choiceIndex' in choice) ||
                typeof bestPieceChoice.choiceIndex !== 'number' ||
                bestPieceChoice.choiceIndex < 0 ||
                bestPieceChoice.choiceIndex > 3) {
                throw BadRequestError('Invalid vote choice for BEST_PIECE poll. choiceIndex must be 0-3.');
            }
            break;
        case 'RATE_IT':
            if (!('rating' in choice) || typeof (choice as RateItChoice).rating !== 'number') {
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
    voterGender: Gender,
    voteWeight: number = 1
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
            pipeline.hincrby(cacheKey, 'rating:total', rateIt.rating);
            pipeline.hincrby(cacheKey, 'rating:count', 1);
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
    votes: Array<{ choice: unknown; voterGender: Gender; weight: number }>
): VoteResults {
    let total = 0;
    const byGender: Record<Gender, number> = {
        MEN: 0,
        WOMEN: 0,
        NONBINARY: 0,
        OTHER: 0,
    };

    for (const vote of votes) {
        const weight = vote.weight ?? 1;
        total += weight;
        byGender[vote.voterGender] += weight;
    }

    return {
        total,
        byGender,
        details: votes.map((v) => v.choice),
    };
}

/**
 * Calculate stylist points based on poll type and vote accuracy
 */
async function calculateStylistPoints(
    pollType: PollType,
    choice: HotOrNotChoice | BestPieceChoice | RateItChoice | CompetitionChoice,
    poll: any,
    voterGender: Gender,
    voteWeight: number = 1
): Promise<number> {
    switch (pollType) {
        case 'HOT_OR_NOT':
            return calculateHotOrNotPoints(choice as HotOrNotChoice, poll, voteWeight);

        case 'BEST_PIECE':
            return calculateBestPiecePoints(choice as BestPieceChoice, poll, voteWeight);

        case 'RATE_IT':
            return calculateRateItPoints(choice as RateItChoice, poll, voteWeight);

        case 'COMPETITION':
            return calculateCompetitionPoints(choice as CompetitionChoice, poll); // Competition points depend on placement matching, not aggregations changing logic usually, but let's check

        default:
            return 0;
    }
}

/**
 * Calculate points for Hot or Not votes (2 points if voting with majority)
 */
function calculateHotOrNotPoints(choice: HotOrNotChoice, poll: any, voteWeight: number = 1): number {
    const results = poll.resultsByGender as any;
    if (!results || !results.all) return 0;

    let hotVotes = results.all.HOT || 0;
    let notVotes = results.all.NOT || 0;

    // Add current vote
    if (choice.choice === 'HOT') {
        hotVotes += voteWeight;
    } else if (choice.choice === 'NOT') {
        notVotes += voteWeight;
    }

    if (hotVotes === notVotes) return 0; // Tie case

    const majorityChoice = hotVotes > notVotes ? 'HOT' : 'NOT';

    return choice.choice === majorityChoice ? 2 : 0;
}

/**
 * Calculate points for Best Piece votes (points = number of options if voting with majority)
 */
function calculateBestPiecePoints(choice: BestPieceChoice, poll: any, voteWeight: number = 1): number {
    const results = poll.resultsByGender as any;
    if (!results || !results.all) return 0;

    // Find which option has the most votes
    let maxVotes = 0;
    let majorityIndex = 0;
    let totalOptions = 0;

    for (const key in results.all) {
        if (key.startsWith('choice')) {
            totalOptions++;
            let votes = results.all[key] || 0;

            // Add current vote
            if (key === `choice${choice.choiceIndex}`) {
                votes += voteWeight;
            }

            if (votes > maxVotes) {
                maxVotes = votes;
                majorityIndex = parseInt(key.replace('choice', ''));
            }
        }
    }

    return choice.choiceIndex === majorityIndex ? totalOptions : 0;
}

/**
 * Calculate points for Rate It votes using distance-based scoring
 * 
 * Scoring Rules:
 * - Tier 1 (Perfect): diff <= 0.5 → 5 Points
 * - Tier 2 (Close): diff > 0.5 AND diff <= 1.0 → 2 Points
 * - Tier 3 (Miss): diff > 1.0 → 0 Points
 */
function calculateRateItPoints(choice: RateItChoice, poll: any, voteWeight: number = 1): number {
    // If no existing average, use the current vote as the average (which matches perfectly)
    if (!poll.ratingAverage && poll.ratingAverage !== 0) return 5;

    // Recalculate average including current vote
    const currentSum = poll.ratingSum || (poll.ratingAverage * poll.voteCount) || 0;
    const currentCount = poll.voteCount || 0;

    const newSum = currentSum + (choice.rating * voteWeight);
    const newCount = currentCount + voteWeight;

    const average = newSum / newCount;

    // Calculate distance between user vote and average
    const diff = Math.abs(choice.rating - average);

    // Apply distance-based scoring
    if (diff <= 0.5) {
        // Tier 1 (Perfect): Within 0.5 of the average
        return 5;
    } else if (diff <= 1.0) {
        // Tier 2 (Close): Within 1.0 of the average
        return 2;
    } else {
        // Tier 3 (Miss): More than 1.0 away from average
        return 0;
    }
}

/**
 * Calculate points for Competition votes (2 points per correct placement)
 * Compares user's ranking with current poll results to award points
 * Max 8 points (4 positions × 2 points)
 */
function calculateCompetitionPoints(choice: CompetitionChoice, poll: any): number {
    const results = poll.resultsByGender as any;
    if (!results || !results.all || !results.all.rankings) return 0;

    // Calculate current standings based on all previous rankings
    const allRankings = results.all.rankings as number[][];
    if (allRankings.length === 0) return 0;

    // Calculate total points per media from all previous votes
    const mediaPoints = [0, 0, 0, 0];
    const RANK_POINTS = [10, 6, 3, 0];

    for (const ranking of allRankings) {
        ranking.forEach((mediaIndex, rank) => {
            if (mediaIndex >= 0 && mediaIndex <= 3 && rank < 4) {
                mediaPoints[mediaIndex] += RANK_POINTS[rank];
            }
        });
    }

    // Determine current ranking order by sorting media by points (highest first)
    const currentRanking = [0, 1, 2, 3]
        .sort((a, b) => mediaPoints[b] - mediaPoints[a]);

    // Compare user's ranking with current results
    // Award 2 points for each correct position
    let points = 0;
    const userRanking = choice.rankings;

    for (let position = 0; position < Math.min(userRanking.length, 4); position++) {
        // User placed mediaX at position Y
        // Check if mediaX is also at position Y in current results
        if (userRanking[position] === currentRanking[position]) {
            points += 2;
        }
    }

    return points; // Max 8 (4 positions × 2 points)
}

/**
 * Update competition scores when a vote is cast
 */
async function updateCompetitionScores(
    pollId: string,
    choice: CompetitionChoice,
    tx: any
): Promise<void> {
    const { rankings } = choice;

    // Rankings is an array of indices [0, 2, 1, 3] representing 1st, 2nd, 3rd, 4th
    const points = [10, 6, 3, 0]; // Points for each placement

    for (let placement = 0; placement < rankings.length; placement++) {
        const entryIndex = rankings[placement];
        const pointsToAdd = points[placement];

        // Update the competition entry's total points
        // We need to find the entry by media index
        const entries = await tx.competitionEntry.findMany({
            where: { pollId },
            orderBy: { joinedAt: 'asc' },
        });

        if (entries[entryIndex]) {
            await tx.competitionEntry.update({
                where: { id: entries[entryIndex].id },
                data: {
                    totalPoints: { increment: pointsToAdd },
                },
            });
        }
    }
}

/**
 * Update results by gender aggregate
 */
async function updateResultsByGender(
    pollId: string,
    pollType: PollType,
    choice: HotOrNotChoice | BestPieceChoice | RateItChoice | CompetitionChoice,
    voterGender: Gender,
    tx: any,
    voteWeight: number = 1
): Promise<void> {
    const poll = await tx.poll.findUnique({
        where: { id: pollId },
        select: { resultsByGender: true },
    });

    const results = (poll?.resultsByGender as any) || {};

    // Initialize if not exists
    if (!results.all) results.all = {};
    if (!results.men) results.men = {};
    if (!results.women) results.women = {};
    if (!results.nonbinary) results.nonbinary = {};
    if (!results.other) results.other = {};

    const genderKey = voterGender.toLowerCase();

    // Update based on poll type
    switch (pollType) {
        case 'HOT_OR_NOT': {
            const hotOrNot = choice as HotOrNotChoice;
            const voteKey = hotOrNot.choice;
            results.all[voteKey] = (results.all[voteKey] || 0) + voteWeight;
            results[genderKey][voteKey] = (results[genderKey][voteKey] || 0) + voteWeight;
            break;
        }
        case 'BEST_PIECE': {
            const bestPiece = choice as BestPieceChoice;
            const voteKey = `choice${bestPiece.choiceIndex}`;
            results.all[voteKey] = (results.all[voteKey] || 0) + voteWeight;
            results[genderKey][voteKey] = (results[genderKey][voteKey] || 0) + voteWeight;
            break;
        }
        case 'RATE_IT': {
            const rateIt = choice as RateItChoice;
            // Track sum and count for average calculation
            if (!results.all.rating) results.all.rating = { sum: 0, count: 0 };
            if (!results[genderKey].rating) results[genderKey].rating = { sum: 0, count: 0 };

            results.all.rating.sum += rateIt.rating * voteWeight;
            results.all.rating.count += voteWeight;
            results[genderKey].rating.sum += rateIt.rating * voteWeight;
            results[genderKey].rating.count += voteWeight;

            // Update poll's ratingAverage
            const totalSum = results.all.rating.sum;
            const totalCount = results.all.rating.count;
            if (totalCount > 0) {
                await tx.poll.update({
                    where: { id: pollId },
                    data: {
                        ratingAverage: totalSum / totalCount,
                        ratingSum: totalSum,
                    },
                });
            }
            break;
        }
        case 'COMPETITION': {
            const competition = choice as CompetitionChoice;
            // Store rankings logic remains similar, but if we want to weight it:
            // For rankings, we usually store the *list* of rankings used to calculate placement points.
            // If we want to weight the "popularity" of the choosing, we might add it multiple times.
            // However, typical competition logic (calculateCompetitionPoints) iterates over ALL rankings.
            // So adding it multiple times is the correct way to "weight" it for future voters.
            results.all.rankings = results.all.rankings || [];
            results[genderKey].rankings = results[genderKey].rankings || [];

            for (let i = 0; i < voteWeight; i++) {
                results.all.rankings.push(competition.rankings);
                results[genderKey].rankings.push(competition.rankings);
            }
            break;
        }
    }

    // Save updated results
    await tx.poll.update({
        where: { id: pollId },
        data: { resultsByGender: results },
    });
}

/**
 * Get polls that a user has voted on
 * Returns polls with full media data, ordered by vote creation time (most recent first)
 */
export async function getVotedPollsByUser(
    userId: string,
    cursor?: string,
    limit = 20
): Promise<{ polls: any[]; nextCursor: string | null }> {
    // Get votes with their associated polls and poll votes for calculating statistics
    const votes = await prisma.vote.findMany({
        where: { voterId: userId },
        include: {
            poll: {
                include: {
                    media: { orderBy: { order: 'asc' } },
                    creator: {
                        select: { id: true, username: true, avatarUrl: true },
                    },
                    votes: {
                        select: { choice: true, voterGender: true, weight: true },
                    },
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

    const hasMore = votes.length > limit;
    const items = hasMore ? votes.slice(0, -1) : votes;

    // Extract polls from votes, adding hasVoted, votedChoice, and calculated vote statistics
    const polls = items.map(vote => {
        const pollVoteStats = calculateVotesForPoll(vote.poll.type, (vote.poll as any).votes); // Type assertion for compatibility
        const { votes: _rawVotes, ...pollWithoutRawVotes } = vote.poll;

        return {
            ...pollWithoutRawVotes,
            hasVoted: true,
            votedChoice: vote.choice,
            votes: pollVoteStats,
        };
    });

    return {
        polls,
        nextCursor: hasMore ? items[items.length - 1].id : null,
    };
}

/**
 * Get user's votes for multiple poll IDs
 * Returns a map of pollId -> Vote for efficient lookup
 */
export async function getUserVotesByPollIds(
    pollIds: string[],
    voterId: string
): Promise<Record<string, Vote>> {
    if (pollIds.length === 0) return {};

    const votes = await prisma.vote.findMany({
        where: {
            pollId: { in: pollIds },
            voterId,
        },
    });

    return votes.reduce((acc, vote) => {
        acc[vote.pollId] = vote;
        return acc;
    }, {} as Record<string, Vote>);
}
