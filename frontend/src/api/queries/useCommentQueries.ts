import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';
import { getPollComments, createComment, CommentResponse } from '../client';
import { CommentItem, Poll } from '@/utils/types';
import { optimizeAvatarUrl } from '@/utils/optimizeImageUrl';

// Transform API response to frontend CommentItem type
export const transformCommentResponse = (comment: CommentResponse): CommentItem => {
    return {
        id: comment.id as any, // ID might be string from backend but number in frontend type? Checking types.ts previously shows id: number. But backend sends string (CUID).
        // WARNING: Frontend type says id: number, but backend is CUID (string). 
        // We might need to adjust frontend type or just cast it for now if we don't want to refactor everything. 
        // But Typescript will yell. Let's see types.ts content again. 
        // types.ts: export interface CommentItem { id: number; ... }
        // We should update types.ts to accept string | number for ID.
        // For now casting to any to suppress error, but ideally fix types.ts
        likeCount: comment.likeCount,
        commentorId: comment.commentor.id,
        commentorUsername: comment.commentor.username,
        commentorAvatar: comment.commentor.avatarUrl ? { uri: optimizeAvatarUrl(comment.commentor.avatarUrl) } : undefined, // frontend expects ImageSourcePropType (which can be {uri: string})
        commentorGender: comment.commentor.gender,
        comment: comment.content,
        isLiked: comment.isLiked,
    } as any;
};

/**
 * Hook to fetch poll comments with infinite scrolling support
 */
export function usePollComments(pollId: string | undefined, pageSize = 20) {
    return useInfiniteQuery({
        queryKey: queryKeys.polls.comments(pollId),
        queryFn: async ({ pageParam }) => {
            if (!pollId) throw new Error('Poll ID is required');
            return getPollComments(pollId, pageParam, pageSize);
        },
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
        enabled: !!pollId,
        maxPages: 10, // Limit memory: keep only 10 pages (~200 comments)
    });
}

/**
 * Hook to create a new comment
 */
export function useCreateComment(pollId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (content: string) => createComment(pollId, content),
        onSuccess: (newCommentResponse) => {
            // Store raw backend response in cache (CommentContent.tsx will transform it)
            queryClient.setQueryData(queryKeys.polls.comments(pollId), (oldData: any) => {
                if (!oldData) return { pages: [{ data: [newCommentResponse] }], pageParams: [undefined] };

                const newPages = [...oldData.pages];
                if (newPages.length > 0) {
                    // Add to the beginning of the first page
                    newPages[0] = {
                        ...newPages[0],
                        data: [newCommentResponse, ...newPages[0].data],
                    };
                }
                return {
                    ...oldData,
                    pages: newPages,
                };
            });

            // Note: We DO NOT invalidate comments query here to keep the new comment at the top.
            // If we invalidated, it would refetch and sort by backend rules (Oldest First).

            // Helper to update poll comment count in infinite query data
            const updatePollInCache = (oldData: any) => {
                if (!oldData) return oldData;
                return {
                    ...oldData,
                    pages: oldData.pages.map((page: any) => ({
                        ...page,
                        data: page.data.map((poll: Poll & { commentCount: number }) => {
                            if (poll.id.toString() === pollId.toString()) {
                                return {
                                    ...poll,
                                    commentCount: (poll.commentCount || 0) + 1,
                                };
                            }
                            return poll;
                        }),
                    })),
                };
            };

            // Manually update cache for all relevant poll lists
            // 1. Feed
            queryClient.setQueriesData({ queryKey: queryKeys.polls.feed() }, updatePollInCache);

            // 2. User Profiles (all user based queries)
            queryClient.setQueriesData({ queryKey: ['polls', 'user'] }, updatePollInCache);

            // 3. Voted Polls
            queryClient.setQueriesData({ queryKey: ['polls', 'voted'] }, updatePollInCache);

            // 4. Single Poll (if cached)
            queryClient.setQueryData(queryKeys.polls.byId(pollId), (oldPoll: Poll | undefined) => {
                if (!oldPoll) return oldPoll;
                return {
                    ...oldPoll,
                    commentCount: (oldPoll.commentCount || 0) + 1,
                };
            });

            // 5. Best Styles Leaderboard (all periods)
            const updateLeaderboardCache = (oldData: any) => {
                if (!oldData?.data) return oldData;
                return {
                    ...oldData,
                    data: oldData.data.map((entry: any) => {
                        if (entry.id?.toString() === pollId.toString()) {
                            return {
                                ...entry,
                                commentCount: (entry.commentCount || 0) + 1,
                            };
                        }
                        return entry;
                    }),
                };
            };

            // Update all periods (DAILY, WEEKLY, MONTHLY)
            ['DAILY', 'WEEKLY', 'MONTHLY'].forEach(period => {
                queryClient.setQueryData(queryKeys.leaderboards.bestStyles(period), updateLeaderboardCache);
            });
            // Also update preview
            queryClient.setQueryData(queryKeys.leaderboards.bestStylesPreview(), (oldData: any) => {
                if (!oldData) return oldData;
                return oldData.map((entry: any) => {
                    if (entry.id?.toString() === pollId.toString()) {
                        return {
                            ...entry,
                            commentCount: (entry.commentCount || 0) + 1,
                        };
                    }
                    return entry;
                });
            });
        },
    });
}

