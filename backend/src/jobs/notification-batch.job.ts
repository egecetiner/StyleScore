import { redis, RedisKeys } from '../config/redis.js';
import { prisma } from '../config/database.js';
import { sendPushNotification } from '../services/push.service.js';
import { isUserOnline, emitToUser } from '../sockets/index.js';
import { buildBatchNotificationText } from '../services/notification-engine.service.js';
import { getNotificationText } from '../utils/notification-i18n.js';
import { logger } from '../utils/logger.js';
import type { Server } from 'socket.io';
import type { NotificationType } from '@prisma/client';

// ─── Types ───────────────────────────────────────────────────────────

interface QueuedEvent {
    type: NotificationType;
    actorId: string;
    targetUserId: string;
    pollId: string | null;
    commentId: string | null;
    data: Record<string, unknown>;
    createdAt: string; // ISO string
}

const MAX_DAILY_PUSHES = 6;

let ioRef: Server | null = null;

export function setBatchJobIOInstance(io: Server): void {
    ioRef = io;
}

// ─── 15 Minute Batch Job ─────────────────────────────────────────────

export async function run15MinBatchJob(): Promise<void> {
    logger.info('Notification batch job started');

    try {
        // SCAN for all batch queue keys
        const keys = await scanKeys('notif:batch:*');

        if (keys.length === 0) {
            logger.debug('No batch queues to process');
            return;
        }

        for (const key of keys) {
            const userId = key.replace('notif:batch:', '');
            await processUserBatchQueue(userId);
        }

        logger.info({ userCount: keys.length }, 'Notification batch job completed');
    } catch (error) {
        logger.error({ err: error }, 'Notification batch job failed');
    }
}

