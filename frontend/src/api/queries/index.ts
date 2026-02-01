// Re-export query keys from separate file to avoid require cycles
export { queryKeys } from './queryKeys';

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
    useVotedPolls,
    getAllVotedPollsFromInfiniteData,
    useInvalidateVotedPolls,
} from './usePollQueries';

// Re-export feed query hooks
export {
    transformFeedItemToPoll,
    useDiscoverFeed,
    useFeedItems,
    getAllFeedItemsFromInfiniteData,
    useInvalidateFeed,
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
export * from './useCommentQueries';

// Re-export vote query hooks
export {
    useCastVote,
    useHasVoted,
    useUpdateVoteCache,
} from './useVoteQueries';

// Re-export block query hooks
export {
    blockQueryKeys,
    useBlockedUsers,
    useBlockStatus,
    useBlockUser,
    useUnblockUser,
} from './useBlockQueries';

// Re-export leaderboard query hooks
export {
    useBestStylistsPreview,
    useStylistLeaderboard,
    useBestStylesPreview,
    useBestStylesLeaderboard,
    useChampionsPreview,
    useChampionshipLeaderboard,
} from './useLeaderboardQueries';
