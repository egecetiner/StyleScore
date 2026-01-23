import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import {
    followUser,
    unfollowUser,
    getFollowers,
    getFollowing,
} from '../client';

export interface FollowUser {
    id: string;
    username: string;
    avatarUrl: string | null;
    isFollowing: boolean;
}

/**
 * Hook to fetch followers list with infinite scrolling
 */
export function useFollowers(userId: string | undefined, pageSize = 20) {
    return useInfiniteQuery({
        queryKey: queryKeys.follows.followers(userId || ''),
        queryFn: async ({ pageParam }) => {
            if (!userId) throw new Error('User ID is required');
            return getFollowers(userId, pageParam, pageSize);
        },
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
        enabled: !!userId,
        staleTime: 2 * 60 * 1000, // 2 minutes
        gcTime: 10 * 60 * 1000, // 10 minutes
    });
}

/**
 * Hook to fetch following list with infinite scrolling
 */
export function useFollowing(userId: string | undefined, pageSize = 20) {
    return useInfiniteQuery({
        queryKey: queryKeys.follows.following(userId || ''),
        queryFn: async ({ pageParam }) => {
            if (!userId) throw new Error('User ID is required');
            return getFollowing(userId, pageParam, pageSize);
        },
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
        enabled: !!userId,
        staleTime: 2 * 60 * 1000, // 2 minutes
        gcTime: 10 * 60 * 1000, // 10 minutes
    });
}

/**
 * Hook to follow a user
 */
export function useFollowUser() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (userId: string) => followUser(userId),
        onSuccess: (_, followedUserId) => {
            // Invalidate relevant queries
            queryClient.invalidateQueries({ queryKey: queryKeys.follows.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() });
            // Invalidate the followed user's profile if cached
            queryClient.invalidateQueries({ queryKey: queryKeys.user.byId(followedUserId) });
            // Invalidate feed as following list changed
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.feed() });
        },
    });
}

/**
 * Hook to unfollow a user
 */
export function useUnfollowUser() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (userId: string) => unfollowUser(userId),
        onSuccess: (_, unfollowedUserId) => {
            // Invalidate relevant queries
            queryClient.invalidateQueries({ queryKey: queryKeys.follows.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() });
            // Invalidate the unfollowed user's profile if cached
            queryClient.invalidateQueries({ queryKey: queryKeys.user.byId(unfollowedUserId) });
            // Invalidate feed as following list changed
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.feed() });
        },
    });
}

/**
 * Helper to get all users from infinite query data
 */
export function getAllUsersFromInfiniteData(
    data: ReturnType<typeof useFollowers>['data'] | ReturnType<typeof useFollowing>['data']
): FollowUser[] {
    if (!data?.pages) return [];
    return data.pages.flatMap(page => page.data);
}

/**
 * Hook to invalidate follow-related caches
 */
export function useInvalidateFollows() {
    const queryClient = useQueryClient();

    return (userId?: string) => {
        if (userId) {
            queryClient.invalidateQueries({ queryKey: queryKeys.follows.followers(userId) });
            queryClient.invalidateQueries({ queryKey: queryKeys.follows.following(userId) });
        } else {
            queryClient.invalidateQueries({ queryKey: queryKeys.follows.all });
        }
    };
}
