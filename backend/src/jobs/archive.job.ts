import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { logger } from '../utils/logger.js';

const SIX_MONTHS_MS = 6 * 30 * 24 * 60 * 60 * 1000; // Approximately 6 months

/**
 * Archive polls that have had no votes for 6 months
 * - Changes poll status to ARCHIVED
 * - Removes from feed caches
 * - Keeps polls visible on user profiles
 */
export async function archiveInactivePolls(): Promise<void> {
    const sixMonthsAgo = new Date(Date.now() - SIX_MONTHS_MS);

    logger.info('Starting archive job for inactive polls');

    // Find polls with no votes for 6 months
    // Either lastVoteAt is older than 6 months, or poll never received a vote
    // and was created more than 6 months ago
    const inactivePolls = await prisma.poll.findMany({
        where: {
            status: 'ACTIVE',
            OR: [
                // Polls that received votes but last vote was 6+ months ago
                {
                    lastVoteAt: {
                        lt: sixMonthsAgo,
                    },
                },
                // Polls that never received a vote and were created 6+ months ago
                {
                    lastVoteAt: null,
                    createdAt: {
                        lt: sixMonthsAgo,
                    },
                },
            ],
        },
        select: {
            id: true,
            creatorId: true,
        },
    });

    if (inactivePolls.length === 0) {
        logger.info('No inactive polls found to archive');
        return;
    }

    logger.info(`Found ${inactivePolls.length} inactive polls to archive`);

    // Archive polls in batches to avoid overwhelming the database
    const BATCH_SIZE = 100;
    for (let i = 0; i < inactivePolls.length; i += BATCH_SIZE) {
        const batch = inactivePolls.slice(i, i + BATCH_SIZE);
        const pollIds = batch.map((p) => p.id);

        // Update poll status to ARCHIVED
        await prisma.poll.updateMany({
            where: {
                id: { in: pollIds },
            },
            data: {
                status: 'ARCHIVED',
                archivedAt: new Date(),
            },
        });

        logger.info(`Archived batch ${Math.floor(i / BATCH_SIZE) + 1}: ${batch.length} polls`);
    }

    // Clear relevant caches
    // Note: The global feed cache will naturally refresh
    // User-specific caches may contain archived polls but will be filtered by status
    try {
        await redis.del(RedisKeys.discoverFeed);
    } catch (error) {
        logger.warn({ error }, 'Failed to clear feed cache after archive job');
    }

    logger.info(`Archive job completed: ${inactivePolls.length} polls archived`);
}

/**
 * Get count of archived polls (for monitoring)
 */
export async function getArchivedPollsCount(): Promise<number> {
    return prisma.poll.count({
        where: { status: 'ARCHIVED' },
    });
}

/**
 * Restore an archived poll (admin function)
 */
export async function restoreArchivedPoll(pollId: string): Promise<void> {
    await prisma.poll.update({
        where: { id: pollId },
        data: {
            status: 'ACTIVE',
            archivedAt: null,
        },
    });

    logger.info(`Restored archived poll: ${pollId}`);
}
