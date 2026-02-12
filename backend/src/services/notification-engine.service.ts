import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { sendPushNotification } from './push.service.js';
import { getNotificationText } from '../utils/notification-i18n.js';
import { logger } from '../utils/logger.js';
import { getIoInstance } from '../sockets/index.js';
import { getUnreadCount } from './notification.service.js';
import type { NotificationType } from '@prisma/client';

// ─── Types ───────────────────────────────────────────────────────────

export interface NotificationEvent {
    type: NotificationType;
    actorId: string;          // who triggered the event
    targetUserId: string;     // who receives the notification
    pollId?: string;
    commentId?: string;
    data?: Record<string, unknown>;
    createdAt: Date;
}

export interface AggregatedContent {
    [eventType: string]: {
        count: number;
        users: string[];
        metadata: {
            pollIds?: string[];
            [key: string]: unknown;
        };
    };
}

// Tier 1 (instant) types - never queued
const INSTANT_TYPES: Set<NotificationType> = new Set([
    'FIRST_FOLLOWER',
    'FIRST_COMMENT',
    'FIRST_VOTE',
    'COMPETITION_READY',
    'BADGE_EARNED',
    'VIP_COMMENT',
]);

// Milestone thresholds
export const VOTE_MILESTONES = [25, 50, 100, 250, 500];

// ─── Event Classification ────────────────────────────────────────────

export function classifyEvent(type: NotificationType): 'instant' | 'batch' {
    return INSTANT_TYPES.has(type) ? 'instant' : 'batch';
}

// ─── Socket Emission Helper ─────────────────────────────────────────

async function emitUnreadCount(userId: string): Promise<void> {
    try {
        const io = getIoInstance();
        if (!io) return;
        const count = await getUnreadCount(userId);
        io.to(`user:${userId}`).emit('notification:count', { count });
    } catch (err) {
        logger.error({ err, userId }, 'Failed to emit notification:count');
    }
}

// ─── Main Entry Point ────────────────────────────────────────────────

export async function processNotificationEvent(event: NotificationEvent): Promise<void> {
    try {
        // Don't notify yourself
        if (event.actorId === event.targetUserId) return;

        const tier = classifyEvent(event.type);

        if (tier === 'instant') {
            await processInstantNotification(event);
        } else {
            await addToBatch(event);
        }
    } catch (error) {
        logger.error({ err: error, event }, 'Failed to process notification event');
    }
}

// ─── Tier 1: Instant Processing ──────────────────────────────────────

async function processInstantNotification(event: NotificationEvent): Promise<void> {
    const [actor, targetUser] = await Promise.all([
        prisma.user.findUnique({
            where: { id: event.actorId },
            select: { username: true, avatarUrl: true },
        }),
        prisma.user.findUnique({
            where: { id: event.targetUserId },
            select: { language: true },
        }),
    ]);

    const lang = targetUser?.language || 'en';
    const actorName = actor?.username || getNotificationText(lang, 'someone');

    // Build notification title & body based on type
    const { title, body } = buildInstantNotificationText(event.type, lang, actorName, event.data);

    // Always save to DB
    const notification = await prisma.notification.create({
        data: {
            userId: event.targetUserId,
            type: event.type,
            title,
            body,
            data: {
                actorId: event.actorId,
                actorUsername: actorName,
                actorAvatarUrl: actor?.avatarUrl,
                pollId: event.pollId,
                commentId: event.commentId,
                ...event.data,
            } as object,
            isPushed: false,
        },
    });

    // Always send push notification for Tier 1 (instant) events.
    await sendPushNotification({
        userId: event.targetUserId,
        title,
        body,
        data: {
            type: event.type,
            notificationId: notification.id,
            actorId: event.actorId,
            actorUsername: actorName,
            actorAvatarUrl: actor?.avatarUrl || '',
            pollId: event.pollId || '',
            commentId: event.commentId || '',
            ...event.data,
        },
    });

    // Mark as pushed
    await prisma.notification.update({
        where: { id: notification.id },
        data: { isPushed: true },
    });

    logger.debug({ userId: event.targetUserId, type: event.type }, 'Instant notification: push sent');

    // Emit updated unread count via socket
    await emitUnreadCount(event.targetUserId);
}