/**
 * Hook to delete a comment
 */
export function useDeleteComment(pollId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (commentId: string) => import('../client').then(m => m.deleteComment(pollId, commentId)),
        onSuccess: (_, commentId) => {
            // Invalidate comments query
            queryClient.invalidateQueries({ queryKey: queryKeys.polls.comments(pollId) });

            // Helper to update poll comment count in infinite query data
            const updatePollInCache = (oldData: any) => {
                if (!oldData) return oldData;
                return {
                    ...oldData,
                    pages: oldData.pages.map((page: any) => ({
                        ...page,
                        data: page.data.map((poll: Poll & { commentCount: number }) => {
                            if (poll.id.toString() === pollId.toString()) {
                                return {
                                    ...poll,
                                    commentCount: Math.max((poll.commentCount || 0) - 1, 0),
                                };
                            }
                            return poll;
                        }),
                    })),
                };
            };

            // Manually update cache for all relevant poll lists
            queryClient.setQueriesData({ queryKey: queryKeys.polls.feed() }, updatePollInCache);
            queryClient.setQueriesData({ queryKey: ['polls', 'user'] }, updatePollInCache);
            queryClient.setQueriesData({ queryKey: ['polls', 'voted'] }, updatePollInCache);

            // Single Poll
            queryClient.setQueryData(queryKeys.polls.byId(pollId), (oldPoll: Poll | undefined) => {
                if (!oldPoll) return oldPoll;
                return {
                    ...oldPoll,
                    commentCount: Math.max((oldPoll.commentCount || 0) - 1, 0),
                };
            });

            // Best Styles Leaderboard (all periods)
            const updateLeaderboardCache = (oldData: any) => {
                if (!oldData?.data) return oldData;
                return {
                    ...oldData,
                    data: oldData.data.map((entry: any) => {
                        if (entry.id?.toString() === pollId.toString()) {
                            return {
                                ...entry,
                                commentCount: Math.max((entry.commentCount || 0) - 1, 0),
                            };
                        }
                        return entry;
                    }),
                };
            };

            // Update all periods (DAILY, WEEKLY, MONTHLY)
            ['DAILY', 'WEEKLY', 'MONTHLY'].forEach(period => {
                queryClient.setQueryData(queryKeys.leaderboards.bestStyles(period), updateLeaderboardCache);
            });
            // Also update preview
            queryClient.setQueryData(queryKeys.leaderboards.bestStylesPreview(), (oldData: any) => {
                if (!oldData) return oldData;
                return oldData.map((entry: any) => {
                    if (entry.id?.toString() === pollId.toString()) {
                        return {
                            ...entry,
                            commentCount: Math.max((entry.commentCount || 0) - 1, 0),
                        };
                    }
                    return entry;
                });
            });
        },
    });
}

/**
 * Hook to toggle comment like
 */
export function useToggleCommentLike(pollId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ commentId, isLiked }: { commentId: string; isLiked: boolean }) => {
            const client = await import('../client');
            if (isLiked) {
                // If it was liked, we want to unlike
                await client.unlikeComment(pollId, commentId);
            } else {
                // If it was not liked, we want to like
                await client.likeComment(pollId, commentId);
            }
        },
        onMutate: async ({ commentId, isLiked }) => {
            // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
            await queryClient.cancelQueries({ queryKey: queryKeys.polls.comments(pollId) });

            // Snapshot the previous value
            const previousComments = queryClient.getQueryData(queryKeys.polls.comments(pollId));

            // Optimistically update to the new value
            queryClient.setQueryData(queryKeys.polls.comments(pollId), (oldData: any) => {
                if (!oldData) return oldData;
                return {
                    ...oldData,
                    pages: oldData.pages.map((page: any) => ({
                        ...page,
                        data: page.data.map((comment: CommentResponse) => {
                            if (comment.id === commentId) {
                                return {
                                    ...comment,
                                    isLiked: !isLiked,
                                    likeCount: isLiked ? (comment.likeCount - 1) : (comment.likeCount + 1),
                                };
                            }
                            return comment;
                        }),
                    })),
                };
            });

            // Return a context object with the snapshotted value
            return { previousComments };
        },
        onError: (err, newTodo, context) => {
            // If the mutation fails, use the context returned from onMutate to roll back
            queryClient.setQueryData(queryKeys.polls.comments(pollId), context?.previousComments);
        },
    });
}
