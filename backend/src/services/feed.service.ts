import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import type { Poll, Media, PollType, Gender } from '@prisma/client';
import { decodeCursor, encodeCursor } from '../utils/helpers.js';
import { getErrorText, getUserLanguage } from '../utils/error-i18n.js';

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

// COMPETITION per-media vote data (total points per gender)
// Similar to GenderVoteMap but values are accumulated points, not vote counts
type CompetitionMediaData = {
    all: number;
    men: number;
    women: number;
    nonbinary: number;
    others: number;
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
    // Each choice (media) tracks total accumulated points per gender
    choice0: CompetitionMediaData;  // Total points for media 0
    choice1: CompetitionMediaData;  // Total points for media 1
    choice2: CompetitionMediaData;  // Total points for media 2
    choice3: CompetitionMediaData;  // Total points for media 3
    count: number;  // Total number of votes
    countByGender: GenderVoteMap;  // Number of votes per gender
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
export function calculateVotes(
    pollType: PollType,
    votes: Array<{ choice: unknown; voterGender: Gender; weight?: number }>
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

    // Initialize Competition media data
    const initCompetitionMediaData = (): CompetitionMediaData => ({
        all: 0,
        men: 0,
        women: 0,
        nonbinary: 0,
        others: 0,
    });

    switch (pollType) {
        case 'HOT_OR_NOT': {
            const hot = initGenderMap();
            const not = initGenderMap();

            for (const vote of votes) {
                const weight = vote.weight ?? 1;
                if (weight === 0) continue; // Skip weight 0 votes

                const choice = vote.choice as { choice: 'HOT' | 'NOT' };
                const gKey = genderKey(vote.voterGender);

                if (choice.choice === 'HOT') {
                    hot.all += weight;
                    hot[gKey] += weight;
                } else {
                    not.all += weight;
                    not[gKey] += weight;
                }
            }

            return {
                all: hot.all + not.all,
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
                const weight = vote.weight ?? 1;
                if (weight === 0) continue; // Skip weight 0 votes

                const choice = vote.choice as { choiceIndex: number };
                const gKey = genderKey(vote.voterGender);
                const choiceIdx = choice.choiceIndex;

                // Increment the appropriate choice counter
                const choices = [choice0, choice1, choice2, choice3];
                if (choiceIdx >= 0 && choiceIdx <= 3) {
                    choices[choiceIdx].all += weight;
                    choices[choiceIdx][gKey] += weight;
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
                const weight = vote.weight ?? 1;
                if (weight === 0) continue; // Skip weight 0 votes

                const choice = vote.choice as { rating?: number; ratings?: Array<{ mediaIndex: number; score: number }> };
                const gKey = genderKey(vote.voterGender);

                // Handle both new { rating } format and legacy { ratings: [...] } format
                let voteScore = 0;
                if (typeof choice.rating === 'number') {
                    // New format: { rating: number }
                    voteScore = choice.rating;
                } else if (choice.ratings && Array.isArray(choice.ratings)) {
                    // Legacy format: { ratings: [{ mediaIndex, score }] }
                    for (const rating of choice.ratings) {
                        voteScore += rating.score;
                    }
                }

                all.totalVotes += weight;
                all.totalScore += voteScore * weight;

                // Add to gender-specific data
                const genderData = { men, women, nonbinary, others }[gKey];
                genderData.totalVotes += weight;
                genderData.totalScore += voteScore * weight;
            }

            return { all, men, women, nonbinary, others };
        }

        case 'COMPETITION': {
            // Points for each rank: 1st=10, 2nd=6, 3rd=3, 4th=0
            const RANK_POINTS = [10, 6, 3, 0];

            // Initialize per-media accumulated points
            const initMediaData = (): CompetitionMediaData => ({
                all: 0,
                men: 0,
                women: 0,
                nonbinary: 0,
                others: 0,
            });

            const choice0 = initMediaData();
            const choice1 = initMediaData();
            const choice2 = initMediaData();
            const choice3 = initMediaData();
            const choices = [choice0, choice1, choice2, choice3];
            let totalVoteCount = 0;

            // Track vote counts per gender
            const countByGender = initGenderMap();

            for (const vote of votes) {
                const weight = vote.weight ?? 1;
                if (weight === 0) continue; // Skip weight 0 votes

                const choice = vote.choice as { rankings: number[] };
                const gKey = genderKey(vote.voterGender);
                totalVoteCount += weight;

                // Increment gender-specific vote count
                countByGender.all += weight;
                countByGender[gKey] += weight;

                // rankings is an array where index is rank (0=1st place) and value is mediaIndex
                // e.g. [2, 0, 1, 3] -> Media 2 is 1st (10pts), Media 0 is 2nd (6pts), etc.
                if (choice.rankings && Array.isArray(choice.rankings)) {
                    choice.rankings.forEach((mediaIndex, rank) => {
                        if (mediaIndex >= 0 && mediaIndex <= 3 && rank < 4) {
                            const points = RANK_POINTS[rank] * weight;
                            // Add points to this media's total
                            choices[mediaIndex].all += points;
                            choices[mediaIndex][gKey] += points;
                        }
                    });
                }
            }

            return { choice0, choice1, choice2, choice3, count: totalVoteCount, countByGender };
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
 * Supports filtering by:
 * - creatorGenders: Array of creator genders (Competition polls are EXEMPT from this filter)
 * - pollTypes: Array of poll types to include
 * 
 * OPTIMIZED: Parallel queries + limited vote fetch
 */
export async function getDiscoverFeed(
    userId?: string,
    cursor?: string,
    limit = 20,
    pollType?: PollType,
    creatorGenders?: Gender[],
    pollTypes?: PollType[]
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
        // Run queries in parallel
        const [blockedIds, votedPollIds, participatingCompetitions] = await Promise.all([
            getBlockedUserIds(userId),
            getRecentVotedPollIds(userId, 500), // Limit to recent 500 votes for performance
            // Get competition polls where user is/was a participant (including left ones)
            prisma.competitionEntry.findMany({
                where: { userId },  // Include both hasLeft: true and false
                select: { pollId: true },
            }),
        ]);

        excludeCreatorIds = [userId, ...Array.from(blockedIds)];
        // Merge voted polls with participating competition polls
        const participatingPollIds = participatingCompetitions.map(e => e.pollId);
        excludePollIds = [...Array.from(votedPollIds), ...participatingPollIds];
    }

    // Build where clause
    const whereClause: any = {
        status: 'ACTIVE',
        ...(cursorDate && { createdAt: { lt: cursorDate } }),
    };

    // Poll type filter (single or array)
    if (pollTypes && pollTypes.length > 0) {
        whereClause.type = { in: pollTypes };
    } else if (pollType) {
        whereClause.type = pollType;
    }

    // Creator gender filter - Competition polls are EXEMPT
    // We need to use OR logic: either match gender OR be a Competition poll
    if (creatorGenders && creatorGenders.length > 0) {
        whereClause.OR = [
            // Non-competition polls must match the gender filter
            {
                type: { not: 'COMPETITION' },
                creator: {
                    gender: { in: creatorGenders },
                },
            },
            // Competition polls are always included (exempt from gender filter)
            {
                type: 'COMPETITION',
            },
        ];
    }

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
                select: { id: true, username: true, avatarUrl: true, gender: true },
            },
            votes: {
                select: { choice: true, voterGender: true, weight: true },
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

        // For COMPETITION polls, shuffle media order randomly for fair voting
        // Vote counting uses original media indices via 'order' field (from DB)
        let processedMedia = poll.media;
        if (poll.type === 'COMPETITION') {
            // Media already has 'order' field from DB, just shuffle
            const mediaToShuffle = [...poll.media];
            // Simple Fisher-Yates shuffle
            for (let i = mediaToShuffle.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [mediaToShuffle[i], mediaToShuffle[j]] = [mediaToShuffle[j], mediaToShuffle[i]];
            }
            processedMedia = mediaToShuffle;
        }

        return {
            ...pollWithoutRawVotes,
            media: processedMedia,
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
        const lang = await getUserLanguage(blockerId);
        throw new Error(getErrorText(lang, 'cannotBlockSelf'));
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

        // Check existing follow relationships before deleting
        const blockerFollowsBlocked = await tx.follow.findUnique({
            where: {
                followerId_followingId: { followerId: blockerId, followingId: blockedId },
            },
        });
        const blockedFollowsBlocker = await tx.follow.findUnique({
            where: {
                followerId_followingId: { followerId: blockedId, followingId: blockerId },
            },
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

        // Update follow counts if blocker was following blocked
        if (blockerFollowsBlocked) {
            await tx.user.update({
                where: { id: blockerId },
                data: { followingCount: { decrement: 1 } },
            });
            await tx.user.update({
                where: { id: blockedId },
                data: { followersCount: { decrement: 1 } },
            });
        }

        // Update follow counts if blocked was following blocker
        if (blockedFollowsBlocker) {
            await tx.user.update({
                where: { id: blockedId },
                data: { followingCount: { decrement: 1 } },
            });
            await tx.user.update({
                where: { id: blockerId },
                data: { followersCount: { decrement: 1 } },
            });
        }

        // Hard delete conversation between the two users
        // Conversation uses normalized participant order (smaller ID first)
        const [participantA, participantB] = [blockerId, blockedId].sort();

        // First delete all messages in the conversation
        await tx.message.deleteMany({
            where: {
                OR: [
                    { senderId: blockerId, receiverId: blockedId },
                    { senderId: blockedId, receiverId: blockerId },
                ],
            },
        });

        // Then delete the conversation
        await tx.conversation.deleteMany({
            where: {
                participantA,
                participantB,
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
 * Check if viewer is blocked BY the target (one-way check)
 * Used for profile viewing - you can view someone you blocked, but not someone who blocked you
 */
export async function isBlockedBy(viewerId: string, targetId: string): Promise<boolean> {
    const block = await prisma.block.findFirst({
        where: {
            blockerId: targetId,
            blockedId: viewerId,
        },
    });
    return !!block;
}

/**
 * Get blocked users list
 */
export async function getBlockedUsers(userId: string): Promise<{ id: string; username: string; avatarUrl: string | null; bio: string | null }[]> {
    const blocks = await prisma.block.findMany({
        where: { blockerId: userId },
        select: { blockedId: true },
    });

    const blockedIds = blocks.map(b => b.blockedId);
    if (blockedIds.length === 0) return [];

    const users = await prisma.user.findMany({
        where: { id: { in: blockedIds } },
        select: { id: true, username: true, avatarUrl: true, bio: true },
    });

    return users;
}
