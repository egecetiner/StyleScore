import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './index';
import { castVote, VoteParams } from '../client';

/**
 * Hook to cast a vote on a poll
 */
export function useCastVote() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: VoteParams) => castVote(data),
        onSuccess: (_, variables) => {
            // Invalidate the specific poll to get updated vote count
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.byId(variables.pollId) });
            // Also invalidate feeds to update hasVoted status
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.feed() });
        },
        // Optimistic update could be added here for better UX
        onMutate: async (variables) => {
            // Cancel any outgoing refetches
            await queryClient.cancelQueries({ queryKey: queryKeys.polls.byId(variables.pollId) });
            
            // Return context for rollback on error
            return { pollId: variables.pollId };
        },
        onError: (error, variables, context) => {
            // Rollback would go here if we had optimistic updates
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