// ─── Tier 2: Batch Processing (Online/Offline Split) ─────────────────

async function addToBatch(event: NotificationEvent): Promise<void> {
    const userId = event.targetUserId;

    // Resolve actor username for storage in queue
    const actor = await prisma.user.findUnique({
        where: { id: event.actorId },
        select: { username: true },
    });

    const payload = JSON.stringify({
        type: event.type,
        actorId: event.actorId,
        actorUsername: actor?.username || 'someone',
        targetUserId: userId,
        pollId: event.pollId || null,
        commentId: event.commentId || null,
        data: event.data || {},
        createdAt: event.createdAt.toISOString(),
    });

    const isOnline = await redis.get(RedisKeys.userOnline(userId));

    if (isOnline) {
        // ── ONLINE PATH ──
        // Add to online batch queue (Redis only, NO DB write)
        await redis.rpush(RedisKeys.onlineBatchQueue(userId), payload);
        await redis.expire(RedisKeys.onlineBatchQueue(userId), 86400); // 24h TTL



        logger.debug({ userId, type: event.type }, 'Batch event: user online → Redis only');

        // Emit updated unread count via socket
        await emitUnreadCount(userId);
    } else {
        // ── OFFLINE PATH ──
        // Add to offline batch queue
        await redis.rpush(RedisKeys.offlineBatchQueue(userId), payload);

        // Schedule cron job if not already scheduled
        const isScheduled = await redis.get(RedisKeys.cronScheduled(userId));
        if (!isScheduled) {
            const { notificationBatchQueue } = await import('../jobs/queue.js');

            await notificationBatchQueue.add(
                'user-batch-process',
                { jobType: 'user-batch', userId },
                {
                    delay: 15 * 60 * 1000, // 15 minutes
                    jobId: `batch-${userId}-${Date.now()}`,
                    removeOnComplete: true,
                    removeOnFail: true,
                }
            );

            await redis.set(RedisKeys.cronScheduled(userId), Date.now().toString(), 'EX', 900); // 15 min TTL
            logger.debug({ userId }, 'Scheduled batch job (15 min delay)');
        }

        logger.debug({ userId, type: event.type }, 'Batch event: user offline → queued');
    }
}

// ─── Aggregation Function ────────────────────────────────────────────

export function aggregateEvents(rawEvents: Array<{
    type: string;
    actorUsername: string;
    pollId?: string | null;
    data?: Record<string, unknown>;
}>): AggregatedContent {
    const grouped: AggregatedContent = {};

    for (const event of rawEvents) {
        const eventType = event.type;

        if (!grouped[eventType]) {
            grouped[eventType] = { count: 0, users: [], metadata: {} };
        }

        grouped[eventType].count += 1;

        // Add unique usernames (max 5)
        if (!grouped[eventType].users.includes(event.actorUsername)) {
            if (grouped[eventType].users.length < 5) {
                grouped[eventType].users.push(event.actorUsername);
            }
        }

        // Track poll IDs for comment/vote types
        if (event.pollId) {
            if (!grouped[eventType].metadata.pollIds) {
                grouped[eventType].metadata.pollIds = [];
            }
            const pollIds = grouped[eventType].metadata.pollIds!;
            if (!pollIds.includes(event.pollId) && pollIds.length < 3) {
                pollIds.push(event.pollId);
            }
        }

        // Keep milestone count if present
        if (event.data?.milestoneCount) {
            grouped[eventType].metadata.milestoneCount = event.data.milestoneCount;
        }
    }

    return grouped;
}

// ─── Flush Queue to DB ──────────────────────────────────────────────

export async function flushQueueToDB(
    userId: string,
    queueKey: string,
    isPushed: boolean,
    throttled: boolean
): Promise<{ content: AggregatedContent; title: string; body: string } | null> {
    // Atomically read and delete
    const rawEvents = await redis.lrange(queueKey, 0, -1);
    if (rawEvents.length === 0) return null;

    await redis.del(queueKey);

    const events = rawEvents.map((e) => JSON.parse(e));
    const aggregated = aggregateEvents(events);

    // Get user language
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { language: true },
    });
    const lang = user?.language || 'en';

    // Build title and body from aggregated content
    const { title, body } = buildAggregatedText(aggregated, lang);

    // Save single aggregated notification to DB
    await prisma.notification.create({
        data: {
            userId,
            type: getAggregatedType(aggregated),
            title,
            body,
            content: aggregated as object,
            isRead: false,
            isPushed,
            throttled,
        },
    });

    logger.debug({ userId, eventCount: rawEvents.length, isPushed, throttled }, 'Flushed batch queue to DB');

    return { content: aggregated, title, body };
}

