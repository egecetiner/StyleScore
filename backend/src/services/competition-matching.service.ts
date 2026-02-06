import { prisma } from '../config/database.js';
import { redis } from '../config/redis.js';
import type { Gender } from '@prisma/client';
import { BadRequestError } from '../middleware/errorHandler.js';
import { trackEvent } from '../utils/analytics.js';

// Redis keys for matchmaking queues
const QUEUE_MEN = 'competition:queue:men';
const QUEUE_WOMEN = 'competition:queue:women';
const QUEUE_NONBINARY = 'competition:queue:nonbinary';
const QUEUE_OTHER = 'competition:queue:other';

/**
 * Join a competition poll
 * - Finds existing ACCUMULATING competition with compatible gender
 * - Joins if found, creates new if not
 * - When 4 participants join, activates the competition
 */
export async function joinCompetition(
    userId: string,
    mediaUrl: string,
    caption?: string,
    thumbnailUrl?: string
): Promise<{ pollId: string; status: 'joined' | 'waiting' }> {
    // Get user's gender
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { gender: true },
    });

    if (!user) {
        throw BadRequestError('User not found');
    }

    // Check if user already has an accumulating poll
    const hasAccumulating = await userHasAccumulatingPoll(userId);
    if (hasAccumulating) {
        throw BadRequestError('You already have a pending competition');
    }

    // Determine eligible queues based on gender
    const eligibleQueues = getEligibleQueues(user.gender);

    // Try to find a compatible accumulating poll
    for (const queue of eligibleQueues) {
        const pollId = await redis.lpop(queue);

        if (pollId) {
            // Found a compatible poll
            const poll = await prisma.poll.findUnique({
                where: { id: pollId },
                include: {
                    competitionEntries: {
                        include: {
                            user: {
                                select: { gender: true },
                            },
                        },
                    },
                },
            });

            if (!poll || poll.status !== 'ACCUMULATING') {
                continue;
            }

            // Validate gender compatibility
            const canJoin = validateGenderCompatibility(
                user.gender,
                poll.competitionEntries.filter(e => e.user !== null).map(e => e.user!.gender)
            );

            if (!canJoin) {
                // Put back in queue and try next
                await redis.rpush(queue, pollId);
                continue;
            }

            // Check if poll has space
            if (poll.competitionEntries.length < 4) {
                // Add user to this poll
                await addUserToPoll(userId, pollId, mediaUrl, thumbnailUrl);

                // Check if poll is now full
                if (poll.competitionEntries.length + 1 === 4) {
                    await activatePoll(pollId);
                    trackEvent(userId, 'competition_activated', { pollId });
                } else {
                    // Put back in queue
                    await redis.rpush(queue, pollId);
                }

                return { pollId, status: 'joined' };
            }
        }
    }

    // No compatible poll found, create new one
    const newPollId = await createAccumulatingPoll(userId, mediaUrl, caption, thumbnailUrl);

    // Add to all compatible queues
    for (const queue of eligibleQueues) {
        await redis.rpush(queue, newPollId);
    }

    trackEvent(userId, 'competition_created', { pollId: newPollId });

    return { pollId: newPollId, status: 'waiting' };
}

/**
 * Check if user has an active accumulating competition poll
 */
async function userHasAccumulatingPoll(userId: string): Promise<boolean> {
    const accumulatingEntry = await prisma.competitionEntry.findFirst({
        where: {
            userId,
            poll: {
                status: 'ACCUMULATING',
            },
        },
    });

    return !!accumulatingEntry;
}

/**
 * Get eligible queues based on gender
 * Men can compete with: men, nonbinary, other
 * Women can compete with: women, nonbinary, other
 * Nonbinary/Other can compete with: anyone
 */
function getEligibleQueues(gender: Gender): string[] {
    switch (gender) {
        case 'MEN':
            return [QUEUE_MEN, QUEUE_NONBINARY, QUEUE_OTHER];
        case 'WOMEN':
            return [QUEUE_WOMEN, QUEUE_NONBINARY, QUEUE_OTHER];
        case 'NONBINARY':
        case 'OTHER':
            return [QUEUE_MEN, QUEUE_WOMEN, QUEUE_NONBINARY, QUEUE_OTHER];
        default:
            return [QUEUE_OTHER];
    }
}

