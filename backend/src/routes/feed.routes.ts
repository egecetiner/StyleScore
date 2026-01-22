import { FastifyInstance } from 'fastify';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import * as feedService from '../services/feed.service.js';
import { feedQuerySchema } from '../types/schemas.js';
import { validateQuery } from '../middleware/validate.js';
import type { PollType } from '@prisma/client';

export async function feedRoutes(fastify: FastifyInstance): Promise<void> {
    // Get discover feed (public, but enhanced if authenticated)
    // Shows newest polls first, excluding:
    // - User's own polls (if logged in)
    // - Blocked users' polls (if logged in)
    // - Already voted polls (if logged in)
    fastify.get(
        '/discover',
        { preHandler: [optionalAuthMiddleware, validateQuery(feedQuerySchema as any)] },
        async (request, reply) => {
            const { cursor, limit, type } = request.query as {
                cursor?: string;
                limit?: number;
                type?: PollType;
            };

            const feed = await feedService.getDiscoverFeed(
                request.user?.uid,
                cursor,
                limit,
                type
            );

            return reply.send({
                success: true,
                data: feed.items,
                nextCursor: feed.nextCursor,
                hasMore: feed.hasMore,
            });
        }
    );

    // ============ BLOCK ROUTES ============

    // Block a user
    fastify.post(
        '/block/:userId',
        { preHandler: [authMiddleware] },
        async (request, reply) => {
            const { userId } = request.params as { userId: string };

            await feedService.blockUser(request.user!.uid, userId);

            return reply.send({
                success: true,
                message: 'User blocked successfully',
            });
        }
    );

    // Unblock a user
    fastify.delete(
        '/block/:userId',
        { preHandler: [authMiddleware] },
        async (request, reply) => {
            const { userId } = request.params as { userId: string };

            await feedService.unblockUser(request.user!.uid, userId);

            return reply.send({
                success: true,
                message: 'User unblocked successfully',
            });
        }
    );

    // Get blocked users list
    fastify.get(
        '/blocked',
        { preHandler: [authMiddleware] },
        async (request, reply) => {
            const blockedUsers = await feedService.getBlockedUsers(request.user!.uid);

            return reply.send({
                success: true,
                data: blockedUsers,
            });
        }
    );

    // Check if user is blocked
    fastify.get(
        '/block/:userId/status',
        { preHandler: [authMiddleware] },
        async (request, reply) => {
            const { userId } = request.params as { userId: string };

            const blocked = await feedService.isBlocked(request.user!.uid, userId);

            return reply.send({
                success: true,
                data: { isBlocked: blocked },
            });
        }
    );
}
