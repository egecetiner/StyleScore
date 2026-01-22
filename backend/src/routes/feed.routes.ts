import { FastifyInstance } from 'fastify';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import * as feedService from '../services/feed.service.js';
import { feedQuerySchema } from '../types/schemas.js';
import { validateQuery } from '../middleware/validate.js';
import type { PollType } from '@prisma/client';

export async function feedRoutes(fastify: FastifyInstance): Promise<void> {
    // Get following feed (requires auth)
    fastify.get(
        '/following',
        { preHandler: [authMiddleware, validateQuery(feedQuerySchema)] },
        async (request, reply) => {
            const { cursor, limit } = request.query as { cursor?: string; limit?: number };

            const feed = await feedService.getFollowingFeed(
                request.user!.uid,
                cursor,
                limit
            );

            return reply.send({
                success: true,
                data: feed.items,
                nextCursor: feed.nextCursor,
                hasMore: feed.hasMore,
            });
        }
    );

    // Get discover feed (public, but enhanced if authenticated)
    fastify.get(
        '/discover',
        { preHandler: [optionalAuthMiddleware, validateQuery(feedQuerySchema)] },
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
}
