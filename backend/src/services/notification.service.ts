import { prisma } from '../config/database.js';
import { NotFoundError } from '../middleware/errorHandler.js';
import { trackEvent } from '../utils/analytics.js';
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
 * Get user's notifications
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
