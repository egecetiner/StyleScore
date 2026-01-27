import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { CreatePollInput } from '../types/index.js';
import { NotFoundError } from '../middleware/errorHandler.js';
import { trackEvent } from '../utils/analytics.js';
import { chunkArray } from '../utils/helpers.js';
import { calculateVotes } from './feed.service.js';
import type { Poll, Media, PollType, PollStatus, Gender, Prisma } from '@prisma/client';

type PollWithMedia = Poll & { media: Media[]; creator: { id: string; username: string; avatarUrl: string | null } };

// Competition requires exactly 4 participants
const COMPETITION_REQUIRED_PARTICIPANTS = 4;

/**
 * Create a new poll
 * For COMPETITION type: joins existing waiting competition or creates new one
 */
export async function createPoll(
    creatorId: string,
    input: CreatePollInput
): Promise<PollWithMedia> {
    // For competition polls, use special handling
    if (input.type === 'COMPETITION') {
        return createOrJoinCompetition(creatorId, input);
    }

    // Regular poll creation
    const poll = await prisma.$transaction(async (tx) => {
        const newPoll = await tx.poll.create({
            data: {
                creatorId,
                type: input.type,
                title: input.title,
                commentsAllowed: input.commentsAllowed ?? true,
                goProfileAllowed: input.goProfileAllowed ?? true,
                status: 'ACTIVE',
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

    // Add to discover feed for non-competition polls
    await redis.zadd(
        RedisKeys.discoverFeed(),
        poll.createdAt.getTime(),
        poll.id
    );

    trackEvent(creatorId, 'poll_created', { pollType: poll.type });

    return poll;
}

/**
 * Create or join a competition poll
 * - Finds existing ACCUMULATING competition with same gender
 * - Joins if found, creates new if not
 * - When 4 participants reached, activates the competition
 */
async function createOrJoinCompetition(
    creatorId: string,
    input: CreatePollInput
): Promise<PollWithMedia> {
    // Get user's gender
    const user = await prisma.user.findUnique({
        where: { id: creatorId },
        select: { gender: true },
    });

    if (!user) {
        throw new Error('User not found');
    }

    const userGender = user.gender;

    // Find an existing ACCUMULATING competition that:
    // 1. Has status ACCUMULATING
    // 2. Has fewer than 4 participants
    // 3. User is not already in it
    // 4. Matches user's gender (check existing participants' genders)
    const existingCompetition = await findMatchingCompetition(creatorId, userGender);

    if (existingCompetition) {
        // Join existing competition
        return joinCompetition(creatorId, existingCompetition.id, input);
    } else {
        // Create new competition
        return createNewCompetition(creatorId, input);
    }
}

/**
 * Find a matching competition for the user to join
 */
async function findMatchingCompetition(
    userId: string,
    userGender: Gender
): Promise<Poll | null> {
    // Get waiting competitions
    const waitingCompetitions = await prisma.poll.findMany({
        where: {
            type: 'COMPETITION',
            status: 'ACCUMULATING',
            // User not already a participant
            NOT: {
                participants: {
                    has: userId,
                },
            },
        },
        include: {
            media: true,
        },
    });

    // Filter by gender compatibility
    // Rule: MEN and WOMEN cannot be in the same competition
    for (const competition of waitingCompetitions) {
        if (competition.participants.length >= COMPETITION_REQUIRED_PARTICIPANTS) {
            continue;
        }

        // Check if user can join this competition based on ALL participants' genders
        const canJoin = await canUserJoinCompetition(userId, userGender, competition.participants);

        if (canJoin) {
            return competition;
        }
    }

    return null;
}

/**
 * Check if a user can join a competition based on gender rules
 * Rule: MEN and WOMEN cannot be in the same competition
 */
async function canUserJoinCompetition(
    userId: string,
    userGender: Gender,
    participants: string[]
): Promise<boolean> {
    if (participants.length === 0) return true;

    // Get all participants' genders
    const participantUsers = await prisma.user.findMany({
        where: { id: { in: participants } },
        select: { gender: true },
    });

    const gendersInCompetition = participantUsers.map(u => u.gender);

    // Check if adding this user would create a MEN + WOMEN conflict
    const hasMen = gendersInCompetition.includes('MEN') || userGender === 'MEN';
    const hasWomen = gendersInCompetition.includes('WOMEN') || userGender === 'WOMEN';

    // MEN and WOMEN cannot be together
    if (hasMen && hasWomen) {
        return false;
    }

    return true;
}

/**
 * Check if two genders are compatible for same competition
 * Rule: MEN and WOMEN cannot be in the same competition
 * NONBINARY and OTHER can be with anyone
 */
function isGenderCompatible(userGender: Gender, competitionGender: Gender): boolean {
    // MEN and WOMEN cannot be together
    if (userGender === 'MEN' && competitionGender === 'WOMEN') return false;
    if (userGender === 'WOMEN' && competitionGender === 'MEN') return false;

    // All other combinations are allowed
    return true;
}

/**
 * Join an existing competition
 */
async function joinCompetition(
    userId: string,
    competitionId: string,
    input: CreatePollInput
): Promise<PollWithMedia> {
    const result = await prisma.$transaction(async (tx) => {
        // Get current competition
        const competition = await tx.poll.findUnique({
            where: { id: competitionId },
            include: { media: true },
        });

        if (!competition) {
            throw new Error('Competition not found');
        }

        // Check if already full
        if (competition.participants.length >= COMPETITION_REQUIRED_PARTICIPANTS) {
            throw new Error('Competition is already full');
        }

        // Check if user already in competition
        if (competition.participants.includes(userId)) {
            throw new Error('User already in this competition');
        }

        // Add user's media to competition
        const newMediaOrder = competition.media.length;
        await tx.media.create({
            data: {
                pollId: competitionId,
                url: input.media[0].url,
                type: input.media[0].type,
                order: newMediaOrder,
                userId: userId,
            },
        });

        // Add user to participants
        const newParticipants = [...competition.participants, userId];
        const isNowFull = newParticipants.length >= COMPETITION_REQUIRED_PARTICIPANTS;

        // Update competition
        const updatedCompetition = await tx.poll.update({
            where: { id: competitionId },
            data: {
                participants: newParticipants,
                // If we have 4 participants, activate the competition
                status: isNowFull ? 'ACTIVE' : 'ACCUMULATING',
            },
            include: {
                media: { orderBy: { order: 'asc' } },
                creator: {
                    select: { id: true, username: true, avatarUrl: true },
                },
            },
        });

        return { competition: updatedCompetition, isNowFull };
    });

    // If competition is now full and active, add to discover feed
    if (result.isNowFull) {
        await redis.zadd(
            RedisKeys.discoverFeed(),
            Date.now(),
            competitionId
        );

        trackEvent(userId, 'competition_activated', { pollId: competitionId });

        // TODO: Notify all participants that competition is ready
    }

    trackEvent(userId, 'competition_joined', { pollId: competitionId });

    return result.competition;
}

/**
 * Create a new competition (as first participant)
 */
async function createNewCompetition(
    creatorId: string,
    input: CreatePollInput
): Promise<PollWithMedia> {
    const poll = await prisma.$transaction(async (tx) => {
        const newPoll = await tx.poll.create({
            data: {
                creatorId,
                type: 'COMPETITION',
                title: input.title,
                commentsAllowed: input.commentsAllowed ?? true,
                goProfileAllowed: input.goProfileAllowed ?? true,
                status: 'ACCUMULATING', // Waiting for more participants
                participants: [creatorId], // Creator is first participant
                expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
                media: {
                    create: [{
                        url: input.media[0].url,
                        type: input.media[0].type,
                        order: 0,
                        userId: creatorId,
                    }],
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

    // Note: Competition is NOT added to discover feed until it's active

    trackEvent(creatorId, 'competition_created', { pollId: poll.id });

    return poll;
}

/**
 * Get competitions a user is participating in
 */
export async function getUserCompetitions(
    userId: string
): Promise<PollWithMedia[]> {
    return prisma.poll.findMany({
        where: {
            type: 'COMPETITION',
            participants: {
                has: userId,
            },
        },
        include: {
            media: { orderBy: { order: 'asc' } },
            creator: {
                select: { id: true, username: true, avatarUrl: true },
            },
        },
        orderBy: { createdAt: 'desc' },
    });
}

/**
 * Leave a competition (only if still ACCUMULATING)
 */
export async function leaveCompetition(
    userId: string,
    competitionId: string
): Promise<void> {
    const competition = await prisma.poll.findUnique({
        where: { id: competitionId },
        include: { media: true },
    });

    if (!competition) {
        throw NotFoundError('Competition');
    }

    if (competition.type !== 'COMPETITION') {
        throw new Error('Not a competition poll');
    }

    if (competition.status !== 'ACCUMULATING') {
        throw new Error('Cannot leave an active competition');
    }

    if (!competition.participants.includes(userId)) {
        throw new Error('User not in this competition');
    }

    await prisma.$transaction(async (tx) => {
        // Remove user's media
        await tx.media.deleteMany({
            where: {
                pollId: competitionId,
                userId: userId,
            },
        });

        // Remove user from participants
        const newParticipants = competition.participants.filter(p => p !== userId);

        if (newParticipants.length === 0) {
            // If no participants left, delete the competition
            await tx.poll.delete({ where: { id: competitionId } });
        } else {
            // Update participants list
            await tx.poll.update({
                where: { id: competitionId },
                data: { participants: newParticipants },
            });

            // If leaving user was the creator, transfer ownership to next participant
            if (competition.creatorId === userId) {
                await tx.poll.update({
                    where: { id: competitionId },
                    data: { creatorId: newParticipants[0] },
                });
            }
        }
    });

    trackEvent(userId, 'competition_left', { pollId: competitionId });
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
 * Get polls by user (includes competitions they're participating in)
 */
export async function getPollsByUser(
    userId: string,
    cursor?: string,
    limit = 20
): Promise<{ polls: PollWithMedia[]; nextCursor: string | null }> {
    // First, get competition poll IDs where user is a participant
    const competitionEntries = await prisma.competitionEntry.findMany({
        where: { userId, hasLeft: false },
        select: { pollId: true },
    });
    const competitionPollIds = competitionEntries.map(e => e.pollId);

    const polls = await prisma.poll.findMany({
        where: {
            OR: [
                { creatorId: userId },
                // Also include competitions where user is a participant
                {
                    type: 'COMPETITION',
                    id: { in: competitionPollIds },
                },
            ],
        },
        include: {
            media: { orderBy: { order: 'asc' } },
            creator: {
                select: { id: true, username: true, avatarUrl: true },
            },
            votes: {
                select: { choice: true, voterGender: true, weight: true },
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

    // Calculate vote statistics for each poll
    const pollsWithStats = items.map(poll => {
        const voteStats = calculateVotes(poll.type, poll.votes);
        const { votes: _rawVotes, ...pollWithoutRawVotes } = poll;
        return {
            ...pollWithoutRawVotes,
            votes: voteStats,
        };
    });

    return {
        polls: pollsWithStats as any,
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
 * Delete a poll
 */
export async function deletePoll(pollId: string, userId: string): Promise<void> {
    const poll = await prisma.poll.findUnique({
        where: { id: pollId },
        select: { creatorId: true, type: true, participants: true },
    });

    if (!poll) {
        throw NotFoundError('Poll');
    }

    // For competitions, any participant can leave but not delete
    if (poll.type === 'COMPETITION') {
        if (poll.participants.includes(userId)) {
            return leaveCompetition(userId, pollId);
        }
        throw new Error('Not authorized to delete this poll');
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

/**
 * Get waiting competitions count (for analytics)
 */
export async function getWaitingCompetitionsCount(): Promise<number> {
    return prisma.poll.count({
        where: {
            type: 'COMPETITION',
            status: 'ACCUMULATING',
        },
    });
}
