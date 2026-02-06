import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { CreatePollInput } from '../types/index.js';
import { NotFoundError } from '../middleware/errorHandler.js';
import { trackEvent } from '../utils/analytics.js';
import { chunkArray } from '../utils/helpers.js';
import { calculateVotes, isBlocked } from './feed.service.js';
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
                        thumbnailUrl: m.thumbnail,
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
    // Get waiting competitions where user is not already a participant
    const waitingCompetitions = await prisma.poll.findMany({
        where: {
            type: 'COMPETITION',
            status: 'ACCUMULATING',
            // User not already a participant via CompetitionEntry
            NOT: {
                competitionEntries: {
                    some: {
                        userId: userId,
                        hasLeft: false,
                    },
                },
            },
        },
        include: {
            media: true,
            competitionEntries: {
                where: { hasLeft: false },
                select: { userId: true },
            },
        },
    });

    // Filter by gender compatibility
    // Rule: MEN and WOMEN cannot be in the same competition
    for (const competition of waitingCompetitions) {
        const participantIds = competition.competitionEntries.map(e => e.userId).filter((id): id is string => id !== null);

        if (participantIds.length >= COMPETITION_REQUIRED_PARTICIPANTS) {
            continue;
        }

        // Check if user can join this competition based on ALL participants' genders
        const canJoin = await canUserJoinCompetition(userId, userGender, participantIds);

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
        // Get current competition with entries
        const competition = await tx.poll.findUnique({
            where: { id: competitionId },
            include: {
                media: true,
                competitionEntries: {
                    where: { hasLeft: false },
                },
            },
        });

        if (!competition) {
            throw new Error('Competition not found');
        }

        const currentParticipantCount = competition.competitionEntries.length;

        // Check if already full
        if (currentParticipantCount >= COMPETITION_REQUIRED_PARTICIPANTS) {
            throw new Error('Competition is already full');
        }

        // Check if user already in competition
        const existingEntry = competition.competitionEntries.find(e => e.userId === userId);
        if (existingEntry) {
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
                goProfileAllowed: input.media[0].goProfileAllowed ?? input.goProfileAllowed ?? true,
                thumbnailUrl: input.media[0].thumbnail,
            },
        });

        // Create competition entry for user
        await tx.competitionEntry.create({
            data: {
                pollId: competitionId,
                userId: userId,
                mediaUrl: input.media[0].url,
                thumbnailUrl: input.media[0].thumbnail,
            },
        });

        // Increment user's poll count (competition counts as a poll for the participant)
        await tx.user.update({
            where: { id: userId },
            data: { pollsCount: { increment: 1 } },
        });

        const newParticipantCount = currentParticipantCount + 1;
        const isNowFull = newParticipantCount >= COMPETITION_REQUIRED_PARTICIPANTS;

        // Update competition status if full
        const updatedCompetition = await tx.poll.update({
            where: { id: competitionId },
            data: {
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
                expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
                media: {
                    create: [{
                        url: input.media[0].url,
                        type: input.media[0].type,
                        order: 0,
                        userId: creatorId,
                        goProfileAllowed: input.media[0].goProfileAllowed ?? input.goProfileAllowed ?? true,
                        thumbnailUrl: input.media[0].thumbnail,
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

        // Create competition entry for creator
        await tx.competitionEntry.create({
            data: {
                pollId: newPoll.id,
                userId: creatorId,
                mediaUrl: input.media[0].url,
                thumbnailUrl: input.media[0].thumbnail,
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
            competitionEntries: {
                some: {
                    userId: userId,
                    hasLeft: false,
                },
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
 * Leave a competition (works for both ACCUMULATING and ACTIVE status)
 * For ACCUMULATING: Removes user's media and entry, deletes poll if no participants left
 * For ACTIVE: Removes user's media and marks entry as left, poll continues for remaining participants
 */
export async function leaveCompetition(
    userId: string,
    competitionId: string
): Promise<void> {
    const competition = await prisma.poll.findUnique({
        where: { id: competitionId },
        include: {
            media: true,
            competitionEntries: {
                where: { hasLeft: false },
            },
        },
    });

    if (!competition) {
        throw NotFoundError('Competition');
    }

    if (competition.type !== 'COMPETITION') {
        throw new Error('Not a competition poll');
    }

    // Check if user is in this competition
    const userEntry = competition.competitionEntries.find(e => e.userId === userId);
    if (!userEntry) {
        throw new Error('User not in this competition');
    }

    const remainingParticipants = competition.competitionEntries.filter(e => e.userId !== userId);
    const isActiveCompetition = competition.status === 'ACTIVE';

    await prisma.$transaction(async (tx) => {
        if (isActiveCompetition) {
            // ACTIVE competition: Mark media as left (keep for placeholder display)
            await tx.media.updateMany({
                where: {
                    pollId: competitionId,
                    userId: userId,
                },
                data: {
                    hasLeft: true,
                },
            });
        } else {
            // ACCUMULATING competition: Delete media (slot becomes available for new participant)
            await tx.media.deleteMany({
                where: {
                    pollId: competitionId,
                    userId: userId,
                },
            });
        }

        if (isActiveCompetition) {
            // ACTIVE competition: Mark entry as left
            await tx.competitionEntry.update({
                where: { id: userEntry.id },
                data: { hasLeft: true },
            });
        } else {
            // ACCUMULATING competition: Delete entry entirely (slot becomes available)
            await tx.competitionEntry.delete({
                where: { id: userEntry.id },
            });
        }

        // Decrement user's poll count
        await tx.user.update({
            where: { id: userId },
            data: { pollsCount: { decrement: 1 } },
        });

        // For ACCUMULATING competitions: delete poll if no participants left
        // For ACTIVE competitions: keep poll alive (voting already started)
        if (!isActiveCompetition && remainingParticipants.length === 0) {
            // If no participants left and still accumulating, delete the competition
            await tx.poll.delete({ where: { id: competitionId } });
        } else if (remainingParticipants.length > 0) {
            // If leaving user was the creator, transfer ownership to next participant
            if (competition.creatorId === userId && remainingParticipants[0].userId) {
                await tx.poll.update({
                    where: { id: competitionId },
                    data: { creatorId: remainingParticipants[0].userId },
                });
            }
        }
    });

    // If active competition, remove from discover feed since it's now incomplete
    if (isActiveCompetition) {
        await redis.zrem(RedisKeys.discoverFeed(), competitionId);
    }

    trackEvent(userId, 'competition_left', { pollId: competitionId, wasActive: isActiveCompetition });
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
 * If viewerId is provided and blocked, only shows COMPETITION polls (exempt from block)
 * Competition polls are sorted by user's join date, not poll creation date
 */
export async function getPollsByUser(
    userId: string,
    viewerId?: string,
    cursor?: string,
    limit = 20
): Promise<{ polls: PollWithMedia[]; nextCursor: string | null }> {
    // Check if blocked (either direction)
    const isBlockedStatus = viewerId ? await isBlocked(viewerId, userId) : false;

    // Get competition entries with their join dates
    const competitionEntries = await prisma.competitionEntry.findMany({
        where: { userId, hasLeft: false },
        select: { pollId: true, joinedAt: true },
    });
    const competitionPollIds = competitionEntries.map(e => e.pollId);
    const competitionJoinDates = new Map(competitionEntries.map(e => [e.pollId, e.joinedAt]));

    // For blocked users, only show competition polls
    if (isBlockedStatus) {
        const competitionPolls = await prisma.poll.findMany({
            where: {
                type: 'COMPETITION',
                id: { in: competitionPollIds },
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
        });

        // Sort by user's join date (desc)
        const sortedPolls = competitionPolls.sort((a, b) => {
            const aDate = competitionJoinDates.get(a.id) || a.createdAt;
            const bDate = competitionJoinDates.get(b.id) || b.createdAt;
            return bDate.getTime() - aDate.getTime();
        });

        // Apply pagination
        const startIndex = cursor ? sortedPolls.findIndex(p => p.id === cursor) + 1 : 0;
        const paginatedPolls = sortedPolls.slice(startIndex, startIndex + limit + 1);
        const hasMore = paginatedPolls.length > limit;
        const items = hasMore ? paginatedPolls.slice(0, -1) : paginatedPolls;

        const pollsWithStats = items.map(poll => {
            const voteStats = calculateVotes(poll.type, poll.votes);
            const { votes: _rawVotes, ...pollWithoutRawVotes } = poll;

            // For COMPETITION polls, shuffle media order randomly for fair voting
            let processedMedia = poll.media;
            if (viewerId) {
                // Add originalIndex to each media item before shuffling
                const mediaWithIndices = poll.media.map((m: any, idx: number) => ({
                    ...m,
                    originalIndex: idx,
                }));
                // Simple Fisher-Yates shuffle
                for (let i = mediaWithIndices.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [mediaWithIndices[i], mediaWithIndices[j]] = [mediaWithIndices[j], mediaWithIndices[i]];
                }
                processedMedia = mediaWithIndices;
            }

            return {
                ...pollWithoutRawVotes,
                media: processedMedia,
                votes: voteStats,
            };
        });

        return {
            polls: pollsWithStats as any,
            nextCursor: hasMore ? items[items.length - 1].id : null,
        };
    }

    // Get user's own non-competition polls
    const ownPolls = await prisma.poll.findMany({
        where: {
            creatorId: userId,
            type: { not: 'COMPETITION' },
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
    });

    // Get competition polls where user is a participant
    const competitionPolls = await prisma.poll.findMany({
        where: {
            type: 'COMPETITION',
            id: { in: competitionPollIds },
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
    });

    // Combine and sort: own polls by createdAt, competition polls by join date
    type PollWithSortDate = (typeof ownPolls[number] | typeof competitionPolls[number]) & { _sortDate: Date };

    const allPolls: PollWithSortDate[] = [
        ...ownPolls.map(p => ({ ...p, _sortDate: p.createdAt })),
        ...competitionPolls.map(p => ({
            ...p,
            _sortDate: competitionJoinDates.get(p.id) || p.createdAt,
        })),
    ];

    // Sort by _sortDate descending
    allPolls.sort((a, b) => b._sortDate.getTime() - a._sortDate.getTime());

    // Apply cursor-based pagination
    const startIndex = cursor ? allPolls.findIndex(p => p.id === cursor) + 1 : 0;
    const paginatedPolls = allPolls.slice(startIndex, startIndex + limit + 1);
    const hasMore = paginatedPolls.length > limit;
    const items = hasMore ? paginatedPolls.slice(0, -1) : paginatedPolls;

    // Calculate vote statistics for each poll and shuffle competition media per-viewer
    const pollsWithStats = items.map(poll => {
        const voteStats = calculateVotes(poll.type, poll.votes);
        const { votes: _rawVotes, _sortDate: _ignore, ...pollWithoutRawVotes } = poll as any;

        // For COMPETITION polls, shuffle media order randomly for fair voting
        let processedMedia = poll.media;
        if (poll.type === 'COMPETITION') {
            // Add originalIndex to each media item before shuffling
            const mediaWithIndices = poll.media.map((m: any, idx: number) => ({
                ...m,
                originalIndex: idx,
            }));
            // Simple Fisher-Yates shuffle
            for (let i = mediaWithIndices.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [mediaWithIndices[i], mediaWithIndices[j]] = [mediaWithIndices[j], mediaWithIndices[i]];
            }
            processedMedia = mediaWithIndices;
        }

        return {
            ...pollWithoutRawVotes,
            media: processedMedia,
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
        select: {
            creatorId: true,
            type: true,
            competitionEntries: {
                where: { hasLeft: false },
                select: { userId: true },
            },
        },
    });

    if (!poll) {
        throw NotFoundError('Poll');
    }

    // For competitions, any participant can leave but not delete
    if (poll.type === 'COMPETITION') {
        const isParticipant = poll.competitionEntries.some(e => e.userId === userId);
        if (isParticipant) {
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

/**
 * Update poll settings (commentsAllowed, goProfileAllowed)
 * For non-competition polls: Only the poll creator can update
 * For competition polls: Any participant can update goProfileAllowed
 */
export async function updatePoll(
    pollId: string,
    userId: string,
    updates: { commentsAllowed?: boolean; goProfileAllowed?: boolean }
): Promise<Poll> {
    const poll = await prisma.poll.findUnique({
        where: { id: pollId },
        select: {
            creatorId: true,
            type: true,
            competitionEntries: {
                where: { hasLeft: false },
                select: { userId: true },
            },
        },
    });

    if (!poll) {
        throw NotFoundError('Poll');
    }

    // For competition polls, participant updates their own media's goProfileAllowed
    if (poll.type === 'COMPETITION') {
        const isParticipant = poll.competitionEntries.some(e => e.userId === userId);
        if (!isParticipant) {
            throw new Error('Not authorized to update this poll');
        }

        // Only goProfileAllowed can be updated for competitions (on media level)
        if (updates.commentsAllowed !== undefined) {
            throw new Error('Cannot update commentsAllowed for competition polls');
        }

        if (updates.goProfileAllowed !== undefined) {
            // Update the participant's own media goProfileAllowed, not the poll level
            await prisma.media.updateMany({
                where: {
                    pollId: pollId,
                    userId: userId,
                },
                data: {
                    goProfileAllowed: updates.goProfileAllowed,
                },
            });
        }

        // Return the poll (unchanged at poll level for competitions)
        return prisma.poll.findUnique({
            where: { id: pollId },
        }) as Promise<Poll>;
    }

    // For non-competition polls, only creator can update
    if (poll.creatorId !== userId) {
        throw new Error('Not authorized to update this poll');
    }

    return prisma.poll.update({
        where: { id: pollId },
        data: {
            ...(updates.commentsAllowed !== undefined && { commentsAllowed: updates.commentsAllowed }),
            ...(updates.goProfileAllowed !== undefined && { goProfileAllowed: updates.goProfileAllowed }),
        },
    });
}
