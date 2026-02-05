import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import * as pollService from '../services/poll.service.js';
import * as voteService from '../services/vote.service.js';
import { createPollSchema, voteSchema, idParamSchema, feedQuerySchema } from '../types/schemas.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { RateLimits } from '../middleware/rateLimiter.js';
import type { Gender } from '@prisma/client';

export async function pollRoutes(fastify: FastifyInstance): Promise<void> {
    // Create a new poll
    fastify.post(
        '/',
        {
            preHandler: [authMiddleware, validateBody(createPollSchema)],
            ...RateLimits.createPoll,
        },
        async (request, reply) => {
            const poll = await pollService.createPoll(
                request.user!.uid,
                request.body as any
            );

            return reply.status(201).send({ success: true, data: poll });
        }
    );

    // Get poll by ID
    fastify.get(
        '/:id',
        { preHandler: [validateParams(idParamSchema)] },
        async (request, reply) => {
            const { id } = request.params as { id: string };

            const poll = await pollService.getPollById(id);

            if (!poll) {
                return reply.status(404).send({ success: false, error: 'Poll not found' });
            }

            // Check if user has voted (if authenticated)
            let hasVoted = false;
            let userVote = null;
            if (request.user) {
                userVote = await voteService.getUserVote(id, request.user.uid);
                hasVoted = !!userVote;
            }

            return reply.send({
                success: true,
                data: {
                    ...poll,
                    hasVoted,
                    votedChoice: userVote?.choice
                }
            });
        }
    );

    // Get polls by user
    fastify.get(
        '/user/:id',
        { preHandler: [optionalAuthMiddleware, validateParams(idParamSchema), validateQuery(feedQuerySchema as any)] },
        async (request, reply) => {
            const { id } = request.params as { id: string };
            const { cursor, limit } = request.query as { cursor?: string; limit?: number };

            const result = await pollService.getPollsByUser(id, request.user?.uid, cursor, limit);

            // If authenticated, check which polls user has voted on
            let pollsWithVoteStatus = result.polls as any[];
            if (request.user) {
                const pollIds = result.polls.map(p => p.id);
                const userVotes = await voteService.getUserVotesByPollIds(pollIds, request.user.uid);
                pollsWithVoteStatus = result.polls.map(poll => ({
                    ...poll,
                    hasVoted: !!userVotes[poll.id],
                    votedChoice: userVotes[poll.id]?.choice,
                }));
            }

            return reply.send({
                success: true,
                data: pollsWithVoteStatus,
                nextCursor: result.nextCursor,
                hasMore: result.nextCursor !== null,
            });
        }
    );

    // Get polls that a user has voted on
    fastify.get(
        '/user/:id/voted',
        { preHandler: [validateParams(idParamSchema), validateQuery(feedQuerySchema as any)] },
        async (request, reply) => {
            const { id } = request.params as { id: string };
            const { cursor, limit } = request.query as { cursor?: string; limit?: number };

            const result = await voteService.getVotedPollsByUser(id, cursor, limit);

            return reply.send({
                success: true,
                data: result.polls,
                nextCursor: result.nextCursor,
                hasMore: result.nextCursor !== null,
            });
        }
    );

    // Vote on a poll
    fastify.post(
        '/:id/vote',
        {
            preHandler: [authMiddleware, validateParams(idParamSchema), validateBody(voteSchema)],
            ...RateLimits.vote,
        },
        async (request, reply) => {
            const { id } = request.params as { id: string };
            const body = request.body as { choice: any; source?: string };

            // Get user's gender for vote tracking
            const user = await fastify.prisma.user.findUnique({
                where: { id: request.user!.uid },
                select: { gender: true },
            });

            const vote = await voteService.castVote(
                request.user!.uid,
                user?.gender || 'OTHER' as Gender,
                { pollId: id, choice: body.choice, source: body.source as 'home_feed' | 'other_profile' | undefined }
            );

            return reply.status(201).send({ success: true, data: vote });
        }
    );

    // Get vote results for a poll
    fastify.get(
        '/:id/results',
        { preHandler: [validateParams(idParamSchema)] },
        async (request, reply) => {
            const { id } = request.params as { id: string };

            const results = await voteService.getPollVoteResults(id);

            return reply.send({ success: true, data: results });
        }
    );

    // Delete a poll
    fastify.delete(
        '/:id',
        { preHandler: [authMiddleware, validateParams(idParamSchema)] },
        async (request, reply) => {
            const { id } = request.params as { id: string };

            await pollService.deletePoll(id, request.user!.uid);

            return reply.send({ success: true, message: 'Poll deleted' });
        }
    );

    // Update poll settings (commentsAllowed, goProfileAllowed)
    fastify.patch(
        '/:id',
        {
            preHandler: [
                authMiddleware,
                validateParams(idParamSchema),
                validateBody(z.object({
                    commentsAllowed: z.boolean().optional(),
                    goProfileAllowed: z.boolean().optional(),
                }))
            ]
        },
        async (request, reply) => {
            const { id } = request.params as { id: string };
            const body = request.body as { commentsAllowed?: boolean; goProfileAllowed?: boolean };

            const poll = await pollService.updatePoll(id, request.user!.uid, body);

            return reply.send({ success: true, data: poll });
        }
    );

    // Get comments for a poll
    fastify.get(
        '/:id/comments',
        { preHandler: [optionalAuthMiddleware, validateParams(idParamSchema), validateQuery(feedQuerySchema as any)] },
        async (request, reply) => {
            const { id } = request.params as { id: string };
            const { cursor, limit } = request.query as { cursor?: string; limit?: number };
            const userId = request.user?.uid;

            const result = await import('../services/comment.service.js').then(m =>
                m.getPollComments(id, userId, cursor, limit)
            );

            return reply.send({
                success: true,
                data: result.comments,
                nextCursor: result.nextCursor,
                hasMore: result.nextCursor !== null,
            });
        }
    );

    // Create a comment
    fastify.post(
        '/:id/comments',
        {
            preHandler: [
                authMiddleware,
                validateParams(idParamSchema),
                // Simple validation inline for now, or import schema
                validateBody(z.object({ content: z.string().min(1).max(1000) }))
            ],
            ...RateLimits.createPoll, // Reuse rate limit or create new one
        },
        async (request, reply) => {
            const { id } = request.params as { id: string };
            const { content } = request.body as { content: string };

            const comment = await import('../services/comment.service.js').then(m =>
                m.createComment(request.user!.uid, { pollId: id, content })
            );

            return reply.status(201).send({ success: true, data: comment });
        }
    );

    // Delete a comment
    fastify.delete(
        '/:id/comments/:commentId',
        {
            preHandler: [
                authMiddleware,
                validateParams(z.object({ id: z.string(), commentId: z.string() }))
            ]
        },
        async (request, reply) => {
            const { commentId } = request.params as { id: string; commentId: string };

            await import('../services/comment.service.js').then(m =>
                m.deleteComment(commentId, request.user!.uid)
            );

            return reply.send({ success: true, message: 'Comment deleted' });
        }
    );

    // Like a comment
    fastify.post(
        '/:id/comments/:commentId/like',
        {
            preHandler: [
                authMiddleware,
                validateParams(z.object({ id: z.string(), commentId: z.string() }))
            ]
        },
        async (request, reply) => {
            const { commentId } = request.params as { id: string; commentId: string };

            await import('../services/comment.service.js').then(m =>
                m.likeComment(commentId, request.user!.uid)
            );

            return reply.send({ success: true, message: 'Comment liked' });
        }
    );

    // Unlike a comment
    fastify.delete(
        '/:id/comments/:commentId/like',
        {
            preHandler: [
                authMiddleware,
                validateParams(z.object({ id: z.string(), commentId: z.string() }))
            ]
        },
        async (request, reply) => {
            const { commentId } = request.params as { id: string; commentId: string };

            await import('../services/comment.service.js').then(m =>
                m.unlikeComment(commentId, request.user!.uid)
            );

            return reply.send({ success: true, message: 'Comment unliked' });
        }
    );
}
