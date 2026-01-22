import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './index';
import {
    getDiscoverFeed,
    FeedItem,
} from '../client';
import { Poll, PollType } from '@/utils/types';

// Transform feed item to frontend Poll type
export const transformFeedItemToPoll = (item: FeedItem): Poll => {
    const medias = item.media.map(m => ({
        uri: m.url,
        type: m.type.toLowerCase() as 'image' | 'video',
        userId: m.userId || undefined,
    }));

    const basePoll = {
        id: item.id as any,
        medias,
        createdAt: item.createdAt,
        commentsAllowed: item.commentsAllowed,
        messagesAllowed: item.messagesAllowed,
        messageCount: item.messageCount,
        comments: [],
        creatorId: item.creatorId as any,
        hasVoted: item.hasVoted,
        creator: item.creator,
    };

    switch (item.type) {
        case 'HOT_OR_NOT':
            return {
                ...basePoll,
                pollType: PollType.HotOrNot,
                title: item.title || '',
                votes: { all: item.voteCount, hot: {}, not: {} },
            } as Poll;
        case 'BEST_PIECE':
            return {
                ...basePoll,
                pollType: PollType.BestPiece,
                title: item.title || '',
                votes: { all: item.voteCount, first: {}, second: {}, third: {}, fourth: {} },
            } as Poll;
        case 'RATE_IT':
            return {
                ...basePoll,
                pollType: PollType.RateIt,
                title: item.title || '',
                votes: { all: { totalVotes: item.voteCount, totalScore: 0 } },
            } as Poll;
        case 'COMPETITION':
            return {
                ...basePoll,
                pollType: PollType.Competition,
                isReady: item.isReady,
                participants: item.participants,
                votes: {
                    all: { first: 0, second: 0, third: 0, fourth: 0, total: item.voteCount, count: item.voteCount }
                },
            } as Poll;
        default:
            return {
                ...basePoll,
                pollType: PollType.HotOrNot,
                title: item.title || '',
                votes: { all: item.voteCount, hot: {}, not: {} },
            } as Poll;
    }
};

/**
 * Hook to fetch discover feed with infinite scrolling
 * Shows newest polls first, excluding user's own, blocked users', and already voted polls
 */
export function useDiscoverFeed(pollType?: string, pageSize = 20) {
    return useInfiniteQuery({
        queryKey: [...queryKeys.polls.feed(), 'discover', pollType],
        queryFn: async ({ pageParam }) => {
            return getDiscoverFeed(pageParam, pageSize, pollType);
        },
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
        staleTime: 30 * 1000, // 30 seconds - feed should be fresh
        gcTime: 5 * 60 * 1000, // 5 minutes
    });
}

/**
 * Helper to get all feed items from infinite query data
 */
export function getAllFeedItemsFromInfiniteData(
    data: ReturnType<typeof useDiscoverFeed>['data']
): Poll[] {
    if (!data?.pages) return [];
    return data.pages.flatMap(page => page.data.map(transformFeedItemToPoll));
}

/**
 * Hook to invalidate discover feed cache
 */
export function useInvalidateFeed() {
    const queryClient = useQueryClient();

    return {
        invalidateDiscoverFeed: () => {
            queryClient.invalidateQueries({ queryKey: [...queryKeys.polls.feed(), 'discover'] });
        },
        invalidateAllFeeds: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.feed() });
        },
    };
}
