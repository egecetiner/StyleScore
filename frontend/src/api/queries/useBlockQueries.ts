import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import {
    blockUser,
    unblockUser,
    getBlockedUsers,
    checkBlockStatus,
    BlockedUser,
} from '../client';

// Add block query keys
export const blockQueryKeys = {
    all: ['blocks'] as const,
    list: () => [...blockQueryKeys.all, 'list'] as const,
    status: (userId: string) => [...blockQueryKeys.all, 'status', userId] as const,
};

/**
 * Hook to get blocked users list
 */
export function useBlockedUsers() {
    return useQuery({
        queryKey: blockQueryKeys.list(),
        queryFn: getBlockedUsers,
        staleTime: 5 * 60 * 1000, // 5 minutes
        refetchOnMount: 'always', // Always refetch when component mounts (bottom sheet opens)
    });
}

/**
 * Hook to check if a specific user is blocked
 */
export function useBlockStatus(userId: string | undefined) {
    return useQuery({
        queryKey: blockQueryKeys.status(userId || ''),
        queryFn: () => {
            if (!userId) throw new Error('User ID required');
            return checkBlockStatus(userId);
        },
        enabled: !!userId,
        staleTime: 5 * 60 * 1000,
    });
}

/**
 * Hook to block a user
 */
export function useBlockUser() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (userId: string) => blockUser(userId),
        onSuccess: (_, blockedUserId) => {
            // Invalidate blocked list so newly blocked users appear
            queryClient.invalidateQueries({ queryKey: blockQueryKeys.list() });
            // Update block status cache
            queryClient.setQueryData(blockQueryKeys.status(blockedUserId), true);
            // Invalidate follow lists (blocking removes follows)
            queryClient.invalidateQueries({ queryKey: queryKeys.follows.all });
            // Invalidate discover feed to remove blocked user's polls
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.feed() });
            // Invalidate blocked user's profile
            queryClient.invalidateQueries({ queryKey: queryKeys.user.byId(blockedUserId) });
            // Invalidate current user's profile to update follower/following counts
            queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() });
            // Invalidate chat conversations and unread count (blocking deletes conversation)
            queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations() });
            queryClient.invalidateQueries({ queryKey: queryKeys.chat.unreadCount() });
        },
    });
}

/**
 * Hook to unblock a user
 */
export function useUnblockUser() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (userId: string) => unblockUser(userId),
        onSuccess: (_, unblockedUserId) => {
            // Update block status cache
            queryClient.setQueryData(blockQueryKeys.status(unblockedUserId), false);
            // Invalidate discover feed to potentially show unblocked user's polls
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.feed() });
            // Invalidate unblocked user's profile so it refetches without isBlocked flag
            queryClient.invalidateQueries({ queryKey: queryKeys.user.byId(unblockedUserId) });
        },
    });
}
