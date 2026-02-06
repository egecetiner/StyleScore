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
    bio?: string | null;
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
        refetchOnMount: 'always', // Always refetch to get accurate follow status after block/unblock
        maxPages: 10, // Limit memory: keep only 10 pages (~200 followers)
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
        refetchOnMount: 'always', // Always refetch to get accurate follow status after block/unblock
        maxPages: 10, // Limit memory: keep only 10 pages (~200 following)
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
            await queryClient.cancelQueries({ queryKey: queryKeys.follows.all });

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

            // Optimistically update ALL infinite query caches for followers/following lists
            // This updates the isFollowing status for the user across all cached lists
            queryClient.setQueriesData(
                { queryKey: queryKeys.follows.all },
                (old: any) => {
                    if (!old?.pages) return old;
                    return {
                        ...old,
                        pages: old.pages.map((page: any) => ({
                            ...page,
                            data: page.data.map((user: FollowUser) =>
                                user.id === followedUserId
                                    ? { ...user, isFollowing: true }
                                    : user
                            )
                        }))
                    };
                }
            );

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
            // Rollback infinite query caches
            queryClient.setQueriesData(
                { queryKey: queryKeys.follows.all },
                (old: any) => {
                    if (!old?.pages) return old;
                    return {
                        ...old,
                        pages: old.pages.map((page: any) => ({
                            ...page,
                            data: page.data.map((user: FollowUser) =>
                                user.id === followedUserId
                                    ? { ...user, isFollowing: false }
                                    : user
                            )
                        }))
                    };
                }
            );
        },
        onSettled: (_, __, followedUserId) => {
            // Get current user ID
            const currentUserId = queryClient.getQueryData<any>(queryKeys.user.profile())?.id || '';

            // Invalidate followers list for the user we just followed (we're now in their followers)
            queryClient.invalidateQueries({ queryKey: queryKeys.follows.followers(followedUserId) });

            // Invalidate our own following list
            queryClient.invalidateQueries({ queryKey: queryKeys.follows.following(currentUserId) });

            // Invalidate target user's profile cache (follower count changed)
            queryClient.invalidateQueries({ queryKey: queryKeys.user.byId(followedUserId) });

            // Invalidate our profile cache (following count changed)
            queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() });

            // Invalidate feed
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
            await queryClient.cancelQueries({ queryKey: queryKeys.follows.all });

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

            // Optimistically update ALL infinite query caches for followers/following lists
            // This updates the isFollowing status for the user across all cached lists
            queryClient.setQueriesData(
                { queryKey: queryKeys.follows.all },
                (old: any) => {
                    if (!old?.pages) return old;
                    return {
                        ...old,
                        pages: old.pages.map((page: any) => ({
                            ...page,
                            data: page.data.map((user: FollowUser) =>
                                user.id === unfollowedUserId
                                    ? { ...user, isFollowing: false }
                                    : user
                            )
                        }))
                    };
                }
            );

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
            // Rollback infinite query caches
            queryClient.setQueriesData(
                { queryKey: queryKeys.follows.all },
                (old: any) => {
                    if (!old?.pages) return old;
                    return {
                        ...old,
                        pages: old.pages.map((page: any) => ({
                            ...page,
                            data: page.data.map((user: FollowUser) =>
                                user.id === unfollowedUserId
                                    ? { ...user, isFollowing: true }
                                    : user
                            )
                        }))
                    };
                }
            );
        },
        onSettled: (_, __, unfollowedUserId) => {
            // Get current user ID
            const currentUserId = queryClient.getQueryData<any>(queryKeys.user.profile())?.id || '';

            // Invalidate followers list for the user we just unfollowed
            queryClient.invalidateQueries({ queryKey: queryKeys.follows.followers(unfollowedUserId) });

            // Invalidate our own following list
            queryClient.invalidateQueries({ queryKey: queryKeys.follows.following(currentUserId) });

            // Invalidate target user's profile cache (follower count changed)
            queryClient.invalidateQueries({ queryKey: queryKeys.user.byId(unfollowedUserId) });

            // Invalidate our profile cache (following count changed)
            queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() });

            // Invalidate feed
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

    return {
        invalidateFollows: (userId?: string) => {
            if (userId) {
                queryClient.invalidateQueries({ queryKey: queryKeys.follows.followers(userId) });
                queryClient.invalidateQueries({ queryKey: queryKeys.follows.following(userId) });
            } else {
                queryClient.invalidateQueries({ queryKey: queryKeys.follows.all });
            }
        },
        refetchUserProfile: (userId: string) => {
            // Force immediate refetch of user profile to update follower/following counts
            queryClient.refetchQueries({ queryKey: queryKeys.user.byId(userId) });
            queryClient.refetchQueries({ queryKey: queryKeys.user.profile() });
        },
    };
}
