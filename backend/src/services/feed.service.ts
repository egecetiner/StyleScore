import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import type { Poll, Media, PollType, Gender } from '@prisma/client';
import { decodeCursor, encodeCursor } from '../utils/helpers.js';

// Gender map for vote counts
type GenderVoteMap = {
    all: number;
    men: number;
    women: number;
    nonbinary: number;
    others: number;
};

// RATE_IT gender vote data
type RateItGenderData = {
    totalVotes: number;
    totalScore: number;
};

// COMPETITION gender vote data
type CompetitionGenderData = {
    first: number;
    second: number;
    third: number;
    fourth: number;
    count: number;
};

// Frontend-compatible vote structures for each poll type
type HotOrNotVotes = {
    all: number;
    hot: GenderVoteMap;
    not: GenderVoteMap;
};

type BestPieceVotes = {
    choice0: GenderVoteMap;  // Votes for first media
    choice1: GenderVoteMap;  // Votes for second media
    choice2: GenderVoteMap;  // Votes for third media
    choice3: GenderVoteMap;  // Votes for fourth media
};

type RateItVotes = {
    all: RateItGenderData;
    men: RateItGenderData;
    women: RateItGenderData;
    nonbinary: RateItGenderData;
    others: RateItGenderData;
};

type CompetitionVotes = {
    choice0: CompetitionGenderData;
    choice1: CompetitionGenderData;
    choice2: CompetitionGenderData;
    choice3: CompetitionGenderData;
};

type PollWithMedia = Poll & {
    media: Media[];
    creator: { id: string; username: string; avatarUrl: string | null }
};

interface FeedItem extends PollWithMedia {
    hasVoted?: boolean;
    votes?: HotOrNotVotes | BestPieceVotes | RateItVotes | CompetitionVotes;
}

interface FeedResult {
    items: FeedItem[];
    nextCursor: string | null;
    hasMore: boolean;
}

/**
 * Get blocked user IDs for a user (both directions)
 */
async function getBlockedUserIds(userId: string): Promise<Set<string>> {
    const blocks = await prisma.block.findMany({
        where: {
            OR: [
                { blockerId: userId },
                { blockedId: userId },
            ],
        },
        select: {
            blockerId: true,
            blockedId: true,
        },
    });

    const blockedIds = new Set<string>();
    for (const block of blocks) {
        if (block.blockerId === userId) {
            blockedIds.add(block.blockedId);
        } else {
            blockedIds.add(block.blockerId);
        }
    }
    return blockedIds;
}

/**
 * Get poll IDs that user has already voted on
 */
async function getVotedPollIds(userId: string): Promise<Set<string>> {
    const votes = await prisma.vote.findMany({
        where: { voterId: userId },
        select: { pollId: true },
    });
    return new Set(votes.map(v => v.pollId));
}

/**
 * Get recent voted poll IDs (limited for performance)
 * Only fetches the most recent N votes to avoid slow queries with heavy voters
 */
async function getRecentVotedPollIds(userId: string, limit: number): Promise<Set<string>> {
    const votes = await prisma.vote.findMany({
        where: { voterId: userId },
        select: { pollId: true },
        orderBy: { createdAt: 'desc' },
        take: limit,
    });
    return new Set(votes.map(v => v.pollId));
}

/**
 * Calculate vote statistics for a poll
 * Returns data in the exact format expected by frontend
 */
