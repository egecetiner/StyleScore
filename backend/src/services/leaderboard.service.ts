import { prisma } from '../config/database.js';
import { redis } from '../config/redis.js';
import type { BadgePeriod } from '@prisma/client';
import { logger } from '../utils/logger.js';
import { processNotificationEvent } from './notification-engine.service.js';

const RESET_HOUR = 17; // 17:00 UTC = 20:00 Turkey time (UTC+3) - daily reset at this hour

// Minimum vote thresholds for Best Styles leaderboard by period
const MINIMUM_VOTES_STYLES: Record<BadgePeriod, number> = {
    DAILY: 10,
    WEEKLY: 25,
    MONTHLY: 50,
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

// Cache duration: 20 minutes (slightly longer than 15-min refresh interval)
const CACHE_DURATION_SECONDS = 1200;

/**
 * Calculate and cache leaderboards for a given period
 * @param period - The time period (DAILY, WEEKLY, MONTHLY)
 * @param awardBadges - Whether to award badges to top 3 (only true during period reset)
 */
export async function calculateLeaderboards(period: BadgePeriod, awardBadges: boolean = false): Promise<void> {
    const { start, end } = getPeriodRange(period);

    logger.info(`Calculating ${period} leaderboards from ${start} to ${end} (awardBadges: ${awardBadges})`);

    // Run each calculation independently so one failure doesn't block others
    await Promise.all([
        calculateBestStyles(period, start, end, awardBadges).catch(err => {
            logger.error(`Failed to calculate Best Styles ${period}: ${err.message}`);
        }),
        calculateCompetitionChampionship(period, start, end, awardBadges).catch(err => {
            logger.error(`Failed to calculate Competition Championship ${period}: ${err.message}`);
        }),
        calculateBestStylist(period, start, end, awardBadges).catch(err => {
            logger.error(`Failed to calculate Best Stylist ${period}: ${err.message}`);
        }),
    ]);

    logger.info(`Completed ${period} leaderboards calculation`);
}

/**
 * Refresh ALL leaderboards for ALL periods (cache only, no badges)
 * Used by the 15-minute refresh job to keep all caches in sync
 * Does NOT award badges - badges are only awarded during period reset
 */
export async function refreshAllLeaderboards(): Promise<void> {
    logger.info('Starting refresh of all leaderboards (cache only, no badges)');

    const periods: BadgePeriod[] = ['DAILY', 'WEEKLY', 'MONTHLY'];

    // Calculate each period sequentially to avoid overloading the database
    for (const period of periods) {
        await calculateLeaderboards(period, false); // No badge awarding
    }

    logger.info('Completed refresh of all leaderboards');
}

/**
 * Award badges for a period reset (called by scheduled reset jobs)
 * This calculates leaderboards AND awards badges to top 3
 */
export async function calculateLeaderboardsWithBadges(period: BadgePeriod): Promise<void> {
    logger.info(`Period reset for ${period} - calculating leaderboards and awarding badges`);
    await calculateLeaderboards(period, true); // Award badges
    logger.info(`Completed ${period} period reset with badge awarding`);
}

/**
 * Best Styles Leaderboard (Rate It competition)
 * Top 10 Rate It polls with highest average ratings
 */
async function calculateBestStyles(
    period: BadgePeriod,
    start: Date,
    end: Date,
    awardBadges: boolean = false
): Promise<void> {
    const minimumVotes = MINIMUM_VOTES_STYLES[period];
    const topPolls = await prisma.poll.findMany({
        where: {
            type: 'RATE_IT',
            status: 'ACTIVE',
            voteCount: { gte: minimumVotes },
            createdAt: { gte: start, lte: end },
        },
        orderBy: [
            { ratingAverage: 'desc' },
            { voteCount: 'desc' },  // Tie-breaker: more votes wins
            { createdAt: 'asc' },   // Tie-breaker: earlier post wins
        ],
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

    // Award badges to top 3 ONLY during period reset (not during refresh)
    // Only award if user has score > 0 (don't give badges for zero activity)
    if (awardBadges) {
        for (let i = 0; i < 3 && i < topPolls.length; i++) {
            const score = topPolls[i].ratingAverage || 0;
            if (score <= 0) continue; // Skip users with zero score

            await awardBadge({
                userId: topPolls[i].creatorId,
                placement: i + 1,
                category: 'BEST_STYLES',
                period,
                periodStart: start,
                periodEnd: end,
                score,
                pollId: topPolls[i].id,
            });
        }
    }

    // Cache in Redis with unified duration (20 minutes)
    const cacheKey = `leaderboard:best-styles:v2:${period.toLowerCase()}`;
    await redis.setex(cacheKey, CACHE_DURATION_SECONDS, JSON.stringify(topPolls));

    logger.info(`Best Styles ${period}: ${topPolls.length} entries cached (period: ${start.toISOString()} - ${end.toISOString()})`);
}

/**
 * Competition Championship Leaderboard
 * Top 10 users by total competition points earned
 * Points: 1st=10, 2nd=6, 3rd=3, 4th=0, left=0
 * Also caches all user ranks for O(1) lookup
 * 
 * NOTE: Placement is calculated dynamically based on totalPoints within each poll,
 * not from the static ce.placement field (which is never populated during voting).
 */
async function calculateCompetitionChampionship(
    period: BadgePeriod,
    start: Date,
    end: Date,
    awardBadges: boolean = false
): Promise<void> {
    // Aggregate ALL users' championship points based on DYNAMIC placement in each competition
    // We use ROW_NUMBER() to calculate rank within each poll based on totalPoints
    // 1st place = 10 points, 2nd = 6 points, 3rd = 3 points, 4th+ = 0 points
    const allUsers = await prisma.$queryRaw<{ id: string; username: string; avatarUrl: string | null; score: bigint }[]>`
        WITH ranked_entries AS (
            SELECT 
                ce."userId",
                ce."pollId",
                ce."totalPoints",
                ROW_NUMBER() OVER (PARTITION BY ce."pollId" ORDER BY ce."totalPoints" DESC) as rank_in_poll
            FROM "CompetitionEntry" ce
            JOIN "Poll" p ON ce."pollId" = p.id
            WHERE p."createdAt" >= ${start}
                AND p."createdAt" <= ${end}
                AND p.status = 'ACTIVE'
                AND p.type = 'COMPETITION'
                AND ce."hasLeft" = false
                AND ce."userId" IS NOT NULL
        )
        SELECT 
            re."userId" as id,
            u.username,
            u."avatarUrl",
            COALESCE(SUM(
                CASE 
                    WHEN re.rank_in_poll = 1 THEN 10
                    WHEN re.rank_in_poll = 2 THEN 6
                    WHEN re.rank_in_poll = 3 THEN 3
                    ELSE 0
                END
            ), 0)::bigint as score
        FROM ranked_entries re
        JOIN "User" u ON re."userId" = u.id
        GROUP BY re."userId", u.username, u."avatarUrl"
        HAVING COALESCE(SUM(
            CASE 
                WHEN re.rank_in_poll = 1 THEN 10
                WHEN re.rank_in_poll = 2 THEN 6
                WHEN re.rank_in_poll = 3 THEN 3
                ELSE 0
            END
        ), 0) > 0
        ORDER BY score DESC, COUNT(re."pollId") ASC  -- Tie-breaker: fewer competitions wins (quality over quantity)
    `;

    // Build all user ranks map (userId -> {rank, score, username, avatarUrl})
    const allUserRanks: Record<string, { rank: number; score: number; username: string; avatarUrl: string | null }> = {};
    allUsers.forEach((u, i) => {
        allUserRanks[u.id] = {
            rank: i + 1,
            score: Number(u.score),
            username: u.username,
            avatarUrl: u.avatarUrl,
        };
    });

    // Get top 10 for leaderboard display
    const formattedUsers: LeaderboardEntry[] = allUsers.slice(0, 10).map((u, i) => ({
        id: u.id,
        username: u.username,
        avatarUrl: u.avatarUrl,
        score: Number(u.score),
        rank: i + 1,
    }));

    // Award badges to top 3 ONLY during period reset (not during refresh)
    // Only award if user has score > 0 (don't give badges for zero activity)
    if (awardBadges) {
        for (let i = 0; i < 3 && i < formattedUsers.length; i++) {
            if (formattedUsers[i].score <= 0) continue; // Skip users with zero score

            await awardBadge({
                userId: formattedUsers[i].id,
                placement: i + 1,
                category: 'COMPETITION_CHAMPIONSHIP',
                period,
                periodStart: start,
                periodEnd: end,
                score: formattedUsers[i].score,
            });
        }
    }

    // Cache top 10 leaderboard with period info (unified 20-minute duration)
    const cacheData = {
        leaderboard: formattedUsers,
        periodEnd: end.toISOString(),
        periodStart: start.toISOString(),
    };
    const cacheKey = `leaderboard:competition:${period.toLowerCase()}`;
    await redis.setex(cacheKey, CACHE_DURATION_SECONDS, JSON.stringify(cacheData));

    // Cache all user ranks for O(1) lookup
    const ranksKey = `leaderboard:competition:${period.toLowerCase()}:ranks`;
    await redis.setex(ranksKey, CACHE_DURATION_SECONDS, JSON.stringify(allUserRanks));

    logger.info(`Competition Championship ${period}: ${formattedUsers.length} top entries, ${Object.keys(allUserRanks).length} total ranks cached`);
}

/**
 * Best Stylist Leaderboard
 * Top 10 users by stylist points earned in the period
 * Also caches all user ranks for O(1) lookup
 */
async function calculateBestStylist(
    period: BadgePeriod,
    start: Date,
    end: Date,
    awardBadges: boolean = false
): Promise<void> {
    // Get ALL users with their period scores for ranking
    // This allows us to cache everyone's rank for O(1) lookup
    const allStylists = await prisma.$queryRaw<{ id: string; username: string; avatarUrl: string | null; periodScore: bigint; overallScore: bigint }[]>`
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
        WHERE EXISTS (
            SELECT 1 FROM "Vote" v 
            WHERE v."voterId" = u.id 
                AND v."createdAt" >= ${start} 
                AND v."createdAt" < ${end}
        )
        ORDER BY "periodScore" DESC, (
            SELECT COUNT(*)
            FROM "Vote" v2
            WHERE v2."voterId" = u.id 
                AND v2."createdAt" >= ${start} 
                AND v2."createdAt" < ${end}
        ) ASC  -- Tie-breaker: fewer votes cast wins (more efficient stylist)
    `;

    // Build all user ranks map (userId -> {rank, score, username, avatarUrl})
    const allUserRanks: Record<string, { rank: number; score: number; username: string; avatarUrl: string | null }> = {};
    allStylists.forEach((s, i) => {
        allUserRanks[s.id] = {
            rank: i + 1,
            score: Number(s.periodScore),
            username: s.username,
            avatarUrl: s.avatarUrl,
        };
    });

    // Get top 10 for leaderboard display
    const formattedStylists: LeaderboardEntry[] = allStylists.slice(0, 10).map((s, i) => ({
        id: s.id,
        username: s.username,
        avatarUrl: s.avatarUrl,
        score: Number(s.periodScore),
        rank: i + 1,
    }));

    // Award badges to top 3 ONLY during period reset (not during refresh)
    // Only award if user has score > 0 (don't give badges for zero activity)
    if (awardBadges) {
        for (let i = 0; i < 3 && i < formattedStylists.length; i++) {
            if (formattedStylists[i].score <= 0) continue; // Skip users with zero score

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
    }

    // Cache top 10 leaderboard with period info (unified 20-minute duration)
    const cacheData = {
        leaderboard: formattedStylists,
        periodEnd: end.toISOString(),
        periodStart: start.toISOString(),
    };
    const cacheKey = `leaderboard:stylist:${period.toLowerCase()}`;
    await redis.setex(cacheKey, CACHE_DURATION_SECONDS, JSON.stringify(cacheData));

    // Cache all user ranks for O(1) lookup
    const ranksKey = `leaderboard:stylist:${period.toLowerCase()}:ranks`;
    await redis.setex(ranksKey, CACHE_DURATION_SECONDS, JSON.stringify(allUserRanks));

    logger.info(`Best Stylist ${period}: ${formattedStylists.length} top entries, ${Object.keys(allUserRanks).length} total ranks cached`);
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

    // Check if badge already exists (with same placement and pollId)
    const existing = await prisma.badge.findFirst({
        where: {
            userId: params.userId,
            category: params.category,
            period: params.period,
            periodStart: params.periodStart,
            placement: params.placement,
            pollId: params.pollId ?? null,
        },
    });

    if (existing) {
        logger.info(`Badge already exists for user ${params.userId} with placement ${params.placement} and pollId ${params.pollId || 'N/A'}`);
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

    // ── Notification Engine: BADGE_EARNED (Tier 1) ──
    await processNotificationEvent({
        type: 'BADGE_EARNED',
        actorId: 'system',
        targetUserId: params.userId,
        data: {
            category: params.category,
            period: params.period,
            placement: params.placement,
            badgeType,
        },
        createdAt: new Date(),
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
    const ranksKey = `leaderboard:stylist:${period.toLowerCase()}:ranks`;

    let leaderboard: LeaderboardEntry[] = [];
    let periodEnd = end;
    let allRanks: Record<string, { rank: number; score: number; username: string; avatarUrl: string | null }> = {};

    // Try to get cached data
    const [cached, ranksCached] = await Promise.all([
        redis.get(cacheKey),
        redis.get(ranksKey),
    ]);

    let cacheValid = false;
    if (cached) {
        const parsed = JSON.parse(cached);
        const cachedPeriodEnd = parsed.periodEnd ? new Date(parsed.periodEnd) : null;

        // Cache is only valid if periodEnd is in the future (current period)
        if (cachedPeriodEnd && cachedPeriodEnd.getTime() > Date.now()) {
            leaderboard = parsed.leaderboard || [];
            periodEnd = cachedPeriodEnd;
            cacheValid = true;
        }
    }

    if (cacheValid && ranksCached) {
        allRanks = JSON.parse(ranksCached);
    }

    // If cache miss or stale, recalculate
    if (!cacheValid || !ranksCached) {
        logger.warn(`Stylist leaderboard cache miss or stale: ${cacheKey}`);
        await calculateBestStylist(period, start, end);

        const [recached, ranksRecached] = await Promise.all([
            redis.get(cacheKey),
            redis.get(ranksKey),
        ]);

        if (recached) {
            const parsed = JSON.parse(recached);
            leaderboard = parsed.leaderboard || [];
            if (parsed.periodEnd) {
                periodEnd = new Date(parsed.periodEnd);
            }
        }
        if (ranksRecached) {
            allRanks = JSON.parse(ranksRecached);
        }
    }

    // If leaderboard is empty or less than 10, fill with random users at score 0
    const LEADERBOARD_SIZE = 10;
    if (leaderboard.length < LEADERBOARD_SIZE) {
        const existingIds = leaderboard.map(s => s.id);
        if (userId) existingIds.push(userId); // Don't include current user in random fill

        const neededCount = LEADERBOARD_SIZE - leaderboard.length;
        const randomUsers = await prisma.user.findMany({
            where: {
                id: { notIn: existingIds },
            },
            select: {
                id: true,
                username: true,
                avatarUrl: true,
            },
            take: neededCount,
            orderBy: {
                createdAt: 'desc',
            },
        });

        // Add random users with rank 0 (displayed as "-") and score 0
        const fillerEntries: LeaderboardEntry[] = randomUsers.map((user) => ({
            id: user.id,
            username: user.username,
            avatarUrl: user.avatarUrl,
            score: 0,
            rank: 0, // Will display as "-" in frontend
        }));

        leaderboard = [...leaderboard, ...fillerEntries];
    }

    // Get user's own rank from cache (O(1) lookup!)
    let userRank: StylistLeaderboardResponse['userRank'] = null;

    if (userId) {
        const userRankData = allRanks[userId];

        if (userRankData) {
            userRank = {
                id: userId,
                username: userRankData.username,
                avatarUrl: userRankData.avatarUrl,
                rank: userRankData.rank,
                score: userRankData.score,
            };
        } else {
            // User has no activity in this period, return with 0 score
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { username: true, avatarUrl: true },
            });

            if (user) {
                userRank = {
                    id: userId,
                    username: user.username,
                    avatarUrl: user.avatarUrl,
                    rank: 0, // Will display as "-" in frontend
                    score: 0,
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
 * If leaderboard is empty, returns 3 random users with 0 score
 */
export async function getTopStylistsPreview(): Promise<LeaderboardEntry[]> {
    const response = await getStylistLeaderboard('MONTHLY');
    const topStylists = response.leaderboard.slice(0, 3);

    // If we have enough stylists, return them
    if (topStylists.length >= 3) {
        return topStylists;
    }

    // Fetch random users to fill the gaps
    const existingIds = topStylists.map(s => s.id);
    const neededCount = 3 - topStylists.length;

    const randomUsers = await prisma.user.findMany({
        where: {
            id: { notIn: existingIds },
        },
        select: {
            id: true,
            username: true,
            avatarUrl: true,
        },
        take: neededCount,
        orderBy: {
            createdAt: 'desc', // Show newer users first
        },
    });

    // Add random users with rank continuing from existing and score = 0
    const fillerEntries: LeaderboardEntry[] = randomUsers.map((user, index) => ({
        id: user.id,
        username: user.username,
        avatarUrl: user.avatarUrl,
        score: 0,
        rank: topStylists.length + index + 1,
    }));

    return [...topStylists, ...fillerEntries];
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
    commentsAllowed?: boolean;
    goProfileAllowed?: boolean;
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
                commentsAllowed: poll.commentsAllowed ?? true,
                goProfileAllowed: poll.goProfileAllowed ?? true,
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
                    commentsAllowed: poll.commentsAllowed ?? true,
                    goProfileAllowed: poll.goProfileAllowed ?? true,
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
 * Uses fallback logic: monthly -> weekly -> daily -> previous month
 * to ensure we always show data if available
 */
export async function getTopStylesPreview(): Promise<BestStyleEntry[]> {
    // Try periods in order: MONTHLY -> WEEKLY -> DAILY
    const periods: BadgePeriod[] = ['MONTHLY', 'WEEKLY', 'DAILY'];

    for (const period of periods) {
        const response = await getBestStylesLeaderboard(period);
        if (response.leaderboard.length >= 2) {
            return response.leaderboard.slice(0, 2);
        }
    }

    // Last resort: try previous month's data
    const now = new Date();
    const previousMonthStart = new Date(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 17, 0, 0);
    const previousMonthEnd = new Date(now.getUTCFullYear(), now.getUTCMonth(), 1, 17, 0, 0);

    const topPolls = await prisma.poll.findMany({
        where: {
            type: 'RATE_IT',
            status: 'ACTIVE',
            voteCount: { gte: MINIMUM_VOTES_STYLES.MONTHLY },
            createdAt: { gte: previousMonthStart, lt: previousMonthEnd },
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
        commentsAllowed: poll.commentsAllowed ?? true,
        goProfileAllowed: poll.goProfileAllowed ?? true,
    }));
}

// ============ COMPETITION CHAMPIONSHIP LEADERBOARD ============

interface ChampionshipLeaderboardResponse {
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
 * Get Competition Championship leaderboard with user's own rank
 * Shows top 10 users by competition points + requesting user's rank if not in top 10
 */
export async function getCompetitionChampionshipLeaderboard(
    period: BadgePeriod,
    userId?: string
): Promise<ChampionshipLeaderboardResponse> {
    const { start, end } = getPeriodRange(period);
    const cacheKey = `leaderboard:competition:${period.toLowerCase()}`;
    const ranksKey = `leaderboard:competition:${period.toLowerCase()}:ranks`;

    let leaderboard: LeaderboardEntry[] = [];
    let periodEnd = end;
    let allRanks: Record<string, { rank: number; score: number; username: string; avatarUrl: string | null }> = {};

    // Try to get cached data
    const [cached, ranksCached] = await Promise.all([
        redis.get(cacheKey),
        redis.get(ranksKey),
    ]);

    let cacheValid = false;
    if (cached) {
        const parsed = JSON.parse(cached);
        const cachedPeriodEnd = parsed.periodEnd ? new Date(parsed.periodEnd) : null;

        // Cache is only valid if periodEnd is in the future (current period)
        if (cachedPeriodEnd && cachedPeriodEnd.getTime() > Date.now()) {
            leaderboard = parsed.leaderboard || [];
            periodEnd = cachedPeriodEnd;
            cacheValid = true;
        }
    }

    if (cacheValid && ranksCached) {
        allRanks = JSON.parse(ranksCached);
    }

    // If cache miss or stale, recalculate
    if (!cacheValid || !ranksCached) {
        logger.warn(`Competition Championship leaderboard cache miss or stale: ${cacheKey}`);
        await calculateCompetitionChampionship(period, start, end);

        const [recached, ranksRecached] = await Promise.all([
            redis.get(cacheKey),
            redis.get(ranksKey),
        ]);

        if (recached) {
            const parsed = JSON.parse(recached);
            leaderboard = parsed.leaderboard || [];
            if (parsed.periodEnd) {
                periodEnd = new Date(parsed.periodEnd);
            }
        }
        if (ranksRecached) {
            allRanks = JSON.parse(ranksRecached);
        }
    }

    // If leaderboard is empty or less than 10, fill with random users at score 0
    const LEADERBOARD_SIZE = 10;
    if (leaderboard.length < LEADERBOARD_SIZE) {
        const existingIds = leaderboard.map(s => s.id);
        if (userId) existingIds.push(userId); // Don't include current user in random fill

        const neededCount = LEADERBOARD_SIZE - leaderboard.length;
        const randomUsers = await prisma.user.findMany({
            where: {
                id: { notIn: existingIds },
            },
            select: {
                id: true,
                username: true,
                avatarUrl: true,
            },
            take: neededCount,
            orderBy: {
                createdAt: 'desc',
            },
        });

        // Add random users with rank 0 (displayed as "-") and score 0
        const fillerEntries: LeaderboardEntry[] = randomUsers.map((user) => ({
            id: user.id,
            username: user.username,
            avatarUrl: user.avatarUrl,
            score: 0,
            rank: 0, // Will display as "-" in frontend
        }));

        leaderboard = [...leaderboard, ...fillerEntries];
    }

    // Get user's own rank from cache (O(1) lookup!)
    let userRank: ChampionshipLeaderboardResponse['userRank'] = null;

    if (userId) {
        const userRankData = allRanks[userId];

        if (userRankData) {
            userRank = {
                id: userId,
                username: userRankData.username,
                avatarUrl: userRankData.avatarUrl,
                rank: userRankData.rank,
                score: userRankData.score,
            };
        } else {
            // User has no activity in this period, return with 0 score
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { username: true, avatarUrl: true },
            });

            if (user) {
                userRank = {
                    id: userId,
                    username: user.username,
                    avatarUrl: user.avatarUrl,
                    rank: 0, // Will display as "-" in frontend
                    score: 0,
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
 * Get top 3 champions for the month (preview for favorites page)
 * If leaderboard is empty, returns 3 random users with 0 score
 */
export async function getTopChampionsPreview(): Promise<LeaderboardEntry[]> {
    const response = await getCompetitionChampionshipLeaderboard('MONTHLY');
    const topChampions = response.leaderboard.slice(0, 3);

    // If we have enough champions, return them
    if (topChampions.length >= 3) {
        return topChampions;
    }

    // Fetch random users to fill the gaps
    const existingIds = topChampions.map(c => c.id);
    const neededCount = 3 - topChampions.length;

    const randomUsers = await prisma.user.findMany({
        where: {
            id: { notIn: existingIds },
        },
        select: {
            id: true,
            username: true,
            avatarUrl: true,
        },
        take: neededCount,
        orderBy: {
            createdAt: 'desc', // Show newer users first
        },
    });

    // Add random users with rank continuing from existing and score = 0
    const fillerEntries: LeaderboardEntry[] = randomUsers.map((user, index) => ({
        id: user.id,
        username: user.username,
        avatarUrl: user.avatarUrl,
        score: 0,
        rank: topChampions.length + index + 1,
    }));

    return [...topChampions, ...fillerEntries];
}
