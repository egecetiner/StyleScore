import { redis, RedisKeys } from '../config/redis.js';
import { prisma } from '../config/database.js';
import { sendPushNotification } from '../services/push.service.js';
import { emitToUser } from '../sockets/index.js';
import { flushQueueToDB } from '../services/notification-engine.service.js';
import { getNotificationText } from '../utils/notification-i18n.js';
import { logger } from '../utils/logger.js';
import type { Server } from 'socket.io';

const MAX_DAILY_PUSHES = 6;

let ioRef: Server | null = null;

export function setBatchJobIOInstance(io: Server): void {
    ioRef = io;
}

// ─── Scenario 4: Cron Job (15 min timer expired) ─────────────────────

export async function processUserBatchQueue(userId: string): Promise<void> {
    try {
        // If user came back online in the meantime, skip
        // Scenario 3 (socket connect) already handled the flush
        const isOnline = await redis.get(RedisKeys.userOnline(userId));
        if (isOnline) {
            logger.debug({ userId }, 'Batch cron: user is online, skipping (Scenario 3 handles)');
            await redis.del(RedisKeys.cronScheduled(userId));
            return;
        }

        const queueKey = RedisKeys.offlineBatchQueue(userId);
        const rawEvents = await redis.lrange(queueKey, 0, -1);

        if (rawEvents.length === 0) {
            await redis.del(queueKey);
            await redis.del(RedisKeys.cronScheduled(userId));
            return;
        }

        // Check daily push limit
        const pushCountKey = RedisKeys.dailyPush(userId);
        const currentCount = parseInt(await redis.get(pushCountKey) || '0', 10);

        if (currentCount < MAX_DAILY_PUSHES) {
            // Under limit → push + save to DB
            const result = await flushQueueToDB(userId, queueKey, true, false);

            if (result) {
                await sendPushNotification({
                    userId,
                    title: result.title,
                    body: result.body,
                    data: {
                        type: 'batch_notification',
                        count: rawEvents.length,
                    },
                    collapseId: `batch:${userId}`,
                });

                // Increment daily push counter
                await redis.incr(pushCountKey);
                const ttl = await redis.ttl(pushCountKey);
                if (ttl < 0) {
                    await redis.expire(pushCountKey, 86400); // 24h
                }
            }

            logger.debug({ userId, count: rawEvents.length }, 'Batch cron: push sent (under limit)');
        } else {
            // Over limit → save to DB with throttled=true, NO push
            await flushQueueToDB(userId, queueKey, false, true);
            logger.debug({ userId, count: rawEvents.length }, 'Batch cron: throttled (daily limit exceeded)');
        }

        // Clean up cron flag
        await redis.del(RedisKeys.cronScheduled(userId));

        // Set badge
        await redis.set(RedisKeys.hasUnreadBadge(userId), '1');
        if (ioRef) {
            await emitToUser(ioRef, userId, 'notifications:badge', { hasUnread: true });
        }
    } catch (error) {
        logger.error({ err: error, userId }, 'Failed to process user batch queue');
        await redis.del(RedisKeys.cronScheduled(userId)).catch(() => { });
    }
}

// ─── Evening Digest (21:00 daily) ────────────────────────────────────

export async function runEveningDigest(): Promise<void> {
    logger.info('Evening digest job started');

    try {
        // Run Re-engagement Check
        await runReEngagementJob().catch(err =>
            logger.error({ err }, 'Re-engagement check failed within evening digest')
        );

        // Process any users that still have throttled notifications in DB
        // (throttled=true means they were saved but never pushed)
        const throttledNotifs = await prisma.notification.findMany({
            where: { throttled: true, isPushed: false },
            select: { userId: true },
            distinct: ['userId'],
        });

        for (const { userId } of throttledNotifs) {
            await processEveningDigestForUser(userId);
        }

        logger.info({ throttledUserCount: throttledNotifs.length }, 'Evening digest job completed');
    } catch (error) {
        logger.error({ err: error }, 'Evening digest job failed');
    }
}

// ─── Re-engagement (4 days inactive) ─────────────────────────────────

async function runReEngagementJob(): Promise<void> {
    logger.info('Re-engagement job started');

    try {
        const fourDaysAgo = new Date();
        fourDaysAgo.setDate(fourDaysAgo.getDate() - 4);

        const users = await prisma.user.findMany({
            where: {
                lastActiveAt: { lt: fourDaysAgo },
            },
            select: { id: true, language: true },
        });

        if (users.length === 0) {
            logger.debug('No users found for re-engagement today (inactive > 4 days)');
            return;
        }

        logger.info({ count: users.length }, 'Found users for re-engagement');

        for (const user of users) {
            const lang = user.language || 'en';
            try {
                await sendPushNotification({
                    userId: user.id,
                    title: getNotificationText(lang, 'weMissedYouTitle'),
                    body: getNotificationText(lang, 'weMissedYouBody'),
                    data: { type: 're_engagement' },
                });
            } catch (err) {
                logger.error({ err, userId: user.id }, 'Failed to send re-engagement push');
            }
        }
    } catch (error) {
        logger.error({ err: error }, 'Re-engagement job failed');
    }
}

async function processEveningDigestForUser(userId: string): Promise<void> {
    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { language: true },
        });
        const lang = user?.language || 'en';

        // Count throttled notifications
        const throttledCount = await prisma.notification.count({
            where: { userId, throttled: true, isPushed: false },
        });

        if (throttledCount === 0) return;

        // Send digest push
        await sendPushNotification({
            userId,
            title: getNotificationText(lang, 'eveningDigestTitle'),
            body: getNotificationText(lang, 'eveningDigestBody', { count: throttledCount }),
            data: { type: 'evening_digest', count: throttledCount },
        });

        // Mark throttled notifications as pushed
        await prisma.notification.updateMany({
            where: { userId, throttled: true, isPushed: false },
            data: { isPushed: true },
        });

        logger.info({ userId, count: throttledCount }, 'Evening digest sent');
    } catch (error) {
        logger.error({ err: error, userId }, 'Failed to process evening digest');
    }
}