function calculateVotes(
    pollType: PollType,
    votes: Array<{ choice: unknown; voterGender: Gender }>
): HotOrNotVotes | BestPieceVotes | RateItVotes | CompetitionVotes {

    // Helper to convert backend gender to frontend key
    const genderKey = (gender: Gender): 'men' | 'women' | 'nonbinary' | 'others' => {
        switch (gender) {
            case 'MEN': return 'men';
            case 'WOMEN': return 'women';
            case 'NONBINARY': return 'nonbinary';
            case 'OTHER': return 'others';
            default: return 'others';
        }
    };

    // Initialize gender vote map
    const initGenderMap = (): GenderVoteMap => ({
        all: 0,
        men: 0,
        women: 0,
        nonbinary: 0,
        others: 0,
    });

    // Initialize RateIt gender data
    const initRateItData = (): RateItGenderData => ({
        totalVotes: 0,
        totalScore: 0,
    });

    // Initialize Competition gender data
    const initCompetitionData = (): CompetitionGenderData => ({
        first: 0,
        second: 0,
        third: 0,
        fourth: 0,
        count: 0,
    });

    switch (pollType) {
        case 'HOT_OR_NOT': {
            const hot = initGenderMap();
            const not = initGenderMap();

            for (const vote of votes) {
                const choice = vote.choice as { choice: 'HOT' | 'NOT' };
                const gKey = genderKey(vote.voterGender);

                if (choice.choice === 'HOT') {
                    hot.all++;
                    hot[gKey]++;
                } else {
                    not.all++;
                    not[gKey]++;
                }
            }

            return {
                all: votes.length,
                hot,
                not,
            };
        }

        case 'BEST_PIECE': {
            // For BEST_PIECE, choiceIndex is 0, 1, 2, or 3
            // Count votes for each choice (like HotOrNot counts hot/not)
            const choice0 = initGenderMap();
            const choice1 = initGenderMap();
            const choice2 = initGenderMap();
            const choice3 = initGenderMap();

            for (const vote of votes) {
                const choice = vote.choice as { choiceIndex: number };
                const gKey = genderKey(vote.voterGender);
                const choiceIdx = choice.choiceIndex;

                // Increment the appropriate choice counter
                const choices = [choice0, choice1, choice2, choice3];
                if (choiceIdx >= 0 && choiceIdx <= 3) {
                    choices[choiceIdx].all++;
                    choices[choiceIdx][gKey]++;
                }
            }

            return { choice0, choice1, choice2, choice3 };
        }

        case 'RATE_IT': {
            const all = initRateItData();
            const men = initRateItData();
            const women = initRateItData();
            const nonbinary = initRateItData();
            const others = initRateItData();

            for (const vote of votes) {
                const choice = vote.choice as { ratings: Array<{ mediaIndex: number; score: number }> };
                const gKey = genderKey(vote.voterGender);

                // Sum all scores from this vote
                let voteScore = 0;
                for (const rating of choice.ratings || []) {
                    voteScore += rating.score;
                }

                all.totalVotes++;
                all.totalScore += voteScore;

                // Add to gender-specific data
                const genderData = { men, women, nonbinary, others }[gKey];
                genderData.totalVotes++;
                genderData.totalScore += voteScore;
            }

            return { all, men, women, nonbinary, others };
        }

        case 'COMPETITION': {
            // Initialize data for each media choice
            const choice0 = initCompetitionData();
            const choice1 = initCompetitionData();
            const choice2 = initCompetitionData();
            const choice3 = initCompetitionData();

            const choices = [choice0, choice1, choice2, choice3];

            // Points for each rank: 1st place = 4 pts, 2nd = 3 pts, 3rd = 2 pts, 4th = 1 pt
            // We'll store these in the corresponding fields: first=4, second=3, third=2, fourth=1
            // But actually we want to count how many times it was ranked 1st, 2nd, etc.
            // Then calculate score on frontend: (first*4 + second*3 + third*2 + fourth*1)

            for (const vote of votes) {
                const choice = vote.choice as { rankings: number[] };
                // rankings is an array where index is rank (0=1st place) and value is mediaIndex
                // e.g. [2, 0, 1, 3] -> Media 2 is 1st, Media 0 is 2nd, etc.

                if (choice.rankings && Array.isArray(choice.rankings)) {
                    choice.rankings.forEach((mediaIndex, rank) => {
                        if (mediaIndex >= 0 && mediaIndex <= 3 && rank < 4) {
                            const mediaData = choices[mediaIndex];

                            // Increment total count for this media (it received a vote)
                            mediaData.count++;

                            // Increment specific rank count
                            if (rank === 0) mediaData.first++;
                            if (rank === 1) mediaData.second++;
                            if (rank === 2) mediaData.third++;
                            if (rank === 3) mediaData.fourth++;
                        }
                    });
                }
            }

            return { choice0, choice1, choice2, choice3 };
        }

        default:
            return {
                all: votes.length,
                hot: initGenderMap(),
                not: initGenderMap(),
            };
    }
}

/**
 * Get discover feed (chronological, newest first)
 * Filters out:
 * - User's own polls
 * - Blocked users' polls
 * - Already voted polls
 * 
 * OPTIMIZED: Parallel queries + limited vote fetch
 */