async function processUserBatchQueue(userId: string): Promise<void> {
    const queueKey = RedisKeys.notifBatchQueue(userId);

    try {
        // Get all events from queue
        const rawEvents = await redis.lrange(queueKey, 0, -1);
        if (rawEvents.length === 0) {
            await redis.del(queueKey);
            return;
        }

        const events: QueuedEvent[] = rawEvents.map((r) => JSON.parse(r));

        // Get user's lastActiveAt for seen-filter
        const [lastActiveStr, user] = await Promise.all([
            redis.get(RedisKeys.userLastActive(userId)),
            prisma.user.findUnique({
                where: { id: userId },
                select: { lastActiveAt: true, language: true },
            }),
        ]);

        const lastActiveAt = lastActiveStr
            ? new Date(parseInt(lastActiveStr, 10))
            : user?.lastActiveAt || new Date(0);
        const lang = user?.language || 'en';

        // ── STEP 1: Seen Filter ──
        // Events created BEFORE user's last active time → user "saw" them already
        const unseenEvents: QueuedEvent[] = [];
        const seenEvents: QueuedEvent[] = [];

        for (const event of events) {
            const eventTime = new Date(event.createdAt);
            if (eventTime < lastActiveAt) {
                seenEvents.push(event);
            } else {
                unseenEvents.push(event);
            }
        }

        // Save seen events silently to DB (history, no push)
        if (seenEvents.length > 0) {
            await saveEventsToDB(seenEvents, lang, false);
        }

        // If all events were already seen, clean up and return
        if (unseenEvents.length === 0) {
            await redis.del(queueKey);
            // Update badge count
            if (ioRef) {
                const unreadCount = await prisma.notification.count({
                    where: { userId, isRead: false, type: { not: 'NEW_MESSAGE' } },
                });
                await emitToUser(ioRef, userId, 'notifications:count', { count: unreadCount });
            }
            return;
        }

        // ── STEP 2: Online/Offline Check ──
        const online = await isUserOnline(userId);

        if (online && ioRef) {
            // ONLINE: Send summary toast via socket, save to DB, clear queue
            const { title, body } = buildBatchText(unseenEvents, lang);
            await saveEventsToDB(unseenEvents, lang, false);

            await emitToUser(ioRef, userId, 'notifications:new', {
                id: 'batch',
                type: 'BATCH_SUMMARY',
                title,
                body,
                data: { count: unseenEvents.length },
                createdAt: new Date(),
            });

            // Update badge count
            const unreadCount = await prisma.notification.count({
                where: { userId, isRead: false, type: { not: 'NEW_MESSAGE' } },
            });
            await emitToUser(ioRef, userId, 'notifications:count', { count: unreadCount });

            await redis.del(queueKey);
            logger.debug({ userId, count: unseenEvents.length }, 'Batch: in-app toast sent (online)');
        } else {
            // OFFLINE: Check daily push limit
            const pushCountKey = RedisKeys.dailyPushCount(userId);
            const currentCount = parseInt(await redis.get(pushCountKey) || '0', 10);

            if (currentCount < MAX_DAILY_PUSHES) {
                // Under limit → send push
                const { title, body } = buildBatchText(unseenEvents, lang);

                await sendPushNotification({
                    userId,
                    title,
                    body,
                    data: {
                        type: 'batch_notification',
                        count: unseenEvents.length,
                    },
                    collapseId: `notif:batch:${userId}`,
                });

                // Save to DB with isPushed = true
                await saveEventsToDB(unseenEvents, lang, true);

                // Increment daily push counter
                await redis.incr(pushCountKey);
                // Set TTL to expire at midnight (rough: 24h from now)
                const ttl = await redis.ttl(pushCountKey);
                if (ttl < 0) {
                    // Calculate seconds until midnight
                    const now = new Date();
                    const midnight = new Date(now);
                    midnight.setHours(24, 0, 0, 0);
                    const secondsUntilMidnight = Math.floor((midnight.getTime() - now.getTime()) / 1000);
                    await redis.expire(pushCountKey, secondsUntilMidnight);
                }

                await redis.del(queueKey);
                logger.debug({ userId, count: unseenEvents.length }, 'Batch: push sent (offline, under limit)');
            } else {
                // Over limit → save to DB, move to throttled queue
                await saveEventsToDB(unseenEvents, lang, false);

                const throttledKey = RedisKeys.notifThrottledQueue(userId);
                const pipeline = redis.pipeline();
                for (const event of unseenEvents) {
                    pipeline.rpush(throttledKey, JSON.stringify(event));
                }
                pipeline.expire(throttledKey, 24 * 60 * 60); // 24h TTL
                await pipeline.exec();

                await redis.del(queueKey);
                logger.debug({ userId, count: unseenEvents.length }, 'Batch: throttled (daily limit exceeded)');
            }
        }
    } catch (error) {
        logger.error({ err: error, userId }, 'Failed to process user batch queue');
    }
}

// ─── Evening Digest (21:00 daily) ────────────────────────────────────

export async function runEveningDigest(): Promise<void> {
    logger.info('Evening digest job started');

    try {
        const keys = await scanKeys('notif:throttled:*');

        if (keys.length === 0) {
            logger.debug('No throttled queues for evening digest');
            return;
        }

        for (const key of keys) {
            const userId = key.replace('notif:throttled:', '');
            await processEveningDigestForUser(userId);
        }

        logger.info({ userCount: keys.length }, 'Evening digest job completed');
    } catch (error) {
        logger.error({ err: error }, 'Evening digest job failed');
    }
}

async function processEveningDigestForUser(userId: string): Promise<void> {
    const throttledKey = RedisKeys.notifThrottledQueue(userId);

    try {
        const rawEvents = await redis.lrange(throttledKey, 0, -1);
        if (rawEvents.length === 0) {
            await redis.del(throttledKey);
            return;
        }

        // Get user language
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { language: true },
        });
        const lang = user?.language || 'en';

        // Send single digest push
        await sendPushNotification({
            userId,
            title: getNotificationText(lang, 'eveningDigestTitle'),
            body: getNotificationText(lang, 'eveningDigestBody', { count: rawEvents.length }),
            data: {
                type: 'evening_digest',
                count: rawEvents.length,
            },
        });

        // Clear the throttled queue
        await redis.del(throttledKey);

        logger.info({ userId, count: rawEvents.length }, 'Evening digest sent');
    } catch (error) {
        logger.error({ err: error, userId }, 'Failed to process evening digest');
    }
}

// ─── Helpers ─────────────────────────────────────────────────────────