/**
 * Validate if a user can join a competition based on existing participants
 * Rule: Men and Women cannot be in the same competition
 */
function validateGenderCompatibility(
    newUserGender: Gender,
    existingGenders: Gender[]
): boolean {
    const hasMen = existingGenders.includes('MEN');
    const hasWomen = existingGenders.includes('WOMEN');

    // If competition has both men and women, invalid state (shouldn't happen)
    if (hasMen && hasWomen) {
        return false;
    }

    // Men cannot join if women are present
    if (newUserGender === 'MEN' && hasWomen) {
        return false;
    }

    // Women cannot join if men are present
    if (newUserGender === 'WOMEN' && hasMen) {
        return false;
    }

    // Nonbinary and Other can always join
    return true;
}

/**
 * Add user to an existing competition poll
 */
async function addUserToPoll(
    userId: string,
    pollId: string,
    mediaUrl: string,
    thumbnailUrl?: string
): Promise<void> {
    await prisma.competitionEntry.create({
        data: {
            userId,
            pollId,
            mediaUrl,
            thumbnailUrl,
        },
    });
}

/**
 * Create a new accumulating competition poll
 */
async function createAccumulatingPoll(
    userId: string,
    mediaUrl: string,
    caption?: string,
    thumbnailUrl?: string
): Promise<string> {
    const poll = await prisma.$transaction(async (tx) => {
        // Create poll
        const newPoll = await tx.poll.create({
            data: {
                creatorId: userId,
                type: 'COMPETITION',
                status: 'ACCUMULATING',
                title: caption,
                commentsAllowed: true,
                goProfileAllowed: true,
            },
        });

        // Create first competition entry
        await tx.competitionEntry.create({
            data: {
                userId,
                pollId: newPoll.id,
                mediaUrl,
                thumbnailUrl,
            },
        });

        return newPoll;
    });

    return poll.id;
}

/**
 * Activate a competition poll when 4 participants have joined
 */
async function activatePoll(pollId: string): Promise<void> {
    await prisma.$transaction(async (tx) => {
        // Update poll status
        await tx.poll.update({
            where: { id: pollId },
            data: {
                status: 'ACTIVE',
            },
        });

        // Increment poll count for creator
        const poll = await tx.poll.findUnique({
            where: { id: pollId },
            select: { creatorId: true },
        });

        if (poll) {
            await tx.user.update({
                where: { id: poll.creatorId },
                data: { pollsCount: { increment: 1 } },
            });
        }

        // Create notifications for all participants
        const entries = await tx.competitionEntry.findMany({
            where: { pollId },
            select: { userId: true },
        });

        const notifications = entries
            .filter((entry): entry is { userId: string } => entry.userId !== null)
            .map(entry => ({
                userId: entry.userId,
                type: 'COMPETITION_READY' as const,
                title: 'Competition Ready!',
                body: 'Your competition poll is now live with 4 participants!',
                data: { pollId },
            }));

        await tx.notification.createMany({
            data: notifications,
        });
    });

    // Remove from all queues
    await redis.lrem(QUEUE_MEN, 0, pollId);
    await redis.lrem(QUEUE_WOMEN, 0, pollId);
    await redis.lrem(QUEUE_NONBINARY, 0, pollId);
    await redis.lrem(QUEUE_OTHER, 0, pollId);

    // Invalidate feed cache
    await redis.del('feed:global:v1');
}

/**
 * Withdraw from a competition (marks as hasLeft)
 */
export async function withdrawFromCompetition(
    userId: string,
    pollId: string
): Promise<void> {
    const entry = await prisma.competitionEntry.findUnique({
        where: {
            pollId_userId: {
                pollId,
                userId,
            },
        },
        include: {
            poll: true,
        },
    });

    if (!entry) {
        throw BadRequestError('Competition entry not found');
    }

    if (entry.poll.status !== 'ACCUMULATING') {
        throw BadRequestError('Cannot withdraw from active competition');
    }

    // Mark as left
    await prisma.competitionEntry.update({
        where: {
            pollId_userId: {
                pollId,
                userId,
            },
        },
        data: {
            hasLeft: true,
        },
    });

    trackEvent(userId, 'competition_withdrawn', { pollId });
}
