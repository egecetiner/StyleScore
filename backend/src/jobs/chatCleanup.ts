import { prisma } from '../config/database.js';
import { logger } from '../utils/logger.js';

/**
 * Runs cleanup tasks for chat system
 * 1. Hard deletes conversations inactive for > 3 months
 */
export async function runChatCleanup() {
    try {
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

        logger.info('Starting chat cleanup job...');

        // Find and delete inactive conversations
        const { count } = await prisma.conversation.deleteMany({
            where: {
                lastMessageAt: {
                    lt: threeMonthsAgo,
                },
            },
        });

        if (count > 0) {
            logger.info({ count }, 'Deleted inactive conversations');
        } else {
            logger.info('No inactive conversations found to delete');
        }
    } catch (error) {
        logger.error({ err: error }, 'Error running chat cleanup job');
    }
}

/**
 * Starts the chat cleanup job scheduler
 * Runs once immediately, then every 24 hours
 */
export function startChatCleanupJob() {
    // Run immediately on startup
    void runChatCleanup();

    // Schedule every 24 hours (24 * 60 * 60 * 1000)
    setInterval(() => {
        void runChatCleanup();
    }, 86400000);

    logger.info('Chat cleanup job scheduled (daily)');
}