async function scanKeys(pattern: string): Promise<string[]> {
    const keys: string[] = [];
    let cursor = '0';

    do {
        const [nextCursor, foundKeys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
        cursor = nextCursor;
        keys.push(...foundKeys);
    } while (cursor !== '0');

    return keys;
}

async function saveEventsToDB(
    events: QueuedEvent[],
    lang: string,
    isPushed: boolean
): Promise<void> {
    const batchId = `batch_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    // Resolve actor names
    const actorIds = [...new Set(events.map((e) => e.actorId))];
    const actors = await prisma.user.findMany({
        where: { id: { in: actorIds } },
        select: { id: true, username: true },
    });
    const actorMap = new Map(actors.map((a) => [a.id, a.username]));

    const notifications = events.map((event) => ({
        userId: event.targetUserId,
        type: event.type,
        title: buildSingleEventTitle(event, lang),
        body: buildSingleEventBody(event, lang, actorMap.get(event.actorId) || getNotificationText(lang, 'someone')),
        data: {
            actorId: event.actorId,
            actorUsername: actorMap.get(event.actorId),
            pollId: event.pollId,
            commentId: event.commentId,
            ...event.data,
        } as object,
        isRead: false,
        isPushed,
        batchId,
    }));

    await prisma.notification.createMany({ data: notifications });
}

function buildSingleEventTitle(event: QueuedEvent, lang: string): string {
    switch (event.type) {
        case 'FOLLOWER_MILESTONE':
            return 'StyleScore';
        case 'COMMENT_MILESTONE':
            return 'StyleScore';
        case 'VOTE_MILESTONE':
            return 'StyleScore';
        case 'COMMENT_LIKE_MILESTONE':
            return 'StyleScore';
        default:
            return 'StyleScore';
    }
}

function buildSingleEventBody(event: QueuedEvent, lang: string, actorName: string): string {
    switch (event.type) {
        case 'NEW_FOLLOWER':
            return getNotificationText(lang, 'newFollowerBody', { actor: actorName });
        case 'NEW_COMMENT':
            return getNotificationText(lang, 'newCommentBody', { actor: actorName });
        case 'FOLLOWER_MILESTONE':
            return getNotificationText(lang, 'followerMilestone', { count: (event.data?.milestoneCount as number) || 0 });
        case 'COMMENT_MILESTONE':
            return getNotificationText(lang, 'commentMilestone', { count: (event.data?.milestoneCount as number) || 0 });
        case 'VOTE_MILESTONE':
            return getNotificationText(lang, 'voteMilestone', { count: (event.data?.milestoneCount as number) || 0 });
        case 'COMMENT_LIKE_MILESTONE':
            return getNotificationText(lang, 'commentLikeMilestone', { count: (event.data?.milestoneCount as number) || 0 });
        default:
            return '';
    }
}

function buildBatchText(
    events: QueuedEvent[],
    lang: string
): { title: string; body: string } {
    // If only 1 event, use single event text
    if (events.length === 1) {
        return {
            title: buildSingleEventTitle(events[0], lang),
            body: buildSingleEventBody(events[0], lang, ''),
        };
    }

    // Check if mixed types
    const types = new Set(events.map((e) => e.type));

    if (types.size > 1) {
        return {
            title: getNotificationText(lang, 'mixedBatchTitle'),
            body: getNotificationText(lang, 'mixedBatchBody'),
        };
    }

    // Single type, aggregate
    const type = events[0].type;
    const actorIds = [...new Set(events.map((e) => e.actorId))];

    // We don't have actor names here, so use count-based
    switch (type) {
        case 'NEW_FOLLOWER':
            return {
                title: 'StyleScore',
                body: getNotificationText(lang, 'batchFollowers', { actor: '', count: actorIds.length }),
            };
        case 'NEW_COMMENT':
            return {
                title: 'StyleScore',
                body: getNotificationText(lang, 'batchComments', { actor: '', count: actorIds.length }),
            };
        default:
            return {
                title: getNotificationText(lang, 'mixedBatchTitle'),
                body: getNotificationText(lang, 'mixedBatchBody'),
            };
    }
}
