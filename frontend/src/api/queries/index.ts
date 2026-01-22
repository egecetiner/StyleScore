// Query Keys - Centralized query key management
export const queryKeys = {
    // User queries
    user: {
        all: ['user'] as const,
        profile: () => [...queryKeys.user.all, 'profile'] as const,
        byId: (id: string) => [...queryKeys.user.all, id] as const,
    },
    
    // Poll queries
    polls: {
        all: ['polls'] as const,
        byUser: (userId: string) => [...queryKeys.polls.all, 'user', userId] as const,
        byId: (pollId: string) => [...queryKeys.polls.all, pollId] as const,
        feed: () => [...queryKeys.polls.all, 'feed'] as const,
    },
    
    // Follow queries
    follows: {
        all: ['follows'] as const,
        followers: (userId: string) => [...queryKeys.follows.all, 'followers', userId] as const,
        following: (userId: string) => [...queryKeys.follows.all, 'following', userId] as const,
    },
    
    // Notification queries
    notifications: {
        all: ['notifications'] as const,
        unread: () => [...queryKeys.notifications.all, 'unread'] as const,
    },
} as const;

// Re-export user query hooks
export {
    useUserProfile,
    useUpdateUserProfile,
    useSyncUser,
    useDeleteUser,
    useCheckUsername,
    useUploadAvatar,
    useInvalidateUserProfile,
} from './useUserQueries';

// Re-export poll query hooks
export {
    transformPollResponse,
    useUserPolls,
    usePollById,
    useCreatePoll,
    useDeletePoll,
    useUploadMedia,
    getAllPollsFromInfiniteData,
    useInvalidateUserPolls,
} from './usePollQueries';

// Re-export feed query hooks
export {
    transformFeedItemToPoll,
    useDiscoverFeed,
    useFeedItems,
    getAllFeedItemsFromInfiniteData,
    useInvalidateFeed,
    clearFeedCache,
} from './useFeedQueries';

// Re-export follow query hooks
export {
    useFollowers,
    useFollowing,
    useFollowUser,
    useUnfollowUser,
    getAllUsersFromInfiniteData,
    useInvalidateFollows,
} from './useFollowQueries';
export type { FollowUser } from './useFollowQueries';

// Re-export vote query hooks
export {
    useCastVote,
    useHasVoted,
} from './useVoteQueries';

// Re-export block query hooks
export {
    blockQueryKeys,
    useBlockedUsers,
    useBlockStatus,
    useBlockUser,
    useUnblockUser,
} from './useBlockQueries';
