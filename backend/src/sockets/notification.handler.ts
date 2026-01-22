import { Server } from 'socket.io';
import { AuthenticatedSocket } from './index.js';
import { prisma } from '../config/database.js';
import { logger } from '../utils/logger.js';

export function notificationHandler(io: Server, socket: AuthenticatedSocket): void {
    const userId = socket.userId;

    // Get unread notification count
    socket.on('notifications:count', async (_, ack) => {
        try {
            const count = await prisma.notification.count({
                where: { userId, isRead: false },
            });

            ack?.({ success: true, data: { count } });
        } catch (error) {
            logger.error({ err: error }, 'Error getting notification count');
            ack?.({ success: false, error: 'Failed to get count' });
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

            // Emit updated count
            const count = await prisma.notification.count({
                where: { userId, isRead: false },
            });

            socket.emit('notifications:count', { count });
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
