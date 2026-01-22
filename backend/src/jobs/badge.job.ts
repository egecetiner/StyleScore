import { Job } from 'bullmq';
import { prisma } from '../config/database.js';
import { logger } from '../utils/logger.js';
import type { BadgeTimeframe, BadgeCategory } from '@prisma/client';

interface BadgeJobData {
    timeframe: BadgeTimeframe;
}

export async function badgeProcessor(job: Job<BadgeJobData>): Promise<void> {
    const { timeframe } = job.data;
    const log = logger.child({ jobId: job.id, timeframe });

    log.info('Starting badge calculation');

    const { start, end } = getTimeframePeriod(timeframe);

    // Calculate top voters (STYLIST badge)
    await calculateAndAwardBadges(
        'STYLIST',
        timeframe,
        start,
        end,
        getTopVoters
    );

    // Calculate most voted polls (CHAMPION badge)
    await calculateAndAwardBadges(
        'CHAMPION',
        timeframe,
        start,
        end,
        getTopVotedUsers
    );

    // Calculate best average ratings (STYLE badge)
    await calculateAndAwardBadges(
        'STYLE',
        timeframe,
        start,
        end,
        getTopRatedUsers
    );

    log.info('Badge calculation completed');
}

async function calculateAndAwardBadges(
    category: BadgeCategory,
    timeframe: BadgeTimeframe,
    start: Date,
    end: Date,
    getUsersFn: (start: Date, end: Date, limit: number) => Promise<string[]>
): Promise<void> {
    // Get top 3 users
    const topUsers = await getUsersFn(start, end, 3);

    for (let i = 0; i < topUsers.length; i++) {
        const userId = topUsers[i];
        const rank = i + 1;

        // Check if badge already exists for this period
        const existingBadge = await prisma.badge.findFirst({
            where: {
                userId,
                category,
                timeframe,
                periodStart: start,
                periodEnd: end,
            },
        });

        if (!existingBadge) {
            // Create badge
            await prisma.badge.create({
                data: {
                    userId,
                    category,
                    timeframe,
                    rank,
                    periodStart: start,
                    periodEnd: end,
                },
            });

            // Create notification
            await prisma.notification.create({
                data: {
                    userId,
                    type: 'BADGE_EARNED',
                    title: 'Badge Earned! 🏆',
                    body: `You earned the ${timeframe.toLowerCase()} ${category.toLowerCase()} badge (Rank #${rank})!`,
                    data: { category, timeframe, rank },
                },
            });

            logger.info({ userId, category, timeframe, rank }, 'Badge awarded');
        }
    }
}

function getTimeframePeriod(timeframe: BadgeTimeframe): { start: Date; end: Date } {
    const now = new Date();
    let start: Date;
    let end: Date;

    switch (timeframe) {
        case 'DAILY':
            start = new Date(now);
            start.setDate(start.getDate() - 1);
            start.setHours(0, 0, 0, 0);
            end = new Date(start);
            end.setHours(23, 59, 59, 999);
            break;

        case 'WEEKLY':
            // Last week (Sunday to Saturday)
            start = new Date(now);
            start.setDate(start.getDate() - start.getDay() - 7);
            start.setHours(0, 0, 0, 0);
            end = new Date(start);
            end.setDate(end.getDate() + 6);
            end.setHours(23, 59, 59, 999);
            break;

        case 'MONTHLY':
            start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
            break;
    }

    return { start, end };
}

async function getTopVoters(start: Date, end: Date, limit: number): Promise<string[]> {
    const result = await prisma.vote.groupBy({
        by: ['voterId'],
        where: {
            createdAt: { gte: start, lte: end },
        },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: limit,
    });

    return result.map((r) => r.voterId);
}

async function getTopVotedUsers(start: Date, end: Date, limit: number): Promise<string[]> {
    // Get users whose polls received the most votes
    const result = await prisma.vote.groupBy({
        by: ['pollId'],
        where: {
            createdAt: { gte: start, lte: end },
        },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: limit * 2, // Get more to account for same user having multiple polls
    });

    // Get unique poll creators
    const pollIds = result.map((r) => r.pollId);
    const polls = await prisma.poll.findMany({
        where: { id: { in: pollIds } },
        select: { id: true, creatorId: true },
    });

    const pollCreatorMap = new Map(polls.map((p) => [p.id, p.creatorId]));
    const seenUsers = new Set<string>();
    const topUsers: string[] = [];

    for (const r of result) {
        const creatorId = pollCreatorMap.get(r.pollId);
        if (creatorId && !seenUsers.has(creatorId)) {
            seenUsers.add(creatorId);
            topUsers.push(creatorId);
            if (topUsers.length >= limit) break;
        }
    }

    return topUsers;
}

async function getTopRatedUsers(start: Date, end: Date, limit: number): Promise<string[]> {
    // For RATE_IT polls, get users with highest average ratings
    // This is a simplified version - in production, you'd calculate actual ratings
    const polls = await prisma.poll.findMany({
        where: {
            type: 'RATE_IT',
            createdAt: { gte: start, lte: end },
        },
        select: {
            creatorId: true,
            voteCount: true,
            popularityScore: true,
        },
        orderBy: { popularityScore: 'desc' },
        take: limit,
    });

    return polls.map((p) => p.creatorId);
}
