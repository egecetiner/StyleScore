import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import {
    getUserProfile,
    updateUserProfile,
    syncUserWithBackend,
    deleteUser,
    checkUsernameAvailability,
    uploadAvatar,
    getUserProfileById,
} from '../client';

// Types
interface UserProfile {
    id: string;
    username: string;
    bio: string | null;
    avatarUrl: string | null;
    gender: string;
    isVerified: boolean;
    followersCount: number;
    followingCount: number;
    pollsCount: number;
    createdAt: string;
    lastStepDone: boolean;
    welcomeDone: boolean;
}

interface UpdateUserParams {
    username?: string;
    bio?: string;
    avatarUrl?: string | null;
    gender?: string;
    lastStepDone?: boolean;
    welcomeDone?: boolean;
}

/**
 * Hook to fetch current user profile
 */
export function useUserProfile(enabled = true) {
    return useQuery({
        queryKey: queryKeys.user.profile(),
        queryFn: getUserProfile,
        enabled,
        staleTime: 5 * 60 * 1000, // 5 minutes
        gcTime: 30 * 60 * 1000, // 30 minutes (formerly cacheTime)
        retry: 2,
    });
}

/**
 * Hook to fetch a user profile by ID
 * Cache is invalidated when:
 * - User creates/deletes a poll (pollsCount changes)
 * - User follows/unfollows someone (followingCount changes)
 * - User gains/loses a follower (followersCount changes)
 * - User edits their profile (bio, avatar, username)
 */
export function useUserProfileById(userId?: string) {
    return useQuery({
        queryKey: queryKeys.user.byId(userId || ''),
        queryFn: async () => {
            if (!userId) return null;
            return getUserProfileById(userId);
        },
        enabled: !!userId,
        staleTime: 5 * 60 * 1000, // 5 minutes - cache profile data
        gcTime: 30 * 60 * 1000, // 30 minutes
    });
}

/**
 * Hook to update user profile
 */
export function useUpdateUserProfile() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: UpdateUserParams) => updateUserProfile(data),
        onSuccess: (updatedProfile) => {
            // Update the cache with new data
            queryClient.setQueryData(queryKeys.user.profile(), updatedProfile);
            // Also update byId cache (for when viewing own profile via other routes)
            if (updatedProfile?.id) {
                queryClient.setQueryData(queryKeys.user.byId(updatedProfile.id), updatedProfile);
            }
        },
        onError: (error) => {
            console.error('Failed to update user profile:', error);
        },
    });
}

/**
 * Hook to sync user with backend (after Firebase signup)
 */
export function useSyncUser() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: {
            email: string;
            username: string;
            gender?: string;
            avatarUrl?: string;
            firebaseCreatedAt?: string;
        }) =>
            syncUserWithBackend(data),
        onSuccess: (profile) => {
            queryClient.setQueryData(queryKeys.user.profile(), profile);
        },
    });
}

/**
 * Hook to delete user account
 */
export function useDeleteUser() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (token?: string) => deleteUser(token),
        onSuccess: () => {
            // Clear all user-related cache
            queryClient.removeQueries({ queryKey: queryKeys.user.all });
            queryClient.removeQueries({ queryKey: queryKeys.polls.all });
        },
    });
}

/**
 * Hook to check username availability
 */
export function useCheckUsername() {
    return useMutation({
        mutationFn: (username: string) => checkUsernameAvailability(username),
    });
}

/**
 * Hook to upload avatar
 */
export function useUploadAvatar() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ fileUri, mimeType }: { fileUri: string; mimeType: string }) => uploadAvatar(fileUri, mimeType),
        onSuccess: (result) => {
            // Optionally update the profile with new avatar URL
            // This will be handled by the component calling updateUserProfile
        },
    });
}

/**
 * Custom hook to invalidate user profile cache
 * Useful after actions that change user data
 */
export function useInvalidateUserProfile() {
    const queryClient = useQueryClient();

    return () => {
        queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() });
    };
}

/**
 * Hook to invalidate a specific user's profile cache
 * Use this when user data changes (poll count, followers, following, profile edit)
 */
export function useInvalidateUserProfileById() {
    const queryClient = useQueryClient();

    return (userId: string) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.user.byId(userId) });
    };
}
