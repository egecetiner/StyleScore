import { FastifyInstance } from 'fastify';
import { authMiddleware } from '../middleware/auth.js';
import * as notificationService from '../services/notification.service.js';
import { idParamSchema, paginationSchema } from '../types/schemas.js';
import { validateParams, validateQuery } from '../middleware/validate.js';

export async function notificationRoutes(fastify: FastifyInstance): Promise<void> {
    // Get user's notifications
    fastify.get(
        '/',
        { preHandler: [authMiddleware, validateQuery(paginationSchema as any)] },
        async (request, reply) => {
            const { cursor, limit } = request.query as { cursor?: string; limit?: number };
            const unreadOnly = (request.query as any).unreadOnly === 'true';

            const result = await notificationService.getUserNotifications(
                request.user!.uid,
                cursor,
                limit,
                unreadOnly
            );

            return reply.send({
                success: true,
                data: result.notifications,
                nextCursor: result.nextCursor,
                unreadCount: result.unreadCount,
            });
        }
    );

    // Get unread count
    fastify.get(
        '/unread-count',
        { preHandler: [authMiddleware] },
        async (request, reply) => {
            const count = await notificationService.getUnreadCount(request.user!.uid);
            return reply.send({ success: true, data: { count } });
        }
    );

    // Mark notification as read
    fastify.patch(
        '/:id/read',
        { preHandler: [authMiddleware, validateParams(idParamSchema)] },
        async (request, reply) => {
            const { id } = request.params as { id: string };

            await notificationService.markNotificationRead(id, request.user!.uid);

            return reply.send({ success: true, message: 'Notification marked as read' });
        }
    );

    // Mark all as read
    fastify.post(
        '/read-all',
        { preHandler: [authMiddleware] },
        async (request, reply) => {
            await notificationService.markAllNotificationsRead(request.user!.uid);
            return reply.send({ success: true, message: 'All notifications marked as read' });
        }
    );

    // Delete notification
    fastify.delete(
        '/:id',
        { preHandler: [authMiddleware, validateParams(idParamSchema)] },
        async (request, reply) => {
            const { id } = request.params as { id: string };

            await notificationService.deleteNotification(id, request.user!.uid);

            return reply.send({ success: true, message: 'Notification deleted' });
        }
    );
}