export async function getDiscoverFeed(
    userId?: string,
    cursor?: string,
    limit = 20,
    pollType?: PollType
): Promise<FeedResult> {
    // Decode cursor first (no DB call)
    let cursorDate: Date | undefined;
    if (cursor) {
        const decoded = decodeCursor<{ ts: number }>(cursor);
        if (decoded) {
            cursorDate = new Date(decoded.ts);
        }
    }

    // Get exclusion lists in PARALLEL if user is logged in
    let excludeCreatorIds: string[] = [];
    let excludePollIds: string[] = [];

    if (userId) {
        // Run both queries in parallel
        const [blockedIds, votedPollIds] = await Promise.all([
            getBlockedUserIds(userId),
            getRecentVotedPollIds(userId, 500), // Limit to recent 500 votes for performance
        ]);

        excludeCreatorIds = [userId, ...Array.from(blockedIds)];
        excludePollIds = Array.from(votedPollIds);
    }

    // Build where clause
    const whereClause: any = {
        status: 'ACTIVE',
        ...(pollType && { type: pollType }),
        ...(cursorDate && { createdAt: { lt: cursorDate } }),
    };

    // Add exclusions if user is logged in
    if (excludeCreatorIds.length > 0) {
        whereClause.creatorId = { notIn: excludeCreatorIds };
    }
    if (excludePollIds.length > 0) {
        whereClause.id = { notIn: excludePollIds };
    }

    const polls = await prisma.poll.findMany({
        where: whereClause,
        include: {
            media: { orderBy: { order: 'asc' } },
            creator: {
                select: { id: true, username: true, avatarUrl: true },
            },
            votes: {
                select: { choice: true, voterGender: true },
            },
        },
        orderBy: { createdAt: 'desc' }, // Newest first
        take: limit + 1,
    });

    const hasMore = polls.length > limit;
    const items = hasMore ? polls.slice(0, -1) : polls;

    // Map to feed items with vote statistics in frontend-compatible format
    const feedItems: FeedItem[] = items.map((poll) => {
        const votes = calculateVotes(poll.type, poll.votes);
        // Remove raw votes array from response to reduce payload size
        const { votes: _rawVotes, ...pollWithoutRawVotes } = poll;
        return {
            ...pollWithoutRawVotes,
            hasVoted: false,
            votes,
        };
    });

    // Generate next cursor based on timestamp
    let nextCursor: string | null = null;
    if (hasMore && feedItems.length > 0) {
        const lastItem = feedItems[feedItems.length - 1];
        nextCursor = encodeCursor({ ts: lastItem.createdAt.getTime() });
    }

    return { items: feedItems, nextCursor, hasMore };
}

// ============ BLOCK MANAGEMENT ============

/**
 * Block a user
 */
export async function blockUser(blockerId: string, blockedId: string): Promise<void> {
    // Can't block yourself
    if (blockerId === blockedId) {
        throw new Error('Cannot block yourself');
    }

    await prisma.$transaction(async (tx) => {
        // Create block
        await tx.block.upsert({
            where: {
                blockerId_blockedId: { blockerId, blockedId },
            },
            create: { blockerId, blockedId },
            update: {},
        });

        // Remove any existing follow relationships
        await tx.follow.deleteMany({
            where: {
                OR: [
                    { followerId: blockerId, followingId: blockedId },
                    { followerId: blockedId, followingId: blockerId },
                ],
            },
        });
    });

    // Clear cached feeds for both users
    await Promise.all([
        redis.del(RedisKeys.userFollowingFeed(blockerId)),
        redis.del(RedisKeys.userFollowingFeed(blockedId)),
    ]);
}

/**
 * Unblock a user
 */
export async function unblockUser(blockerId: string, blockedId: string): Promise<void> {
    await prisma.block.deleteMany({
        where: { blockerId, blockedId },
    });
}

/**
 * Check if user is blocked
 */
export async function isBlocked(userId: string, targetId: string): Promise<boolean> {
    const block = await prisma.block.findFirst({
        where: {
            OR: [
                { blockerId: userId, blockedId: targetId },
                { blockerId: targetId, blockedId: userId },
            ],
        },
    });
    return !!block;
}

/**
 * Get blocked users list
 */
export async function getBlockedUsers(userId: string): Promise<{ id: string; username: string; avatarUrl: string | null }[]> {
    const blocks = await prisma.block.findMany({
        where: { blockerId: userId },
        select: { blockedId: true },
    });

    const blockedIds = blocks.map(b => b.blockedId);
    if (blockedIds.length === 0) return [];

    const users = await prisma.user.findMany({
        where: { id: { in: blockedIds } },
        select: { id: true, username: true, avatarUrl: true },
    });

    return users;
}
