import { useMutation, useQueryClient, InfiniteData } from '@tanstack/react-query';
import { useCallback } from 'react';
import { queryKeys } from './queryKeys';
import { castVote, VoteParams, FeedResult } from '../client';
import { useAuthContext } from '@/context/AuthContext';

/**
 * Hook to cast a vote on a poll
 * After voting, the poll stays in feed with hasVoted=true until next fetch
 */
export function useCastVote() {
    const queryClient = useQueryClient();
    const { userData } = useAuthContext();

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
                            pages: old.pages.map((page, pageIndex) => ({
                                ...page,
                                data: page.data.map((item, itemIndex) => {
                                    if (item.id === variables.pollId) {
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
            // Invalidate voted polls cache with correct query key so votes tab updates
            if (userData?.id) {
                queryClient.invalidateQueries({
                    queryKey: queryKeys.polls.votedByUser(userData.id),
                    refetchType: 'none' // Don't refetch immediately, just mark as stale
                });
            }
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

            // Check if poll was deleted or is not active
            const errorMessage = error instanceof Error ? error.message : String(error);
            const isPollUnavailable =
                errorMessage.includes('Poll not found') ||
                errorMessage.includes('Poll is not active') ||
                errorMessage.includes('not found');

            if (isPollUnavailable && context?.pollId) {
                // Remove the unavailable poll from feed cache
                queryClient.setQueriesData<InfiniteData<FeedResult>>(
                    { queryKey: [...queryKeys.polls.feed(), 'discover'] },
                    (old) => {
                        if (!old) return old;
                        return {
                            ...old,
                            pages: old.pages.map((page) => ({
                                ...page,
                                data: page.data.filter((item) => String(item.id) !== String(context.pollId)),
                            })),
                        };
                    }
                );
                // Also remove from poll cache
                queryClient.removeQueries({ queryKey: queryKeys.polls.byId(context.pollId) });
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
 * 
 * @param pollId - The poll ID
 * @param votedChoice - The choice that was voted for
 * @param updatedVotes - The updated votes object (with optimistic update already applied)
 * @param isOtherProfile - Whether the vote is from another user's profile (weight=0)
 */
export function useUpdateVoteCache() {
    const queryClient = useQueryClient();

    return useCallback((pollId: string, votedChoice: any, updatedVotes?: any, isOtherProfile?: boolean) => {
        // Update discover feed cache - match all variations (with/without filters)
        // Only update votes if we're on home feed (isOtherProfile=false) and votes are provided
        queryClient.setQueriesData<InfiniteData<FeedResult>>(
            { queryKey: [...queryKeys.polls.feed(), 'discover'] },
            (old) => {
                if (!old) {
                    return old;
                }
                return {
                    ...old,
                    pages: old.pages.map((page) => ({
                        ...page,
                        data: page.data.map((item) => {
                            if (String(item.id) === String(pollId)) {
                                // Always update hasVoted and votedChoice
                                const updatedItem = { ...item, hasVoted: true, votedChoice };
                                // Only update votes if provided AND not from other profile
                                // (isOtherProfile votes have weight=0 so shouldn't affect counts)
                                if (updatedVotes && !isOtherProfile) {
                                    updatedItem.votes = updatedVotes;
                                }
                                return updatedItem;
                            }
                            return item;
                        }),
                    })),
                };
            }
        );

        // First, optimistically update user polls cache with hasVoted status
        // This ensures vote status is shown immediately
        // For user polls (profile), we don't update votes since weight=0 there
        queryClient.setQueriesData<InfiniteData<{ data: any[]; nextCursor?: string; hasMore: boolean }>>(
            { queryKey: [...queryKeys.polls.all, 'user'] },
            (old) => {
                if (!old) {
                    return old;
                }
                return {
                    ...old,
                    pages: old.pages.map((page) => ({
                        ...page,
                        data: page.data.map((item: any) => {
                            if (String(item.id) === String(pollId)) {
                                // Only update hasVoted and votedChoice for profile cache
                                // votes stay unchanged since profile votes have weight=0
                                return { ...item, hasVoted: true, votedChoice };
                            }
                            return item;
                        }),
                    })),
                };
            }
        );

        // Then invalidate to trigger a background refetch for fresh vote statistics
        // This ensures correct weight-based vote counts when user views the profile
        queryClient.invalidateQueries({
            queryKey: [...queryKeys.polls.all, 'user'],
            refetchType: 'active' // Refetch if actively being used (profile is open)
        });
    }, [queryClient]);

}
