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
        staleTime: 30 * 1000, // 30 seconds - keep fresh for better UX
        gcTime: 5 * 60 * 1000, // 5 minutes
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
        staleTime: 30 * 1000, // 30 seconds - keep fresh for better UX
        gcTime: 5 * 60 * 1000, // 5 minutes
    });
}

/**
 * Hook to follow a user
 */
export function useFollowUser() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (userId: string) => followUser(userId),
        onMutate: async (followedUserId) => {
            // Cancel outgoing refetches
            await queryClient.cancelQueries({ queryKey: queryKeys.user.profile() });
            await queryClient.cancelQueries({ queryKey: queryKeys.user.byId(followedUserId) });

            // Snapshot previous values
            const previousProfile = queryClient.getQueryData(queryKeys.user.profile());
            const previousTargetProfile = queryClient.getQueryData(queryKeys.user.byId(followedUserId));

            // Optimistically update current user's followingCount
            queryClient.setQueryData(queryKeys.user.profile(), (old: any) => {
                if (!old) return old;
                return { ...old, followingCount: (old.followingCount || 0) + 1 };
            });

            // Optimistically update target user's followersCount and isFollowing
            queryClient.setQueryData(queryKeys.user.byId(followedUserId), (old: any) => {
                if (!old) return old;
                return {
                    ...old,
                    followersCount: (old.followersCount || 0) + 1,
                    isFollowing: true
                };
            });

            return { previousProfile, previousTargetProfile, followedUserId };
        },
        onError: (err, followedUserId, context) => {
            // Rollback on error
            if (context?.previousProfile) {
                queryClient.setQueryData(queryKeys.user.profile(), context.previousProfile);
            }
            if (context?.previousTargetProfile) {
                queryClient.setQueryData(queryKeys.user.byId(followedUserId), context.previousTargetProfile);
            }
        },
        onSettled: (_, __, followedUserId) => {
            // Refetch to ensure consistency
            queryClient.refetchQueries({ queryKey: queryKeys.follows.following(queryClient.getQueryData<any>(queryKeys.user.profile())?.id || '') });
            queryClient.invalidateQueries({ queryKey: queryKeys.follows.followers(followedUserId) });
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
        onMutate: async (unfollowedUserId) => {
            // Cancel outgoing refetches
            await queryClient.cancelQueries({ queryKey: queryKeys.user.profile() });
            await queryClient.cancelQueries({ queryKey: queryKeys.user.byId(unfollowedUserId) });

            // Snapshot previous values
            const previousProfile = queryClient.getQueryData(queryKeys.user.profile());
            const previousTargetProfile = queryClient.getQueryData(queryKeys.user.byId(unfollowedUserId));

            // Optimistically update current user's followingCount
            queryClient.setQueryData(queryKeys.user.profile(), (old: any) => {
                if (!old) return old;
                return { ...old, followingCount: Math.max((old.followingCount || 0) - 1, 0) };
            });

            // Optimistically update target user's followersCount and isFollowing
            queryClient.setQueryData(queryKeys.user.byId(unfollowedUserId), (old: any) => {
                if (!old) return old;
                return {
                    ...old,
                    followersCount: Math.max((old.followersCount || 0) - 1, 0),
                    isFollowing: false
                };
            });

            return { previousProfile, previousTargetProfile, unfollowedUserId };
        },
        onError: (err, unfollowedUserId, context) => {
            // Rollback on error
            if (context?.previousProfile) {
                queryClient.setQueryData(queryKeys.user.profile(), context.previousProfile);
            }
            if (context?.previousTargetProfile) {
                queryClient.setQueryData(queryKeys.user.byId(unfollowedUserId), context.previousTargetProfile);
            }
        },
        onSettled: (_, __, unfollowedUserId) => {
            // Refetch to ensure consistency
            queryClient.refetchQueries({ queryKey: queryKeys.follows.following(queryClient.getQueryData<any>(queryKeys.user.profile())?.id || '') });
            queryClient.invalidateQueries({ queryKey: queryKeys.follows.followers(unfollowedUserId) });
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