// ─── Text Builders ───────────────────────────────────────────────────

function getAggregatedType(content: AggregatedContent): NotificationType {
    const types = Object.keys(content);
    if (types.length === 1) return types[0] as NotificationType;
    // Mixed types → use the most common batch type as primary
    return 'NEW_COMMENT' as NotificationType;
}

export function buildAggregatedText(
    content: AggregatedContent,
    lang: string
): { title: string; body: string } {
    const types = Object.keys(content);

    if (types.length === 0) return { title: 'StyleScore', body: '' };

    // Multiple types → mixed batch with proper conjunction
    if (types.length > 1) {
        const parts: string[] = [];
        for (const type of types) {
            const group = content[type];
            parts.push(buildGroupLine(type, group, lang));
        }
        const joiner = getNotificationText(lang, 'mixedBatchJoiner');
        const body =
            parts.length === 2
                ? parts.join(` ${joiner} `)
                : parts.slice(0, -1).join(', ') + ` ${joiner} ` + parts[parts.length - 1];
        return {
            title: getNotificationText(lang, 'mixedBatchTitle'),
            body,
        };
    }

    // Single type
    const type = types[0];
    const group = content[type];
    return {
        title: 'StyleScore',
        body: buildGroupLine(type, group, lang),
    };
}

function buildGroupLine(
    type: string,
    group: { count: number; users: string[]; metadata: Record<string, unknown> },
    lang: string
): string {
    const firstUser = group.users[0] || getNotificationText(lang, 'someone');
    const uniqueUsers = group.users.length;

    switch (type) {
        case 'NEW_FOLLOWER':
            if (uniqueUsers <= 1) {
                return getNotificationText(lang, 'newFollowerBody', { actor: firstUser });
            }
            // Multiple distinct followers → count-only
            return getNotificationText(lang, 'batchFollowersSimple', { count: group.count });

        case 'NEW_COMMENT':
            if (uniqueUsers <= 1) {
                return getNotificationText(lang, 'newCommentBody', { actor: firstUser });
            }
            // Multiple distinct commenters → count-only
            return getNotificationText(lang, 'batchCommentsSimple', { count: group.count });

        case 'VOTE_MILESTONE':
            return getNotificationText(lang, 'voteMilestone', {
                count: (group.metadata.milestoneCount as number) || 0,
            });

        default:
            return getNotificationText(lang, 'batchToastSummary', { count: group.count });
    }
}

function buildInstantNotificationText(
    type: NotificationType,
    lang: string,
    actorName: string,
    data?: Record<string, unknown>
): { title: string; body: string } {
    switch (type) {
        case 'FIRST_FOLLOWER':
            return {
                title: getNotificationText(lang, 'firstFollowerTitle'),
                body: getNotificationText(lang, 'firstFollowerBody', { actor: actorName }),
            };
        case 'FIRST_COMMENT':
            return {
                title: getNotificationText(lang, 'firstCommentTitle'),
                body: getNotificationText(lang, 'firstCommentBody', { actor: actorName }),
            };
        case 'FIRST_VOTE':
            return {
                title: getNotificationText(lang, 'firstVoteTitle'),
                body: getNotificationText(lang, 'firstVoteBody', { actor: actorName }),
            };
        case 'COMPETITION_READY':
            return {
                title: getNotificationText(lang, 'competitionReadyTitle'),
                body: getNotificationText(lang, 'competitionReadyBody'),
            };
        case 'BADGE_EARNED':
            return {
                title: getNotificationText(lang, 'badgeEarnedTitle'),
                body: getNotificationText(lang, 'badgeEarnedBody'),
            };
        case 'VIP_COMMENT':
            return {
                title: getNotificationText(lang, 'vipCommentTitle'),
                body: getNotificationText(lang, 'vipCommentBody', { actor: actorName }),
            };
        default:
            return { title: 'Notification', body: '' };
    }
}
