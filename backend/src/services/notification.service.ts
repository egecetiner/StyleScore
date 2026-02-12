import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { flushQueueToDB } from './notification-engine.service.js';
import type { Notification, NotificationType } from '@prisma/client';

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
 * 1. Flush online_batch_queue to DB (if any pending events)
 * 2. Mark all unread notifications as read
 * 3. Fetch paginated notifications from DB
 */
export async function getUserNotifications(
    userId: string,
    cursor?: string,
    limit = 20,
    unreadOnly = false
): Promise<{
    notifications: Notification[];
    nextCursor: string | null;
    unreadCount: number;
}> {
    // Step 1: On first page, flush online batch queue to DB
    if (!cursor) {
        const onlineQueueKey = RedisKeys.onlineBatchQueue(userId);
        const rawEvents = await redis.lrange(onlineQueueKey, 0, -1);

        if (rawEvents.length > 0) {
            await flushQueueToDB(userId, onlineQueueKey, false, false);
        }
    }

    // Step 2: Fetch paginated notifications from DB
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

    return {
        notifications: items,
        nextCursor: hasMore ? items[items.length - 1].id : null,
        unreadCount,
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
 * Includes both DB unread count and pending online batch queue events
 */
export async function getUnreadCount(userId: string): Promise<number> {
    const [dbCount, onlineQueueCount] = await Promise.all([
        prisma.notification.count({
            where: {
                userId,
                isRead: false,
                type: { not: 'NEW_MESSAGE' }
            },
        }),
        redis.llen(RedisKeys.onlineBatchQueue(userId)),
    ]);

    return dbCount + onlineQueueCount;
}
