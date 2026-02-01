import { prisma } from '../config/database.js';
import { redis } from '../config/redis.js';
import type { BadgePeriod } from '@prisma/client';
import { logger } from '../utils/logger.js';

const MINIMUM_VOTES = 0; // No minimum votes required
const RESET_HOUR = 17; // 17:00 UTC = 20:00 Turkey time (UTC+3) - daily reset at this hour

// Minimum vote thresholds for Best Styles leaderboard by period
const MINIMUM_VOTES_STYLES: Record<BadgePeriod, number> = {
    DAILY: 10,
    WEEKLY: 100,
    MONTHLY: 500,
};

interface LeaderboardEntry {
    id: string;
    username: string;
    avatarUrl: string | null;
    score: number;
    rank: number;
}

interface StylistLeaderboardResponse {
    leaderboard: LeaderboardEntry[];
    userRank: {
        id: string;
        username: string;
        avatarUrl: string | null;
        rank: number;
        score: number;
    } | null;
    remainingTime: {
        hours: number;
        minutes: number;
        seconds: number;
        totalSeconds: number;
    };
    periodEnd: string;
}

/**
 * Get period range with 20:00 Turkey time (17:00 UTC) reset
 */
function getPeriodRange(period: BadgePeriod): { start: Date; end: Date } {
    const now = new Date();
    const start = new Date();
    const end = new Date();

    // Get current hour in UTC
    const currentHourUTC = now.getUTCHours();

    switch (period) {
        case 'DAILY':
            // If before 17:00 UTC (20:00 Turkey), period started yesterday at 17:00
            // If after 17:00 UTC, period started today at 17:00
            if (currentHourUTC < RESET_HOUR) {
                start.setUTCDate(now.getUTCDate() - 1);
            }
            start.setUTCHours(RESET_HOUR, 0, 0, 0);

            // End is next day at 17:00 UTC
            end.setTime(start.getTime());
            end.setUTCDate(end.getUTCDate() + 1);
            break;

        case 'WEEKLY':
            // Week ends on Sunday at 17:00 UTC (20:00 Turkey)
            const dayOfWeek = now.getUTCDay(); // 0 = Sunday

            // Find the most recent Sunday at 17:00 UTC
            if (dayOfWeek === 0 && currentHourUTC >= RESET_HOUR) {
                // It's Sunday after reset, period just started
                start.setUTCDate(now.getUTCDate());
            } else if (dayOfWeek === 0) {
                // It's Sunday before reset, period started last Sunday
                start.setUTCDate(now.getUTCDate() - 7);
            } else {
                // It's not Sunday, go back to last Sunday
                start.setUTCDate(now.getUTCDate() - dayOfWeek);
            }
            start.setUTCHours(RESET_HOUR, 0, 0, 0);

            // End is next Sunday at 17:00 UTC
            end.setTime(start.getTime());
            end.setUTCDate(end.getUTCDate() + 7);
            break;

        case 'MONTHLY':
            // Month resets on 1st at 17:00 UTC (20:00 Turkey)
            if (now.getUTCDate() === 1 && currentHourUTC < RESET_HOUR) {
                // First day before reset - previous month's period
                start.setUTCMonth(now.getUTCMonth() - 1);
            }
            start.setUTCDate(1);
            start.setUTCHours(RESET_HOUR, 0, 0, 0);

            // End is next month's 1st at 17:00 UTC
            end.setTime(start.getTime());
            end.setUTCMonth(end.getUTCMonth() + 1);
            break;
    }

    return { start, end };
}

/**
 * Calculate remaining time until period ends
 */
