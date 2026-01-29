import { FastifyInstance } from 'fastify';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import * as feedService from '../services/feed.service.js';
import { feedQuerySchema } from '../types/schemas.js';
import { validateQuery } from '../middleware/validate.js';
import type { PollType, Gender } from '@prisma/client';

export async function feedRoutes(fastify: FastifyInstance): Promise<void> {
    // Get discover feed (public, but enhanced if authenticated)
    // Shows newest polls first, excluding:
    // - User's own polls (if logged in)
    // - Blocked users' polls (if logged in)
    // - Already voted polls (if logged in)
    // 
    // Supports filtering by:
    // - creatorGenders: Comma-separated genders (Competition polls exempt)
    // - pollTypes: Comma-separated poll types
    fastify.get(
        '/discover',
        { preHandler: [optionalAuthMiddleware, validateQuery(feedQuerySchema as any)] },
        async (request, reply) => {
            const query = request.query as {
                cursor?: string;
                limit?: number;
                type?: PollType;
                creatorGenders?: string;
                pollTypes?: string;
            };

            // Parse comma-separated filter values
            const creatorGenders = query.creatorGenders
                ? (query.creatorGenders.split(',') as Gender[])
                : undefined;
            const pollTypes = query.pollTypes
                ? (query.pollTypes.split(',') as PollType[])
                : undefined;

            const feed = await feedService.getDiscoverFeed(
                request.user?.uid,
                query.cursor,
                query.limit,
                query.type,
                creatorGenders,
                pollTypes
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

    fastify.post(
        '/block/:userId',
        { preHandler: [authMiddleware] },
        async (request, reply) => {
            const { userId } = request.params as { userId: string };
            const blockerId = request.user!.uid;

            await feedService.blockUser(blockerId, userId);

            // Notify blocked user - they should exit any conversation with blocker and refresh chat data
            if (fastify.io) {
                fastify.io.to(`user:${userId}`).emit('chat:blocked', {
                    blockerUserId: blockerId,
                });
            }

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
