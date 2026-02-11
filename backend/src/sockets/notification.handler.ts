import { Server } from 'socket.io';
import { AuthenticatedSocket } from './index.js';
import { redis, RedisKeys } from '../config/redis.js';
import { prisma } from '../config/database.js';
import { logger } from '../utils/logger.js';

export function notificationHandler(io: Server, socket: AuthenticatedSocket): void {
    const userId = socket.userId;

    // Get unread notification count (uses DB count)
    socket.on('notifications:count', async (_, ack) => {
        try {
            const count = await prisma.notification.count({
                where: { userId, isRead: false, type: { not: 'NEW_MESSAGE' } },
            });

            ack?.({ success: true, data: { count } });
        } catch (error) {
            logger.error({ err: error }, 'Error getting notification count');
            ack?.({ success: false, error: 'Failed to get count' });
        }
    });

    // Get badge status (Redis-based, fast)
    socket.on('notifications:getBadge', async (_, ack) => {
        try {
            const hasBadge = await redis.get(RedisKeys.hasUnreadBadge(userId));
            ack?.({ success: true, data: { hasUnread: !!hasBadge } });
        } catch (error) {
            logger.error({ err: error }, 'Error getting badge status');
            ack?.({ success: false, error: 'Failed to get badge' });
        }
    });

    // Mark notification as read
    socket.on('notifications:read', async (payload: { notificationId: string }) => {
        try {
            await prisma.notification.updateMany({
                where: {
                    id: payload.notificationId,
                    userId,
                },
                data: { isRead: true },
            });

            // Check if any unread remain
            const count = await prisma.notification.count({
                where: { userId, isRead: false, type: { not: 'NEW_MESSAGE' } },
            });

            socket.emit('notifications:count', { count });

            // If no unread, clear badge
            if (count === 0) {
                await redis.del(RedisKeys.hasUnreadBadge(userId));
                socket.emit('notifications:badge', { hasUnread: false });
            }
        } catch (error) {
            logger.error({ err: error }, 'Error marking notification as read');
        }
    });

    // Mark all as read
    socket.on('notifications:readAll', async () => {
        try {
            await prisma.notification.updateMany({
                where: { userId, isRead: false },
                data: { isRead: true },
            });

            socket.emit('notifications:count', { count: 0 });
            await redis.del(RedisKeys.hasUnreadBadge(userId));
            socket.emit('notifications:badge', { hasUnread: false });
        } catch (error) {
            logger.error({ err: error }, 'Error marking all notifications as read');
        }
    });
}

/**
 * Send a real-time notification to a user
 */
export async function sendRealtimeNotification(
    io: Server,
    userId: string,
    notification: {
        id: string;
        type: string;
        title: string;
        body: string;
        data?: Record<string, unknown>;
    }
): Promise<void> {
    io.to(`user:${userId}`).emit('notifications:new', notification);
}