function getRemainingTime(periodEnd: Date): {
    hours: number;
    minutes: number;
    seconds: number;
    totalSeconds: number;
} {
    const now = new Date();
    const diff = periodEnd.getTime() - now.getTime();

    if (diff <= 0) {
        return { hours: 0, minutes: 0, seconds: 0, totalSeconds: 0 };
    }

    const totalSeconds = Math.floor(diff / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return { hours, minutes, seconds, totalSeconds };
}

/**
 * Calculate and cache leaderboards for a given period
 */
export async function calculateLeaderboards(period: BadgePeriod): Promise<void> {
    const { start, end } = getPeriodRange(period);

    logger.info(`Calculating ${period} leaderboards from ${start} to ${end}`);

    // Run each calculation independently so one failure doesn't block others
    await Promise.all([
        calculateBestStyles(period, start, end).catch(err => {
            logger.error(`Failed to calculate Best Styles ${period}: ${err.message}`);
        }),
        calculateCompetitionChampionship(period, start, end).catch(err => {
            logger.error(`Failed to calculate Competition Championship ${period}: ${err.message}`);
        }),
        calculateBestStylist(period, start, end).catch(err => {
            logger.error(`Failed to calculate Best Stylist ${period}: ${err.message}`);
        }),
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
    const minimumVotes = MINIMUM_VOTES_STYLES[period];
    const topPolls = await prisma.poll.findMany({
        where: {
            type: 'RATE_IT',
            status: 'ACTIVE',
            voteCount: { gte: minimumVotes },
            createdAt: { gte: start, lte: end },
        },
        orderBy: { ratingAverage: 'desc' },
        take: 10,
        include: {
            // Need title and commentCount for display
            creator: {
                select: {
                    id: true,
                    username: true,
                    avatarUrl: true,
                },
            },
            media: {
                select: {
                    id: true,
                    url: true,
                    type: true,
                    order: true,
                },
                orderBy: { order: 'asc' },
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

    // Cache in Redis - need to map to BestStyleEntry format (which now includes title/commentCount)
    // Cache duration depends on period: 
    // - DAILY: 15 mins (more dynamic)
    // - WEEKLY: 1 hour
    // - MONTHLY: 6 hours
    const cacheDuration = period === 'DAILY' ? 900 : (period === 'WEEKLY' ? 3600 : 21600);
    const cacheKey = `leaderboard:best-styles:v2:${period.toLowerCase()}`;
    await redis.setex(cacheKey, cacheDuration, JSON.stringify(topPolls));

    logger.info(`Best Styles ${period}: ${topPolls.length} entries cached (period: ${start.toISOString()} - ${end.toISOString()})`);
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
    // Cache duration depends on period: 
    // - DAILY: 15 mins (more dynamic)
    // - WEEKLY: 1 hour
    // - MONTHLY: 6 hours
    const cacheDuration = period === 'DAILY' ? 900 : (period === 'WEEKLY' ? 3600 : 21600);
    const cacheKey = `leaderboard:competition:${period.toLowerCase()}`;
    await redis.setex(cacheKey, cacheDuration, JSON.stringify(topUsers));

    logger.info(`Competition Championship ${period}: ${topUsers.length} entries cached`);
}

/**
 * Best Stylist Leaderboard
 * Top 10 users by stylist points earned in the period
 */
async function calculateBestStylist(
    period: BadgePeriod,
    start: Date,
    end: Date
): Promise<void> {
    // Get top 10 users ranked by:
    // 1. Points earned in this period (primary)
    // 2. Overall stylist points (secondary/tie-breaker)
    // allowing 0-point users to appear in the list based on their overall status
    const topStylists = await prisma.$queryRaw<(LeaderboardEntry & { score: bigint; periodScore: bigint })[]>`
        SELECT 
            u.id,
            u.username,
            u."avatarUrl",
            u."stylistPoints"::bigint as "overallScore",
            COALESCE((
                SELECT SUM(v."pointsEarned")
                FROM "Vote" v
                WHERE v."voterId" = u.id 
                    AND v."createdAt" >= ${start} 
                    AND v."createdAt" < ${end}
            ), 0)::bigint as "periodScore"
        FROM "User" u
        ORDER BY "periodScore" DESC, "overallScore" DESC
        LIMIT 10
    `;

    // Convert bigint to number and add rank
    // Note: We use periodScore as the displayed score
    const formattedStylists: LeaderboardEntry[] = topStylists.map((s, i) => ({
        id: s.id,
        username: s.username,
        avatarUrl: s.avatarUrl,
        score: Number(s.periodScore),
        rank: i + 1,
    }));

    // Award badges to top 3
    for (let i = 0; i < 3 && i < formattedStylists.length; i++) {
        await awardBadge({
            userId: formattedStylists[i].id,
            placement: i + 1,
            category: 'BEST_STYLIST',
            period,
            periodStart: start,
            periodEnd: end,
            score: formattedStylists[i].score,
        });
    }

    // Cache with period end time for remaining time calculation
    const cacheData = {
        leaderboard: formattedStylists,
        periodEnd: end.toISOString(),
        periodStart: start.toISOString(),
    };
    // Cache duration depends on period: 
    // - DAILY: 15 mins (more dynamic)
    // - WEEKLY: 1 hour
    // - MONTHLY: 6 hours
    const cacheDuration = period === 'DAILY' ? 900 : (period === 'WEEKLY' ? 3600 : 21600);
    const cacheKey = `leaderboard:stylist:${period.toLowerCase()}`;
    await redis.setex(cacheKey, cacheDuration, JSON.stringify(cacheData));

    logger.info(`Best Stylist ${period}: ${formattedStylists.length} entries cached`);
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
 * Get cached leaderboard data (basic version for non-stylist leaderboards)
 */
export async function getLeaderboard(
    category: 'best-styles' | 'competition' | 'stylist',
    period: BadgePeriod
): Promise<any[]> {
    const cacheKey = `leaderboard:${category}:${period.toLowerCase()}`;
    const cached = await redis.get(cacheKey);

    if (cached) {
        const parsed = JSON.parse(cached);
        // For stylist, return just the leaderboard array for backward compatibility
        if (category === 'stylist' && parsed.leaderboard) {
            return parsed.leaderboard;
        }
        return parsed;
    }

    // If not cached, calculate on-demand (shouldn't happen if cron is working)
    logger.warn(`Leaderboard cache miss: ${cacheKey}`);
    await calculateLeaderboards(period);

    const recached = await redis.get(cacheKey);
    if (recached) {
        const parsed = JSON.parse(recached);
        if (category === 'stylist' && parsed.leaderboard) {
            return parsed.leaderboard;
        }
        return parsed;
    }
    return [];
}

/**
 * Get stylist leaderboard with user's own rank
 */
export async function getStylistLeaderboard(
    period: BadgePeriod,
    userId?: string
): Promise<StylistLeaderboardResponse> {
    const { start, end } = getPeriodRange(period);
    const cacheKey = `leaderboard:stylist:${period.toLowerCase()}`;

    let leaderboard: LeaderboardEntry[] = [];
    let periodEnd = end;

    // Try to get cached data
    const cached = await redis.get(cacheKey);
    if (cached) {
        const parsed = JSON.parse(cached);
        leaderboard = parsed.leaderboard || [];
        if (parsed.periodEnd) {
            periodEnd = new Date(parsed.periodEnd);
        }
    } else {
        // Calculate on-demand if not cached
        logger.warn(`Stylist leaderboard cache miss: ${cacheKey}`);
        await calculateBestStylist(period, start, end);

        const recached = await redis.get(cacheKey);
        if (recached) {
            const parsed = JSON.parse(recached);
            leaderboard = parsed.leaderboard || [];
            if (parsed.periodEnd) {
                periodEnd = new Date(parsed.periodEnd);
            }
        }
    }

    // Get user's own rank if userId provided
    let userRank: StylistLeaderboardResponse['userRank'] = null;

    if (userId) {
        // Check if user is in the leaderboard
        const userInLeaderboard = leaderboard.find(entry => entry.id === userId);

        if (userInLeaderboard) {
            userRank = {
                id: userInLeaderboard.id,
                username: userInLeaderboard.username,
                avatarUrl: userInLeaderboard.avatarUrl,
                rank: userInLeaderboard.rank,
                score: userInLeaderboard.score,
            };
        } else {
            // User not in top 10, calculate their rank using the same logic:
            // Rank = (Count of users with higher periodScore) + (Count of users with equal periodScore AND higher overallScore) + 1

            // 1. Get User's scores
            const userScore = await prisma.$queryRaw<[{ overallScore: bigint; periodScore: bigint; username: string; avatarUrl: string | null }]>`
                SELECT 
                    u."stylistPoints"::bigint as "overallScore",
                    COALESCE((
                        SELECT SUM(v."pointsEarned")
                        FROM "Vote" v
                        WHERE v."voterId" = u.id 
                            AND v."createdAt" >= ${start} 
                            AND v."createdAt" < ${end}
                    ), 0)::bigint as "periodScore",
                    u.username,
                    u."avatarUrl"
                FROM "User" u
                WHERE u.id = ${userId}
            `;

            if (userScore.length > 0) {
                const uPeriod = Number(userScore[0].periodScore);
                const uOverall = Number(userScore[0].overallScore);

                // 2. Count better users
                // Complex query to handle the composite sorting logic
                // Users better if:
                // (theirPeriod > userPeriod) OR (theirPeriod = userPeriod AND theirOverall > userOverall)
                const rankResult = await prisma.$queryRaw<[{ rank: bigint }]>`
                   SELECT COUNT(*)::bigint + 1 as rank
                   FROM (
                       SELECT 
                           u.id,
                           u."stylistPoints" as overall,
                           COALESCE((
                               SELECT SUM(v2."pointsEarned")
                               FROM "Vote" v2
                               WHERE v2."voterId" = u.id 
                                   AND v2."createdAt" >= ${start} 
                                   AND v2."createdAt" < ${end}
                           ), 0) as period
                       FROM "User" u
                   ) as scores
                   WHERE scores.period > ${uPeriod}
                      OR (scores.period = ${uPeriod} AND scores.overall > ${uOverall})
                `;

                userRank = {
                    id: userId,
                    username: userScore[0].username,
                    avatarUrl: userScore[0].avatarUrl,
                    rank: Number(rankResult[0].rank),
                    score: uPeriod,
                };
            }
        }
    }

    return {
        leaderboard,
        userRank,
        remainingTime: getRemainingTime(periodEnd),
        periodEnd: periodEnd.toISOString(),
    };
}

/**
 * Get top 3 stylists for the month (preview for favorites page)
 */
export async function getTopStylistsPreview(): Promise<LeaderboardEntry[]> {
    const response = await getStylistLeaderboard('MONTHLY');
    return response.leaderboard.slice(0, 3);
}

// ============ BEST STYLES LEADERBOARD ============

interface BestStyleEntry {
    id: string;
    creatorId: string;
    ratingAverage: number;
    voteCount: number;
    rank: number;
    title?: string | null;
    commentCount?: number;
    media: {
        id: string;
        url: string;
        type: string;
        order: number;
    }[];
    creator: {
        id: string;
        username: string;
        avatarUrl: string | null;
    };
}

interface BestStylesLeaderboardResponse {
    leaderboard: BestStyleEntry[];
    remainingTime: {
        hours: number;
        minutes: number;
        seconds: number;
        totalSeconds: number;
    };
    periodEnd: string;
}

/**
 * Get Best Styles leaderboard for a specific period
 * Similar to getStylistLeaderboard but for RateIt polls
 */
export async function getBestStylesLeaderboard(
    period: BadgePeriod
): Promise<BestStylesLeaderboardResponse> {
    const { start, end } = getPeriodRange(period);
    const cacheKey = `leaderboard:best-styles:v2:${period.toLowerCase()}`;
    const minimumVotes = MINIMUM_VOTES_STYLES[period];

    let leaderboard: BestStyleEntry[] = [];
    let periodEnd = end;

    // Try to get cached data
    const cached = await redis.get(cacheKey);
    if (cached) {
        const parsed = JSON.parse(cached);
        // Transform cached polls to BestStyleEntry format with rank
        // Also filter by minimum votes threshold for this period
        leaderboard = (parsed as any[])
            .filter(poll => (poll.voteCount || 0) >= minimumVotes)
            .map((poll, index) => ({
                id: poll.id,
                creatorId: poll.creatorId,
                ratingAverage: poll.ratingAverage || 0,
                voteCount: poll.voteCount || 0,
                rank: index + 1,
                title: poll.title,
                commentCount: poll.commentCount || 0,
                media: poll.media || [],
                creator: poll.creator,
            }));
    } else {
        // Calculate on-demand if not cached
        logger.warn(`Best Styles leaderboard cache miss: ${cacheKey}`);
        await calculateBestStyles(period, start, end);

        const recached = await redis.get(cacheKey);
        if (recached) {
            const parsed = JSON.parse(recached);
            // Also filter by minimum votes threshold for this period
            leaderboard = (parsed as any[])
                .filter(poll => (poll.voteCount || 0) >= minimumVotes)
                .map((poll, index) => ({
                    id: poll.id,
                    creatorId: poll.creatorId,
                    ratingAverage: poll.ratingAverage || 0,
                    voteCount: poll.voteCount || 0,
                    rank: index + 1,
                    title: poll.title,
                    commentCount: poll.commentCount || 0,
                    media: poll.media || [],
                    creator: poll.creator,
                }));
        }
    }

    return {
        leaderboard,
        remainingTime: getRemainingTime(periodEnd),
        periodEnd: periodEnd.toISOString(),
    };
}

/**
 * Get top 2 RateIt polls for favorites page preview
 * Uses fallback logic: monthly threshold first, then weekly, then daily
 * to ensure we always show data if available
 */
export async function getTopStylesPreview(): Promise<BestStyleEntry[]> {
    // Try thresholds in order: monthly -> weekly -> daily
    const thresholds: { period: BadgePeriod; threshold: number; daysBack: number }[] = [
        { period: 'MONTHLY', threshold: MINIMUM_VOTES_STYLES.MONTHLY, daysBack: 60 },
        { period: 'WEEKLY', threshold: MINIMUM_VOTES_STYLES.WEEKLY, daysBack: 30 },
        { period: 'DAILY', threshold: MINIMUM_VOTES_STYLES.DAILY, daysBack: 14 },
    ];

    for (const { threshold, daysBack } of thresholds) {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - daysBack);

        const topPolls = await prisma.poll.findMany({
            where: {
                type: 'RATE_IT',
                status: 'ACTIVE',
                voteCount: { gte: threshold },
                createdAt: { gte: startDate },
            },
            orderBy: { ratingAverage: 'desc' },
            take: 2,
            include: {
                media: {
                    select: {
                        id: true,
                        url: true,
                        type: true,
                        order: true,
                    },
                    orderBy: { order: 'asc' },
                    take: 1, // Only need first media for preview
                },
                creator: {
                    select: {
                        id: true,
                        username: true,
                        avatarUrl: true,
                    },
                },
            },
        });

        // If we found 2 polls with this threshold, return them
        if (topPolls.length >= 2) {
            return topPolls.map((poll, index) => ({
                id: poll.id,
                creatorId: poll.creatorId,
                ratingAverage: poll.ratingAverage || 0,
                voteCount: poll.voteCount,
                rank: index + 1,
                title: poll.title,
                commentCount: poll.commentCount,
                media: poll.media,
                creator: poll.creator,
            }));
        }
    }

    // Last resort: return whatever we can find with lowest threshold
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 60);

    const topPolls = await prisma.poll.findMany({
        where: {
            type: 'RATE_IT',
            status: 'ACTIVE',
            voteCount: { gte: MINIMUM_VOTES_STYLES.DAILY },
            createdAt: { gte: startDate },
        },
        orderBy: { ratingAverage: 'desc' },
        take: 2,
        include: {
            media: {
                select: {
                    id: true,
                    url: true,
                    type: true,
                    order: true,
                },
                orderBy: { order: 'asc' },
                take: 1,
            },
            creator: {
                select: {
                    id: true,
                    username: true,
                    avatarUrl: true,
                },
            },
        },
    });

    return topPolls.map((poll, index) => ({
        id: poll.id,
        creatorId: poll.creatorId,
        ratingAverage: poll.ratingAverage || 0,
        voteCount: poll.voteCount,
        rank: index + 1,
        title: poll.title,
        commentCount: poll.commentCount,
        media: poll.media,
        creator: poll.creator,
    }));
}
