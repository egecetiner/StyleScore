import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './index';
import {
    getDiscoverFeed,
    FeedItem,
} from '../client';
import { Poll, PollType } from '@/utils/types';
import { useMemo } from 'react';

// Cache for transformed polls to avoid re-creating objects
const transformedPollsCache = new Map<string, Poll>();

// Transform feed item to frontend Poll type (with caching)
export const transformFeedItemToPoll = (item: FeedItem): Poll => {
    // Check cache first
    const cached = transformedPollsCache.get(item.id);
    if (cached && cached.createdAt === item.createdAt) {
        return cached;
    }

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

    let poll: Poll;

    switch (item.type) {
        case 'HOT_OR_NOT':
            poll = {
                ...basePoll,
                pollType: PollType.HotOrNot,
                title: item.title || '',
                votes: { all: item.voteCount, hot: {}, not: {} },
            } as Poll;
            break;
        case 'BEST_PIECE':
            poll = {
                ...basePoll,
                pollType: PollType.BestPiece,
                title: item.title || '',
                votes: { all: item.voteCount, first: {}, second: {}, third: {}, fourth: {} },
            } as Poll;
            break;
        case 'RATE_IT':
            poll = {
                ...basePoll,
                pollType: PollType.RateIt,
                title: item.title || '',
                votes: { all: { totalVotes: item.voteCount, totalScore: 0 } },
            } as Poll;
            break;
        case 'COMPETITION':
            poll = {
                ...basePoll,
                pollType: PollType.Competition,
                isReady: item.isReady,
                participants: item.participants,
                votes: {
                    all: { first: 0, second: 0, third: 0, fourth: 0, total: item.voteCount, count: item.voteCount }
                },
            } as Poll;
            break;
        default:
            poll = {
                ...basePoll,
                pollType: PollType.HotOrNot,
                title: item.title || '',
                votes: { all: item.voteCount, hot: {}, not: {} },
            } as Poll;
    }

    // Cache the transformed poll
    transformedPollsCache.set(item.id, poll);
    
    // Limit cache size to prevent memory bloat
    if (transformedPollsCache.size > 200) {
        const firstKey = transformedPollsCache.keys().next().value;
        if (firstKey) transformedPollsCache.delete(firstKey);
    }

    return poll;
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
        staleTime: 60 * 1000, // 1 minute
        gcTime: 5 * 60 * 1000, // 5 minutes
        // Limit pages in memory to prevent memory bloat
        maxPages: 5,
    });
}

/**
 * Helper to get all feed items from infinite query data
 * Memoized to prevent unnecessary re-computations
 */
export function getAllFeedItemsFromInfiniteData(
    data: ReturnType<typeof useDiscoverFeed>['data']
): Poll[] {
    if (!data?.pages) return [];
    return data.pages.flatMap(page => page.data.map(transformFeedItemToPoll));
}

/**
 * Hook that returns memoized feed items
 * Uses page count as dependency to prevent unnecessary re-computations
 */
export function useFeedItems(data: ReturnType<typeof useDiscoverFeed>['data']): Poll[] {
    const pageCount = data?.pages?.length ?? 0;
    const lastPageItemCount = data?.pages?.[pageCount - 1]?.data?.length ?? 0;
    
    return useMemo(() => {
        if (!data?.pages) return [];
        return data.pages.flatMap(page => page.data.map(transformFeedItemToPoll));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pageCount, lastPageItemCount]);
}

/**
 * Clear the transform cache (call on logout or when needed)
 */
export function clearFeedCache() {
    transformedPollsCache.clear();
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
