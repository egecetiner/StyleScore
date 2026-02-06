import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import {
    createPoll,
    getUserPolls,
    getVotedPolls,
    getPollById,
    deletePoll,
    updatePoll,
    uploadMedia,
    validateMedia,
    CreatePollParams,
    PollResponse,
} from '../client';
import { Poll, PollType } from '@/utils/types';

// Transform API response to frontend Poll type
export const transformPollResponse = (poll: PollResponse): Poll => {
    const medias = poll.media.map(m => ({
        id: m.id, // Unique media ID for video player control
        uri: m.url,
        type: m.type.toLowerCase() as 'image' | 'video',
        userId: m.userId || undefined,
        goProfileAllowed: m.goProfileAllowed ?? true,
        hasLeft: m.hasLeft ?? false,
        thumbnailUrl: m.thumbnailUrl,
    }));

    // Preserve hasVoted and votedChoice if present in response
    const pollWithVoteInfo = poll as PollResponse & { hasVoted?: boolean; votedChoice?: any };

    // Normalize votedChoice format from backend
    // Backend stores: {choice: 'HOT'} for HotOrNot, {choiceIndex: 0} for BestPiece, {rating: 5} for RateIt, {rankings: [0,1,2,3]} for Competition
    // Frontend expects: 'HOT' for HotOrNot, 0 for BestPiece, 5 for RateIt, [0,1,2,3] for Competition
    const normalizeVotedChoice = (choice: any, pollType: string): any => {
        if (!choice) return undefined;

        switch (pollType) {
            case 'HOT_OR_NOT':
                const val = choice.choice || choice;
                // Map backend uppercase to frontend PascalCase enum values
                if (val === 'HOT') return 'Hot';
                if (val === 'NOT') return 'Not';
                return val;
            case 'BEST_PIECE':
                return choice.choiceIndex ?? choice; // {choiceIndex: 0} -> 0
            case 'RATE_IT':
                return choice.rating ?? choice; // {rating: 5} -> 5
            case 'COMPETITION':
                return choice.rankings || choice; // {rankings: [0,1,2,3]} -> [0,1,2,3]
            default:
                return choice;
        }
    };

    const basePoll = {
        id: poll.id as any,
        medias,
        createdAt: poll.createdAt,
        commentsAllowed: poll.commentsAllowed,
        goProfileAllowed: poll.goProfileAllowed,
        comments: [],
        commentCount: poll.commentCount,
        creatorId: poll.creatorId as any,
        hasVoted: pollWithVoteInfo.hasVoted,
        votedChoice: normalizeVotedChoice(pollWithVoteInfo.votedChoice, poll.type),
        creator: (poll as any).creator,
    };

    // Return appropriate poll type based on backend type
    // Use votes from backend if available (profile pages), otherwise use defaults (for cached/offline data)
    const backendVotes = (poll as any).votes;

    switch (poll.type) {
        case 'HOT_OR_NOT':
            return {
                ...basePoll,
                pollType: PollType.HotOrNot,
                title: poll.title || '',
                votes: backendVotes || { hot: {}, not: {} },
            } as Poll;
        case 'BEST_PIECE':
            return {
                ...basePoll,
                pollType: PollType.BestPiece,
                title: poll.title || '',
                votes: backendVotes || { choice0: {}, choice1: {}, choice2: {}, choice3: {} },
            } as Poll;
        case 'RATE_IT':
            return {
                ...basePoll,
                pollType: PollType.RateIt,
                title: poll.title || '',
                votes: backendVotes || { all: { totalVotes: poll.voteCount, totalScore: 0 } },
            } as Poll;
        case 'COMPETITION':
            return {
                ...basePoll,
                pollType: PollType.Competition,
                isReady: poll.status === 'ACTIVE',
                votes: backendVotes || {
                    choice0: { all: { first: 0, second: 0, third: 0, fourth: 0, count: 0 } },
                    choice1: { all: { first: 0, second: 0, third: 0, fourth: 0, count: 0 } },
                    choice2: { all: { first: 0, second: 0, third: 0, fourth: 0, count: 0 } },
                    choice3: { all: { first: 0, second: 0, third: 0, fourth: 0, count: 0 } },
                },
            } as Poll;
        default:
            return {
                ...basePoll,
                pollType: PollType.HotOrNot,
                title: poll.title || '',
                votes: backendVotes || { hot: {}, not: {} },
            } as Poll;
    }
};

