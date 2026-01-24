import { FastifyInstance } from 'fastify';
import { authMiddleware } from '../middleware/auth.js';
import * as pollService from '../services/poll.service.js';
import { validateParams } from '../middleware/validate.js';
import { z } from 'zod';

const pollIdParamSchema = z.object({
    pollId: z.string().min(1),
});

export async function competitionRoutes(fastify: FastifyInstance): Promise<void> {
    // Get user's pending/active competitions
    fastify.get(
        '/status',
        { preHandler: [authMiddleware] },
        async (request, reply) => {
            const competitions = await pollService.getUserCompetitions(request.user!.uid);

            // Separate into pending (ACCUMULATING) and active
            const pending = competitions.filter((c) => c.status === 'ACCUMULATING');
            const active = competitions.filter((c) => c.status === 'ACTIVE');

            return reply.send({
                success: true,
                data: {
                    pending,
                    active,
                    hasPendingCompetition: pending.length > 0,
                },
            });
        }
    );

    // Leave a competition (only if still ACCUMULATING)
    fastify.delete(
        '/:pollId',
        { preHandler: [authMiddleware, validateParams(pollIdParamSchema)] },
        async (request, reply) => {
            const { pollId } = request.params as { pollId: string };

            await pollService.leaveCompetition(request.user!.uid, pollId);

            return reply.send({
                success: true,
                message: 'Left competition successfully',
            });
        }
    );

    // Get waiting competitions count (for analytics)
    fastify.get(
        '/waiting-count',
        async (request, reply) => {
            const count = await pollService.getWaitingCompetitionsCount();

            return reply.send({
                success: true,
                data: { count },
            });
        }
    );
}
