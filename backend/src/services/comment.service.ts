import { prisma } from '../config/database.js';
import { NotFoundError } from '../middleware/errorHandler.js';
import { trackEvent } from '../utils/analytics.js';
import { getErrorText, getUserLanguage } from '../utils/error-i18n.js';
import { decodeCursor, encodeCursor } from '../utils/helpers.js';
import { processNotificationEvent, COMMENT_MILESTONES, COMMENT_LIKE_MILESTONES } from './notification-engine.service.js';

interface CreateCommentInput {
    pollId: string;
    content: string;
}

export interface CommentResponse {
    id: string;
    pollId: string;
    content: string;
    likeCount: number;
    createdAt: Date;
    commentor: {
        id: string;
        username: string;
        avatarUrl: string | null;
        gender: string;
    };
    isLiked?: boolean;
}

/**
 * Create a new comment
 */
export async function createComment(
    userId: string,
    input: CreateCommentInput
): Promise<CommentResponse> {
    // Check if poll exists and comments are allowed
    const poll = await prisma.poll.findUnique({
        where: { id: input.pollId },
        select: { commentsAllowed: true, creatorId: true }
    });

    if (!poll) {
        throw NotFoundError('Poll');
    }

    if (!poll.commentsAllowed) {
        const lang = await getUserLanguage(userId);
        throw new Error(getErrorText(lang, 'commentsDisabled'));
    }

    // Check if there is a block relationship
    const isBlocked = await prisma.block.findFirst({
        where: {
            OR: [
                { blockerId: poll.creatorId, blockedId: userId },
                { blockerId: userId, blockedId: poll.creatorId }
            ]
        }
    });

    if (isBlocked) {
        throw NotFoundError('Poll');
    }

    const result = await prisma.$transaction(async (tx) => {
        const newComment = await tx.comment.create({
            data: {
                pollId: input.pollId,
                commentorId: userId,
                content: input.content,
            },
            include: {
                commentor: {
                    select: { id: true, username: true, avatarUrl: true, gender: true }
                }
            }
        });

        // Increment poll comment count
        const updatedPoll = await tx.poll.update({
            where: { id: input.pollId },
            data: { commentCount: { increment: 1 } }
        });

        return { comment: newComment, commentCount: updatedPoll.commentCount };
    });

    // ── Notification Engine Integration (outside transaction) ──
    if (poll.creatorId !== userId) {
        const now = new Date();
        const commentCount = result.commentCount;

        if (commentCount === 1) {
            // First comment → Tier 1 (instant)
            await processNotificationEvent({
                type: 'FIRST_COMMENT',
                actorId: userId,
                targetUserId: poll.creatorId,
                pollId: input.pollId,
                commentId: result.comment.id,
                createdAt: now,
            });
        } else {
            // Check if commentor is followed by poll creator → VIP comment (Tier 1)
            const isFollowed = await prisma.follow.findUnique({
                where: {
                    followerId_followingId: {
                        followerId: poll.creatorId,
                        followingId: userId,
                    },
                },
            });

            if (isFollowed) {
                await processNotificationEvent({
                    type: 'VIP_COMMENT',
                    actorId: userId,
                    targetUserId: poll.creatorId,
                    pollId: input.pollId,
                    commentId: result.comment.id,
                    createdAt: now,
                });
            } else {
                // Normal comment → Tier 2 (batch)
                await processNotificationEvent({
                    type: 'NEW_COMMENT',
                    actorId: userId,
                    targetUserId: poll.creatorId,
                    pollId: input.pollId,
                    commentId: result.comment.id,
                    createdAt: now,
                });
            }
        }

        // Comment milestone check → Tier 2 (batch)
        if (COMMENT_MILESTONES.includes(commentCount)) {
            await processNotificationEvent({
                type: 'COMMENT_MILESTONE',
                actorId: userId,
                targetUserId: poll.creatorId,
                pollId: input.pollId,
                data: { milestoneCount: commentCount },
                createdAt: now,
            });
        }
    }

    trackEvent(userId, 'comment_added', { pollId: input.pollId });

    return {
        ...result.comment,
        isLiked: false
    };
}

/**
 * Get comments for a poll
 */