/**
 * Hook to fetch user polls with infinite scrolling support
 */
export function useUserPolls(userId: string | undefined, pageSize = 12) {
    return useInfiniteQuery({
        queryKey: queryKeys.polls.byUser(userId || ''),
        queryFn: async ({ pageParam }) => {
            if (!userId) throw new Error('User ID is required');
            return getUserPolls(userId, pageParam, pageSize);
        },
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
        enabled: !!userId,
        staleTime: 0, // Always refetch - ensures vote status and statistics are fresh
        gcTime: 3 * 60 * 1000, // 3 minutes - aggressive cleanup for memory optimization
        maxPages: 5, // Limit memory: keep only 5 pages (~60 polls)
    });
}

/**
 * Hook to fetch a single poll by ID
 */
export function usePollById(pollId: string | undefined) {
    return useQuery({
        queryKey: queryKeys.polls.byId(pollId || ''),
        queryFn: () => {
            if (!pollId) throw new Error('Poll ID is required');
            return getPollById(pollId);
        },
        enabled: !!pollId,
        staleTime: 1 * 60 * 1000, // 1 minute
    });
}

/**
 * Hook to create a new poll
 */
export function useCreatePoll() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: CreatePollParams) => createPoll(data),
        onSuccess: (newPoll) => {
            // Invalidate user polls to refetch with new poll
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.byUser(newPoll.creatorId) });
            // Invalidate user profile to update poll count
            queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() });
            // Invalidate feed to show new poll in profile feed
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.feed() });
        },
    });
}

/**
 * Hook to delete a poll
 */
export function useDeletePoll() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (pollId: string) => deletePoll(pollId),
        onSuccess: (_, pollId) => {
            // Remove from cache
            queryClient.removeQueries({ queryKey: queryKeys.polls.byId(pollId) });
            // Invalidate user polls to refetch
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.all });
            // Invalidate user profile to update pollsCount
            queryClient.invalidateQueries({ queryKey: queryKeys.user.profile() });
        },
    });
}

/**
 * Hook to update poll settings (commentsAllowed, goProfileAllowed)
 * Uses optimistic updates to immediately reflect changes in the UI
 */
