import { FastifyInstance } from 'fastify';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import * as followService from '../services/follow.service.js';
import { idParamSchema, paginationSchema } from '../types/schemas.js';
import { validateParams, validateQuery } from '../middleware/validate.js';
import { RateLimits } from '../middleware/rateLimiter.js';

export async function followRoutes(fastify: FastifyInstance): Promise<void> {
    // Follow a user
    fastify.post(
        '/:id/follow',
        {
            preHandler: [authMiddleware, validateParams(idParamSchema)],
            ...RateLimits.follow,
        },
        async (request, reply) => {
            const { id } = request.params as { id: string };

            await followService.followUser(request.user!.uid, id);

            return reply.send({ success: true, message: 'User followed' });
        }
    );

    // Unfollow a user
    fastify.delete(
        '/:id/follow',
        { preHandler: [authMiddleware, validateParams(idParamSchema)] },
        async (request, reply) => {
            const { id } = request.params as { id: string };

            await followService.unfollowUser(request.user!.uid, id);

            return reply.send({ success: true, message: 'User unfollowed' });
        }
    );

    // Get followers of a user
    fastify.get(
        '/:id/followers',
        { preHandler: [optionalAuthMiddleware, validateParams(idParamSchema), validateQuery(paginationSchema as any)] },
        async (request, reply) => {
            const { id } = request.params as { id: string };
            const { cursor, limit } = request.query as { cursor?: string; limit?: number };
            const viewerId = request.user?.uid;

            const result = await followService.getFollowers(id, viewerId, cursor, limit);

            return reply.send({
                success: true,
                data: result.users,
                nextCursor: result.nextCursor,
                hasMore: result.nextCursor !== null,
            });
        }
    );

    // Get following of a user
    fastify.get(
        '/:id/following',
        { preHandler: [optionalAuthMiddleware, validateParams(idParamSchema), validateQuery(paginationSchema as any)] },
        async (request, reply) => {
            const { id } = request.params as { id: string };
            const { cursor, limit } = request.query as { cursor?: string; limit?: number };
            const viewerId = request.user?.uid;

            const result = await followService.getFollowing(id, viewerId, cursor, limit);

            return reply.send({
                success: true,
                data: result.users,
                nextCursor: result.nextCursor,
                hasMore: result.nextCursor !== null,
            });
        }
    );
}
