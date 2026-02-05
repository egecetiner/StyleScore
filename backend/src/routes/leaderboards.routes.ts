import { FastifyInstance } from 'fastify';
import { getLeaderboard, getStylistLeaderboard, getTopStylistsPreview, getBestStylesLeaderboard, getTopStylesPreview, getCompetitionChampionshipLeaderboard, getTopChampionsPreview } from '../services/leaderboard.service.js';
import type { BadgePeriod } from '@prisma/client';
import { z } from 'zod';
import { validateQuery } from '../middleware/validate.js';
import { optionalAuthMiddleware } from '../middleware/auth.js';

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

            const result = await getBestStylesLeaderboard(period);

            return reply.send({
                success: true,
                data: result.leaderboard,
                remainingTime: result.remainingTime,
                periodEnd: result.periodEnd,
                period,
            });
        }
    );

    // Get top 3 best styles preview for favorites page (last 2 months)
    fastify.get(
        '/best-styles/preview',
        async (request, reply) => {
            const topStyles = await getTopStylesPreview();

            return reply.send({
                success: true,
                data: topStyles,
            });
        }
    );

    // Get Competition Championship leaderboard with user's own rank
    fastify.get(
        '/competition',
        { preHandler: [optionalAuthMiddleware, validateQuery(periodQuerySchema)] },
        async (request, reply) => {
            const { period } = request.query as { period: BadgePeriod };
            const userId = request.user?.uid;

            const result = await getCompetitionChampionshipLeaderboard(period, userId);

            return reply.send({
                success: true,
                data: result.leaderboard,
                userRank: result.userRank,
                remainingTime: result.remainingTime,
                periodEnd: result.periodEnd,
                period,
            });
        }
    );

    // Get top 3 champions preview for favorites page (monthly)
    fastify.get(
        '/competition/preview',
        async (request, reply) => {
            const topChampions = await getTopChampionsPreview();

            return reply.send({
                success: true,
                data: topChampions,
            });
        }
    );

    // Get Best Stylist leaderboard with user's own rank
    fastify.get(
        '/best-stylist',
        { preHandler: [optionalAuthMiddleware, validateQuery(periodQuerySchema)] },
        async (request, reply) => {
            const { period } = request.query as { period: BadgePeriod };
            const userId = request.user?.uid;

            const result = await getStylistLeaderboard(period, userId);

            return reply.send({
                success: true,
                data: result.leaderboard,
                userRank: result.userRank,
                remainingTime: result.remainingTime,
                periodEnd: result.periodEnd,
                period,
            });
        }
    );

    // Get top 3 stylists preview for favorites page (monthly)
    fastify.get(
        '/best-stylist/preview',
        async (request, reply) => {
            const topStylists = await getTopStylistsPreview();

            return reply.send({
                success: true,
                data: topStylists,
            });
        }
    );

    // Admin endpoint: Manually trigger leaderboard calculation
    // Use awardBadges=true to also award badges (simulates period reset)
    fastify.post(
        '/calculate',
        async (request, reply) => {
            const { period, awardBadges } = request.body as { period?: BadgePeriod; awardBadges?: boolean };

            const periodToCalculate = period || 'DAILY';

            if (awardBadges) {
                // Simulate period reset: calculate + award badges
                const { calculateLeaderboardsWithBadges } = await import('../services/leaderboard.service.js');
                await calculateLeaderboardsWithBadges(periodToCalculate);
                return reply.send({
                    success: true,
                    message: `${periodToCalculate} leaderboards calculated WITH badge awarding`,
                });
            } else {
                // Just refresh cache, no badges
                const { calculateLeaderboards } = await import('../services/leaderboard.service.js');
                await calculateLeaderboards(periodToCalculate, false);
                return reply.send({
                    success: true,
                    message: `${periodToCalculate} leaderboards calculated (cache only, no badges)`,
                });
            }
        }
    );

    // Admin endpoint: Force trigger all period resets with badge awarding
    // WARNING: This will award badges immediately for testing purposes
    fastify.post(
        '/force-badge-reset',
        async (request, reply) => {
            const { period } = request.body as { period?: BadgePeriod };

            if (!period) {
                return reply.status(400).send({
                    success: false,
                    message: 'period is required (DAILY, WEEKLY, or MONTHLY)',
                });
            }

            const { calculateLeaderboardsWithBadges } = await import('../services/leaderboard.service.js');
            await calculateLeaderboardsWithBadges(period);

            return reply.send({
                success: true,
                message: `${period} badges awarded to top 3 in all categories`,
            });
        }
    );
}
