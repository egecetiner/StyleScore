import { prisma } from '../config/database.js';
import { redis } from '../config/redis.js';
import type { BadgePeriod } from '@prisma/client';
import { logger } from '../utils/logger.js';

const MINIMUM_VOTES = 50; // Minimum votes required for leaderboard eligibility

interface LeaderboardEntry {
    id: string;
    username: string;
    avatarUrl: string | null;
    score: number;
}

/**
 * Get period range (start and end dates)
 */
function getPeriodRange(period: BadgePeriod): { start: Date; end: Date } {
    const now = new Date();
    const start = new Date();
    const end = new Date();

    switch (period) {
        case 'DAILY':
            start.setHours(0, 0, 0, 0);
            end.setHours(23, 59, 59, 999);
            break;
        case 'WEEKLY':
            // Start of week (Monday)
            const day = start.getDay();
            const diff = start.getDate() - day + (day === 0 ? -6 : 1);
            start.setDate(diff);
            start.setHours(0, 0, 0, 0);
            // End of week (Sunday)
            end.setDate(start.getDate() + 6);
            end.setHours(23, 59, 59, 999);
            break;
        case 'MONTHLY':
            start.setDate(1);
            start.setHours(0, 0, 0, 0);
            end.setMonth(start.getMonth() + 1);
            end.setDate(0);
            end.setHours(23, 59, 59, 999);
            break;
    }

    return { start, end };
}

/**
 * Calculate and cache leaderboards for a given period
 */
export async function calculateLeaderboards(period: BadgePeriod): Promise<void> {
    const { start, end } = getPeriodRange(period);

    logger.info(`Calculating ${period} leaderboards from ${start} to ${end}`);

    await Promise.all([
        calculateBestStyles(period, start, end),
        calculateCompetitionChampionship(period, start, end),
        calculateBestStylist(period, start, end),
    ]);

    logger.info(`Completed ${period} leaderboards calculation`);
}

/**
 * Best Styles Leaderboard (Rate It competition)
 * Top 10 Rate It polls with highest average ratings
 */
async function calculateBestStyles(
    period: BadgePeriod,
    start: Date,
    end: Date
): Promise<void> {
    const topPolls = await prisma.poll.findMany({
        where: {
            type: 'RATE_IT',
            status: 'ACTIVE',
            voteCount: { gte: MINIMUM_VOTES },
            createdAt: { gte: start, lte: end },
        },
        orderBy: { ratingAverage: 'desc' },
        take: 10,
        include: {
            creator: {
                select: {
                    id: true,
                    username: true,
                    avatarUrl: true,
                },
            },
        },
    });

    // Award badges to top 3
    for (let i = 0; i < 3 && i < topPolls.length; i++) {
        await awardBadge({
            userId: topPolls[i].creatorId,
            placement: i + 1,
            category: 'BEST_STYLES',
            period,
            periodStart: start,
            periodEnd: end,
            score: topPolls[i].ratingAverage || 0,
            pollId: topPolls[i].id,
        });
    }

    // Cache in Redis
    const cacheKey = `leaderboard:best-styles:${period.toLowerCase()}`;
    await redis.setex(cacheKey, 86400, JSON.stringify(topPolls)); // 24 hours

    logger.info(`Best Styles ${period}: ${topPolls.length} entries cached`);
}

/**
 * Competition Championship Leaderboard
 * Top 10 users by total competition points earned
 */
async function calculateCompetitionChampionship(
    period: BadgePeriod,
    start: Date,
    end: Date
): Promise<void> {
    // Aggregate user points from CompetitionEntry
    const topUsers = await prisma.$queryRaw<LeaderboardEntry[]>`
        SELECT 
            ce.user_id as id,
            u.username,
            u."avatarUrl",
            SUM(ce.total_points) as score
        FROM competition_entries ce
        JOIN polls p ON ce.poll_id = p.id
        JOIN users u ON ce.user_id = u.id
        WHERE p.created_at >= ${start}
            AND p.created_at <= ${end}
            AND p.vote_count >= ${MINIMUM_VOTES}
            AND p.type = 'COMPETITION'
        GROUP BY ce.user_id, u.username, u."avatarUrl"
        ORDER BY score DESC
        LIMIT 10
    `;

    // Award badges to top 3
    for (let i = 0; i < 3 && i < topUsers.length; i++) {
        await awardBadge({
            userId: topUsers[i].id,
            placement: i + 1,
            category: 'COMPETITION_CHAMPIONSHIP',
            period,
            periodStart: start,
            periodEnd: end,
            score: topUsers[i].score,
        });
    }

    // Cache
    const cacheKey = `leaderboard:competition:${period.toLowerCase()}`;
    await redis.setex(cacheKey, 86400, JSON.stringify(topUsers));

    logger.info(`Competition Championship ${period}: ${topUsers.length} entries cached`);
}