export async function getPollComments(
    pollId: string,
    userId?: string,
    cursor?: string,
    limit = 20
): Promise<{ comments: CommentResponse[]; nextCursor: string | null }> {
    // Decode cursor
    let cursorId: string | undefined;
    if (cursor) {
        const decoded = decodeCursor<{ id: string }>(cursor);
        if (decoded && decoded.id) {
            cursorId = decoded.id;
        }
    }

    const comments = await prisma.comment.findMany({
        where: {
            pollId,
        },
        cursor: cursorId ? { id: cursorId } : undefined,
        skip: cursorId ? 1 : 0,
        include: {
            commentor: {
                select: { id: true, username: true, avatarUrl: true, gender: true }
            },
            likes: userId ? {
                where: { userId },
                select: { id: true }
            } : false
        },
        orderBy: [
            { likeCount: 'desc' },
            { createdAt: 'asc' },
            { id: 'asc' }
        ],
        take: limit + 1,
    });

    const hasMore = comments.length > limit;
    const items = hasMore ? comments.slice(0, -1) : comments;

    const mappedComments = items.map(c => {
        const isLiked = userId && (c as any).likes ? (c as any).likes.length > 0 : false;
        // Remove likes array from response
        const { likes, ...rest } = c as any;
        return {
            ...rest,
            isLiked
        };
    });

    let nextCursor: string | null = null;
    if (hasMore && items.length > 0) {
        nextCursor = encodeCursor({ id: items[items.length - 1].id });
    }

    return {
        comments: mappedComments,
        nextCursor
    };
}

/**
 * Delete a comment
 */
export async function deleteComment(
    commentId: string,
    userId: string
): Promise<void> {
    const comment = await prisma.comment.findUnique({
        where: { id: commentId },
        select: { commentorId: true, pollId: true }
    });

    if (!comment) {
        throw NotFoundError('Comment');
    }

    // Allow deletion if user is the commentor
    // TODO: Also allow if user is the poll creator?
    if (comment.commentorId !== userId) {
        const lang = await getUserLanguage(userId);
        throw new Error(getErrorText(lang, 'notAuthorized'));
    }

    await prisma.$transaction(async (tx) => {
        await tx.comment.delete({ where: { id: commentId } });

        // Decrement poll comment count
        await tx.poll.update({
            where: { id: comment.pollId },
            data: { commentCount: { decrement: 1 } }
        });
    });
}

/**
 * Like a comment
 */
export async function likeComment(
    commentId: string,
    userId: string
): Promise<void> {
    const comment = await prisma.comment.findUnique({
        where: { id: commentId },
    });

    if (!comment) {
        throw NotFoundError('Comment');
    }

    // Check if already liked
    const existingLike = await prisma.commentLike.findUnique({
        where: {
            commentId_userId: {
                commentId,
                userId
            }
        }
    });

    if (existingLike) {
        return; // Already liked
    }

    await prisma.$transaction(async (tx) => {
        await tx.commentLike.create({
            data: {
                commentId,
                userId
            }
        });

        await tx.comment.update({
            where: { id: commentId },
            data: { likeCount: { increment: 1 } }
        });
    });

    // Check comment like milestone → Tier 2 (batch)
    const updatedComment = await prisma.comment.findUnique({
        where: { id: commentId },
        select: { likeCount: true, commentorId: true },
    });

    if (updatedComment && updatedComment.commentorId !== userId) {
        if (COMMENT_LIKE_MILESTONES.includes(updatedComment.likeCount)) {
            await processNotificationEvent({
                type: 'COMMENT_LIKE_MILESTONE',
                actorId: userId,
                targetUserId: updatedComment.commentorId,
                commentId,
                data: { milestoneCount: updatedComment.likeCount },
                createdAt: new Date(),
            });
        }
    }
}

/**
 * Unlike a comment
 */
export async function unlikeComment(
    commentId: string,
    userId: string
): Promise<void> {
    const comment = await prisma.comment.findUnique({
        where: { id: commentId },
    });

    if (!comment) {
        throw NotFoundError('Comment');
    }

    // Check if liked
    const existingLike = await prisma.commentLike.findUnique({
        where: {
            commentId_userId: {
                commentId,
                userId
            }
        }
    });

    if (!existingLike) {
        return; // Not liked
    }

    await prisma.$transaction(async (tx) => {
        await tx.commentLike.delete({
            where: {
                commentId_userId: {
                    commentId,
                    userId
                }
            }
        });

        await tx.comment.update({
            where: { id: commentId },
            data: { likeCount: { decrement: 1 } }
        });
    });
}
