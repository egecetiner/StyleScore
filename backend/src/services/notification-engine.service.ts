import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { sendPushNotification } from './push.service.js';
import { emitToUser } from '../sockets/index.js';
import { getNotificationText } from '../utils/notification-i18n.js';
import { logger } from '../utils/logger.js';
import type { Server } from 'socket.io';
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
export const FOLLOWER_MILESTONES = [25, 50, 100, 250, 500, 1000];
export const COMMENT_MILESTONES = [25, 50, 100, 250, 500, 1000];
export const VOTE_MILESTONES = [10, 50, 100, 250, 500];
export const COMMENT_LIKE_MILESTONES = [25, 50, 100, 250, 500, 1000];

// Daily push limit
const MAX_DAILY_PUSHES = 6;

// Batch queue TTL (safety cleanup)
const BATCH_QUEUE_TTL = 20 * 60; // 20 minutes

// Store io reference (set during server startup)
let ioInstance: Server | null = null;

export function setIOInstance(io: Server): void {
    ioInstance = io;
}

// ─── Event Classification ────────────────────────────────────────────

export function classifyEvent(type: NotificationType): 'instant' | 'batch' {
    return INSTANT_TYPES.has(type) ? 'instant' : 'batch';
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
    // The frontend's OneSignal foreground handler will show it as an in-app toast
    // if the user is in the app, or as a native push if the app is backgrounded.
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
        },
    });

    // Mark as pushed
    await prisma.notification.update({
        where: { id: notification.id },
        data: { isPushed: true },
    });

    logger.debug({ userId: event.targetUserId, type: event.type }, 'Instant notification: push sent');

    // Emit updated badge count via socket (if user is online)
    if (ioInstance) {
        const unreadCount = await prisma.notification.count({
            where: { userId: event.targetUserId, isRead: false, type: { not: 'NEW_MESSAGE' } },
        });
        await emitToUser(ioInstance, event.targetUserId, 'notifications:count', { count: unreadCount });
    }
}

// ─── Tier 2: Add to Batch Queue ──────────────────────────────────────

async function addToBatch(event: NotificationEvent): Promise<void> {
    const queueKey = RedisKeys.notifBatchQueue(event.targetUserId);
    const scheduledFlagKey = `batch_job_scheduled:${event.targetUserId}`;

    // 1. Add event to Redis list
    const payload = JSON.stringify({
        type: event.type,
        actorId: event.actorId,
        targetUserId: event.targetUserId,
        pollId: event.pollId || null,
        commentId: event.commentId || null,
        data: event.data || {},
        createdAt: event.createdAt.toISOString(),
    });

    await redis.rpush(queueKey, payload);
    await redis.expire(queueKey, BATCH_QUEUE_TTL);

    // 2. Check if job is already scheduled
    const isScheduled = await redis.get(scheduledFlagKey);

    if (!isScheduled) {
        // Schedule new batch job (15 mins delay)
        // We import queue dynamically or move queue import to avoid circular dep if needed, 
        // but typically queue imports are fine if structured correctly. 
        // Assuming `notificationBatchQueue` is available from '../jobs/queue.js'
        const { notificationBatchQueue } = await import('../jobs/queue.js');

        await notificationBatchQueue.add(
            'user-batch-process',
            { type: 'user-batch', userId: event.targetUserId },
            {
                delay: 15 * 60 * 1000, // 15 minutes
                jobId: `batch-${event.targetUserId}-${Date.now()}`, // Unique job ID
                removeOnComplete: true,
                removeOnFail: true
            }
        );

        // Set flag with 16 min TTL (slightly more than delay to be safe)
        await redis.set(scheduledFlagKey, '1', 'EX', 16 * 60);

        logger.debug({ userId: event.targetUserId }, 'Scheduled new batch job for user');
    } else {
        logger.debug({ userId: event.targetUserId }, 'Batch job already scheduled, skipping');
    }

    logger.debug({ userId: event.targetUserId, type: event.type }, 'Event added to batch queue');
}

// ─── Text Builders ───────────────────────────────────────────────────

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

export function buildBatchNotificationText(
    lang: string,
    events: Array<{ type: NotificationType; actorName: string; data?: Record<string, unknown> }>
): { title: string; body: string } {
    if (events.length === 0) return { title: '', body: '' };

    // Group events by type
    const typeGroups = new Map<string, typeof events>();
    for (const e of events) {
        const group = typeGroups.get(e.type) || [];
        group.push(e);
        typeGroups.set(e.type, group);
    }

    const typeCount = typeGroups.size;

    // Mixed content (multiple types) → creative message
    if (typeCount > 1) {
        return {
            title: getNotificationText(lang, 'mixedBatchTitle'),
            body: getNotificationText(lang, 'mixedBatchBody'),
        };
    }

    // Single type batch
    const [type, groupEvents] = [...typeGroups.entries()][0];
    const firstActor = groupEvents[0].actorName;
    const othersCount = groupEvents.length - 1;

    switch (type) {
        case 'NEW_FOLLOWER':
            if (othersCount === 0) {
                return { title: 'StyleScore', body: getNotificationText(lang, 'newFollowerBody', { actor: firstActor }) };
            }
            return { title: 'StyleScore', body: getNotificationText(lang, 'batchFollowers', { actor: firstActor, count: othersCount }) };

        case 'NEW_COMMENT':
            if (othersCount === 0) {
                return { title: 'StyleScore', body: getNotificationText(lang, 'newCommentBody', { actor: firstActor }) };
            }
            return { title: 'StyleScore', body: getNotificationText(lang, 'batchComments', { actor: firstActor, count: othersCount }) };

        case 'FOLLOWER_MILESTONE': {
            const count = groupEvents[0].data?.milestoneCount || 0;
            return { title: 'StyleScore', body: getNotificationText(lang, 'followerMilestone', { count: count as number }) };
        }
        case 'COMMENT_MILESTONE': {
            const count = groupEvents[0].data?.milestoneCount || 0;
            return { title: 'StyleScore', body: getNotificationText(lang, 'commentMilestone', { count: count as number }) };
        }
        case 'VOTE_MILESTONE': {
            const count = groupEvents[0].data?.milestoneCount || 0;
            return { title: 'StyleScore', body: getNotificationText(lang, 'voteMilestone', { count: count as number }) };
        }
        case 'COMMENT_LIKE_MILESTONE': {
            const count = groupEvents[0].data?.milestoneCount || 0;
            return { title: 'StyleScore', body: getNotificationText(lang, 'commentLikeMilestone', { count: count as number }) };
        }
        default:
            return { title: 'StyleScore', body: `${events.length} new notifications` };
    }
}
