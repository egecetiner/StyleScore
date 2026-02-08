import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import { useCallback } from 'react';
import {
    getDiscoverFeed,
    FeedItem,
} from '../client';
import { Poll, PollType } from '@/utils/types';
import { useMemo } from 'react';

// Transform feed item to frontend Poll type
export const transformFeedItemToPoll = (item: FeedItem): Poll => {
    const medias = item.media.map(m => ({
        id: m.id, // Unique media ID for video player control
        uri: m.url,
        type: m.type.toLowerCase() as 'image' | 'video',
        order: m.order, // Database order - true position in original media list
        userId: m.userId || undefined,
        goProfileAllowed: m.goProfileAllowed ?? true,
        hasLeft: m.hasLeft ?? false,
        thumbnailUrl: m.thumbnailUrl,
    }));

    const basePoll = {
        id: item.id as any,
        medias,
        createdAt: item.createdAt,
        commentsAllowed: item.commentsAllowed,
        goProfileAllowed: item.goProfileAllowed,
        comments: [],
        creatorId: item.creatorId as any,
        hasVoted: item.hasVoted,
        votedChoice: item.votedChoice, // Preserve vote choice for state restoration
        creator: item.creator,
        commentCount: item.commentCount,
    };

    // Use votes from backend directly - backend now returns frontend-compatible format
    switch (item.type) {
        case 'HOT_OR_NOT':
            return {
                ...basePoll,
                pollType: PollType.HotOrNot,
                title: item.title || '',
                votes: item.votes,
            } as Poll;
        case 'BEST_PIECE':
            return {
                ...basePoll,
                pollType: PollType.BestPiece,
                title: item.title || '',
                votes: item.votes,
            } as Poll;
        case 'RATE_IT':
            return {
                ...basePoll,
                pollType: PollType.RateIt,
                title: item.title || '',
                votes: item.votes,
            } as Poll;
        case 'COMPETITION':
            return {
                ...basePoll,
                pollType: PollType.Competition,
                // status determines if competition is ready (ACTIVE = ready, ACCUMULATING = not ready)
                isReady: item.status === 'ACTIVE',
                votes: item.votes,
            } as Poll;
        default:
            return {
                ...basePoll,
                pollType: PollType.HotOrNot,
                title: item.title || '',
                votes: item.votes,
            } as Poll;
    }
};

/**
 * Hook to fetch discover feed with infinite scrolling
 * Shows newest polls first, excluding user's own, blocked users', and already voted polls
 * Supports filtering by poll types and creator genders
 */
export function useDiscoverFeed(
    pollTypes?: string[],
    creatorGenders?: string[],
    pageSize = 10
) {
    return useInfiniteQuery({
        queryKey: [...queryKeys.polls.feed(), 'discover', pollTypes, creatorGenders],
        queryFn: async ({ pageParam }) => {
            return getDiscoverFeed(pageParam, pageSize, pollTypes, creatorGenders);
        },
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
        staleTime: 30 * 1000, // 30 seconds
        gcTime: 60 * 1000, // 1 minute - aggressively clean up
        maxPages: 5, // Limit memory: keep only last 5 pages (~50 polls) in cache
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
    }, [data]);
}

/**
 * Hook to invalidate discover feed cache
 */
export function useInvalidateFeed() {
    const queryClient = useQueryClient();

    const removePollFromFeed = useCallback((pollId: string | number) => {
        // Get all discover feed query keys
        const queryKey = [...queryKeys.polls.feed(), 'discover'];

        // Update all matching queries to remove the poll
        queryClient.setQueriesData({ queryKey }, (oldData: any) => {
            if (!oldData?.pages) return oldData;

            return {
                ...oldData,
                pages: oldData.pages.map((page: any) => ({
                    ...page,
                    data: page.data.filter((item: any) =>
                        String(item.id) !== String(pollId)
                    ),
                })),
            };
        });
    }, [queryClient]);

    return {
        invalidateDiscoverFeed: () => {
            queryClient.invalidateQueries({ queryKey: [...queryKeys.polls.feed(), 'discover'] });
        },
        invalidateAllFeeds: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.feed() });
        },
        removePollFromFeed,
    };
}

/**
 * Hook to properly reset discover feed (full refresh from first page)
 * This clears all cached pages and refetches from the beginning
 */
export function useRefreshFeed() {
    const queryClient = useQueryClient();

    return useCallback(async () => {
        // Reset the query to clear all pages and refetch from the beginning
        await queryClient.resetQueries({
            queryKey: [...queryKeys.polls.feed(), 'discover'],
        });
    }, [queryClient]);
}
