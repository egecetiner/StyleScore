import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { emitToUser } from '../sockets/index.js';
import { aggregateEvents, buildAggregatedText } from './notification-engine.service.js';
import { NotFoundError } from '../middleware/errorHandler.js';
import { trackEvent } from '../utils/analytics.js';
import type { Notification, NotificationType } from '@prisma/client';
import type { Server } from 'socket.io';

// Store io reference for badge emits
let ioInstance: Server | null = null;
export function setNotificationServiceIO(io: Server): void {
    ioInstance = io;
}

/**
 * Create a notification
 */
export async function createNotification(
    userId: string,
    type: NotificationType,
    title: string,
    body: string,
    data?: Record<string, unknown>
): Promise<Notification> {
    return prisma.notification.create({
        data: {
            userId,
            type,
            title,
            body,
            data: data as object,
        },
    });
}

/**
 * Get user's notifications (Scenario 5)
 * - Clears badge flag + emits badge=0
 * - Fetches DB notifications
 * - If user is online, merges pending online_batch_queue events at top
 */
export async function getUserNotifications(
    userId: string,
    cursor?: string,
    limit = 20,
    unreadOnly = false
): Promise<{
    notifications: (Notification | { id: string; type: string; title: string; body: string; content: unknown; isRead: boolean; createdAt: string; isLive: boolean })[];
    nextCursor: string | null;
    unreadCount: number;
}> {
    // Clear badge flag
    await redis.del(RedisKeys.hasUnreadBadge(userId));
    if (ioInstance) {
        await emitToUser(ioInstance, userId, 'notifications:badge', { hasUnread: false });
    }

    // Fetch DB notifications
    const [notifications, unreadCount] = await Promise.all([
        prisma.notification.findMany({
            where: {
                userId,
                type: { not: 'NEW_MESSAGE' },
                ...(unreadOnly && { isRead: false }),
            },
            orderBy: { createdAt: 'desc' },
            take: limit + 1,
            ...(cursor && {
                cursor: { id: cursor },
                skip: 1,
            }),
        }),
        prisma.notification.count({
            where: {
                userId,
                isRead: false,
                type: { not: 'NEW_MESSAGE' }
            },
        }),
    ]);

    const hasMore = notifications.length > limit;
    const items = hasMore ? notifications.slice(0, -1) : notifications;

    // If on first page (no cursor), check for live online queue events
    let liveNotifications: Array<{
        id: string; type: string; title: string; body: string;
        content: unknown; isRead: boolean; createdAt: string; isLive: boolean;
    }> = [];

    if (!cursor) {
        const isOnline = await redis.get(RedisKeys.userOnline(userId));
        if (isOnline) {
            const rawEvents = await redis.lrange(RedisKeys.onlineBatchQueue(userId), 0, -1);
            if (rawEvents.length > 0) {
                const events = rawEvents.map((e) => JSON.parse(e));
                const aggregated = aggregateEvents(events);

                // Get user language
                const user = await prisma.user.findUnique({
                    where: { id: userId },
                    select: { language: true },
                });
                const lang = user?.language || 'en';
                const { title, body } = buildAggregatedText(aggregated, lang);

                liveNotifications = [{
                    id: `live_${Date.now()}`,
                    type: 'BATCH_LIVE',
                    title,
                    body,
                    content: aggregated,
                    isRead: false,
                    createdAt: new Date().toISOString(),
                    isLive: true,
                }];
            }
        }
    }

    return {
        notifications: [...liveNotifications, ...items],
        nextCursor: hasMore ? items[items.length - 1].id : null,
        unreadCount: unreadCount + liveNotifications.length,
    };
}

/**
 * Mark notification as read
 */
export async function markNotificationRead(
    notificationId: string,
    userId: string
): Promise<void> {
    await prisma.notification.updateMany({
        where: {
            id: notificationId,
            userId,
        },
        data: { isRead: true },
    });
}

/**
 * Mark all notifications as read for a user
 * Also clears the online batch queue since user has seen everything
 */
export async function markAllNotificationsRead(userId: string): Promise<void> {
    await prisma.notification.updateMany({
        where: { userId, isRead: false },
        data: { isRead: true },
    });

    // Clear badge
    await redis.del(RedisKeys.hasUnreadBadge(userId));
    if (ioInstance) {
        await emitToUser(ioInstance, userId, 'notifications:badge', { hasUnread: false });
    }
}

/**
 * Delete a notification
 */
export async function deleteNotification(
    notificationId: string,
    userId: string
): Promise<void> {
    await prisma.notification.deleteMany({
        where: {
            id: notificationId,
            userId,
        },
    });
}

/**
 * Get unread notification count for a user
 * Uses badge flag for quick check
 */
export async function getUnreadCount(userId: string): Promise<number> {
    return prisma.notification.count({
        where: {
            userId,
            isRead: false,
            type: { not: 'NEW_MESSAGE' }
        },
    });
}