export function useUpdatePoll() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ pollId, data, userId }: { pollId: string; data: { commentsAllowed?: boolean; goProfileAllowed?: boolean }; userId?: string }) =>
            updatePoll(pollId, data),
        onMutate: async ({ pollId, data, userId }) => {
            // Cancel any outgoing refetches for all poll-related queries
            await queryClient.cancelQueries({
                predicate: (query) => {
                    const key = query.queryKey;
                    return Array.isArray(key) && key[0] === 'polls';
                }
            });

            // Helper to update poll in cache (handles both raw API response and transformed data)
            const updatePollInCache = (oldData: any) => {
                if (!oldData?.pages) return oldData;
                return {
                    ...oldData,
                    pages: oldData.pages.map((page: any) => ({
                        ...page,
                        data: page.data.map((poll: any) => {
                            if (String(poll.id) !== pollId) return poll;

                            // For competition polls, update the user's media goProfileAllowed
                            if ((poll.type === 'COMPETITION' || poll.pollType === 'Competition') && userId && data.goProfileAllowed !== undefined) {
                                // Handle both 'media' (API) and 'medias' (transformed) formats
                                const mediaKey = poll.media ? 'media' : 'medias';
                                return {
                                    ...poll,
                                    [mediaKey]: poll[mediaKey]?.map((m: any) =>
                                        m.userId === userId
                                            ? { ...m, goProfileAllowed: data.goProfileAllowed }
                                            : m
                                    ),
                                };
                            }

                            // For regular polls, update poll-level settings
                            return { ...poll, ...data };
                        }),
                    })),
                };
            };

            // Update ALL poll-related caches using predicate
            queryClient.setQueriesData(
                {
                    predicate: (query) => {
                        const key = query.queryKey;
                        return Array.isArray(key) && key[0] === 'polls';
                    }
                },
                updatePollInCache
            );
        },
        onSuccess: (response, { pollId, data }) => {
            // Helper to update poll in cache with server response
            const updatePollInCache = (oldData: any) => {
                if (!oldData?.pages) return oldData;
                return {
                    ...oldData,
                    pages: oldData.pages.map((page: any) => ({
                        ...page,
                        data: page.data.map((poll: any) => {
                            if (String(poll.id) !== pollId) return poll;
                            // Update with data from request (server confirmed it)
                            return { ...poll, ...data };
                        }),
                    })),
                };
            };

            // Update cache with confirmed data
            queryClient.setQueriesData(
                {
                    predicate: (query) => {
                        const key = query.queryKey;
                        return Array.isArray(key) && key[0] === 'polls';
                    }
                },
                updatePollInCache
            );
        },
        onError: () => {
            // On error, invalidate to refetch correct data
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.feed() });
        },
    });
}

/**
 * Hook to upload media
 */
export function useUploadMedia() {
    return useMutation({
        mutationFn: ({ base64Image, onProgress }: { base64Image: string; onProgress?: (progress: number) => void }) =>
            uploadMedia(base64Image, onProgress),
    });
}

/**
 * Hook to validate media
 */
export function useValidateMedia() {
    return useMutation({
        mutationFn: (base64Image: string) => validateMedia(base64Image),
    });
}

/**
 * Helper to get all polls from infinite query data
 */
export function getAllPollsFromInfiniteData(data: ReturnType<typeof useUserPolls>['data']): Poll[] {
    if (!data?.pages) return [];
    return data.pages.flatMap(page => page.data.map(transformPollResponse));
}

/**
 * Hook to invalidate user polls cache
 */
export function useInvalidateUserPolls() {
    const queryClient = useQueryClient();

    return (userId?: string) => {
        if (userId) {
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.byUser(userId) });
        } else {
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.all });
        }
    };
}

/**
 * Hook to fetch polls that a user has voted on with infinite scrolling support
 * staleTime: 0 ensures fresh data every time votes tab is viewed
 * gcTime keeps cache for instant display while refetching
 */
export function useVotedPolls(userId: string | undefined, pageSize = 12) {
    return useInfiniteQuery({
        queryKey: queryKeys.polls.votedByUser(userId || ''),
        queryFn: async ({ pageParam }) => {
            if (!userId) throw new Error('User ID is required');
            return getVotedPolls(userId, pageParam, pageSize);
        },
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
        enabled: !!userId,
        staleTime: 0, // Always refetch when tab is viewed - best for frequently changing data
        gcTime: 3 * 60 * 1000, // 3 minutes - aggressive cleanup for memory optimization
        maxPages: 5, // Limit memory: keep only 5 pages (~60 voted polls)
    });
}

/**
 * Helper to get all voted polls from infinite query data
 */
export function getAllVotedPollsFromInfiniteData(data: ReturnType<typeof useVotedPolls>['data']): Poll[] {
    if (!data?.pages) return [];
    return data.pages.flatMap(page => page.data.map(transformPollResponse));
}

/**
 * Hook to invalidate voted polls cache
 */
export function useInvalidateVotedPolls() {
    const queryClient = useQueryClient();

    return (userId?: string) => {
        if (userId) {
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.votedByUser(userId) });
        }
    };
}
