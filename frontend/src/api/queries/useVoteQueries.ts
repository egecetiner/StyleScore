import { useMutation, useQueryClient, InfiniteData } from '@tanstack/react-query';
import { useCallback } from 'react';
import { queryKeys } from './queryKeys';
import { castVote, VoteParams, FeedResult } from '../client';

/**
 * Hook to cast a vote on a poll
 * After voting, the poll stays in feed with hasVoted=true until next fetch
 */
export function useCastVote() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: VoteParams) => castVote(data),
        onMutate: async (variables) => {
            // Cancel any outgoing refetches to avoid overwriting optimistic update
            await queryClient.cancelQueries({ queryKey: queryKeys.polls.feed() });

            // Snapshot the previous value
            const previousFeedData = queryClient.getQueryData<InfiniteData<FeedResult>>(
                [...queryKeys.polls.feed(), 'discover', undefined]
            );

            // Optimistically update the feed to mark poll as voted
            if (previousFeedData) {
                console.log('[useCastVote] Optimistic update for pollId:', variables.pollId);
                queryClient.setQueryData<InfiniteData<FeedResult>>(
                    [...queryKeys.polls.feed(), 'discover', undefined],
                    (old) => {
                        if (!old) return old;
                        return {
                            ...old,
                            pages: old.pages.map((page, pageIndex) => ({
                                ...page,
                                data: page.data.map((item, itemIndex) => {
                                    if (item.id === variables.pollId) {
                                        console.log(`[useCastVote] Marking item as voted - page:${pageIndex} index:${itemIndex} id:${item.id}`);
                                        return { ...item, hasVoted: true, votedChoice: variables.choice };
                                    }
                                    return item;
                                }),
                            })),
                        };
                    }
                );
            }

            return { previousFeedData, pollId: variables.pollId };
        },
        onSuccess: (_, variables, context) => {
            // Invalidate the specific poll to get updated vote count
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.byId(variables.pollId) });
            // Invalidate voted polls cache so votes tab updates
            queryClient.invalidateQueries({
                queryKey: ['polls', 'voted'],
                refetchType: 'none' // Don't refetch immediately, just mark as stale
            });
            // Don't invalidate feed - let the optimistic update stand until next natural fetch
        },
        onError: (error, variables, context) => {
            // Rollback on error
            if (context?.previousFeedData) {
                queryClient.setQueryData(
                    [...queryKeys.polls.feed(), 'discover', undefined],
                    context.previousFeedData
                );
            }
            console.error('Vote failed:', error);
        },
    });
}

/**
 * Hook to check if user has already voted on a poll
 * This uses the poll query which includes hasVoted
 */
export function useHasVoted(pollId: string) {
    const queryClient = useQueryClient();

    // Get from cache if available
    const pollData = queryClient.getQueryData<{ hasVoted?: boolean }>(
        queryKeys.polls.byId(pollId)
    );

    return pollData?.hasVoted ?? false;
}

/**
 * Hook to update vote cache when a poll component casts a vote directly
 * This allows vote state to persist across list item remounts
 */
export function useUpdateVoteCache() {
    const queryClient = useQueryClient();

    return useCallback((pollId: string, votedChoice: any) => {
        console.log('[useUpdateVoteCache] Updating cache for pollId:', pollId, 'choice:', votedChoice);
        // Update discover feed cache
        queryClient.setQueryData<InfiniteData<FeedResult>>(
            [...queryKeys.polls.feed(), 'discover', undefined],
            (old) => {
                if (!old) {
                    console.log('[useUpdateVoteCache] No old cache data');
                    return old;
                }
                console.log('[useUpdateVoteCache] Cache has', old.pages.length, 'pages');
                return {
                    ...old,
                    pages: old.pages.map((page, pageIndex) => ({
                        ...page,
                        data: page.data.map((item, itemIndex) => {
                            if (item.id === pollId) {
                                console.log(`[useUpdateVoteCache] Marking item as voted - page:${pageIndex} index:${itemIndex} id:${item.id}`);
                                return { ...item, hasVoted: true, votedChoice };
                            }
                            return item;
                        }),
                    })),
                };
            }
        );
    }, [queryClient]);
}