/**
 * Best Stylist Leaderboard
 * Top 10 users by stylist points earned
 */
async function calculateBestStylist(
    period: BadgePeriod,
    start: Date,
    end: Date
): Promise<void> {
    // Get users who earned points in this period
    const topStylists = await prisma.user.findMany({
        where: {
            votes: {
                some: {
                    createdAt: { gte: start, lte: end },
                    pointsEarned: { gt: 0 },
                },
            },
        },
        orderBy: { stylistPoints: 'desc' },
        take: 10,
        select: {
            id: true,
            username: true,
            avatarUrl: true,
            stylistPoints: true,
        },
    });

    // Award badges to top 3
    for (let i = 0; i < 3 && i < topStylists.length; i++) {
        await awardBadge({
            userId: topStylists[i].id,
            placement: i + 1,
            category: 'BEST_STYLIST',
            period,
            periodStart: start,
            periodEnd: end,
            score: topStylists[i].stylistPoints,
        });
    }

    // Cache
    const cacheKey = `leaderboard:stylist:${period.toLowerCase()}`;
    await redis.setex(cacheKey, 86400, JSON.stringify(topStylists));

    logger.info(`Best Stylist ${period}: ${topStylists.length} entries cached`);
}

/**
 * Award a badge to a user
 */
async function awardBadge(params: {
    userId: string;
    placement: number;
    category: 'BEST_STYLES' | 'COMPETITION_CHAMPIONSHIP' | 'BEST_STYLIST';
    period: BadgePeriod;
    periodStart: Date;
    periodEnd: Date;
    score: number;
    pollId?: string;
}): Promise<void> {
    const badgeType =
        params.placement === 1
            ? 'FIRST_PLACE'
            : params.placement === 2
            ? 'SECOND_PLACE'
            : 'THIRD_PLACE';

    // Check if badge already exists
    const existing = await prisma.badge.findUnique({
        where: {
            userId_category_period_periodStart: {
                userId: params.userId,
                category: params.category,
                period: params.period,
                periodStart: params.periodStart,
            },
        },
    });

    if (existing) {
        logger.info(`Badge already exists for user ${params.userId}`);
        return;
    }

    // Create badge
    await prisma.badge.create({
        data: {
            userId: params.userId,
            type: badgeType,
            category: params.category,
            period: params.period,
            placement: params.placement,
            score: params.score,
            periodStart: params.periodStart,
            periodEnd: params.periodEnd,
            pollId: params.pollId,
        },
    });

    // Create notification
    await prisma.notification.create({
        data: {
            userId: params.userId,
            type: 'BADGE_EARNED',
            title: 'New Badge Earned! 🏆',
            body: `You earned ${badgeType.replace('_', ' ')} in ${params.category}!`,
            data: {
                category: params.category,
                period: params.period,
                placement: params.placement,
            },
        },
    });

    logger.info(`Badge awarded to ${params.userId}: ${params.category} ${badgeType}`);
}

/**
 * Get cached leaderboard data
 */
export async function getLeaderboard(
    category: 'best-styles' | 'competition' | 'stylist',
    period: BadgePeriod
): Promise<any[]> {
    const cacheKey = `leaderboard:${category}:${period.toLowerCase()}`;
    const cached = await redis.get(cacheKey);

    if (cached) {
        return JSON.parse(cached);
    }

    // If not cached, calculate on-demand (shouldn't happen if cron is working)
    logger.warn(`Leaderboard cache miss: ${cacheKey}`);
    await calculateLeaderboards(period);

    const recached = await redis.get(cacheKey);
    return recached ? JSON.parse(recached) : [];
}
