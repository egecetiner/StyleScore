import { useMutation, useQueryClient, InfiniteData } from '@tanstack/react-query';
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
                queryClient.setQueryData<InfiniteData<FeedResult>>(
                    [...queryKeys.polls.feed(), 'discover', undefined],
                    (old) => {
                        if (!old) return old;
                        return {
                            ...old,
                            pages: old.pages.map(page => ({
                                ...page,
                                data: page.data.map(item =>
                                    item.id === variables.pollId
                                        ? { ...item, hasVoted: true }
                                        : item
                                ),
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
