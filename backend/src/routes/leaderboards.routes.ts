import { FastifyInstance } from 'fastify';
import { getLeaderboard, calculateLeaderboards } from '../services/leaderboard.service.js';
import type { BadgePeriod } from '@prisma/client';
import { z } from 'zod';
import { validateQuery } from '../middleware/validate.js';

const periodQuerySchema = z.object({
    period: z.enum(['DAILY', 'WEEKLY', 'MONTHLY']).default('DAILY'),
});

export async function leaderboardRoutes(fastify: FastifyInstance): Promise<void> {
    // Get Best Styles leaderboard (Rate It polls with highest average)
    fastify.get(
        '/best-styles',
        { preHandler: [validateQuery(periodQuerySchema)] },
        async (request, reply) => {
            const { period } = request.query as { period: BadgePeriod };

            const leaderboard = await getLeaderboard('best-styles', period);

            return reply.send({
                success: true,
                data: leaderboard,
                period,
            });
        }
    );

    // Get Competition Championship leaderboard
    fastify.get(
        '/competition',
        { preHandler: [validateQuery(periodQuerySchema)] },
        async (request, reply) => {
            const { period } = request.query as { period: BadgePeriod };

            const leaderboard = await getLeaderboard('competition', period);

            return reply.send({
                success: true,
                data: leaderboard,
                period,
            });
        }
    );

    // Get Best Stylist leaderboard
    fastify.get(
        '/best-stylist',
        { preHandler: [validateQuery(periodQuerySchema)] },
        async (request, reply) => {
            const { period } = request.query as { period: BadgePeriod };

            const leaderboard = await getLeaderboard('stylist', period);

            return reply.send({
                success: true,
                data: leaderboard,
                period,
            });
        }
    );

    // Admin endpoint: Manually trigger leaderboard calculation
    fastify.post(
        '/calculate',
        async (request, reply) => {
            const { period } = request.body as { period?: BadgePeriod };

            const periodToCalculate = period || 'DAILY';
            await calculateLeaderboards(periodToCalculate);

            return reply.send({
                success: true,
                message: `${periodToCalculate} leaderboards calculated`,
            });
        }
    );
}
