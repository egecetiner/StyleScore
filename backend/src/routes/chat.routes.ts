import { FastifyInstance } from 'fastify';
import { authMiddleware } from '../middleware/auth.js';
import { prisma } from '../config/database.js';

import { validateParams, validateQuery } from '../middleware/validate.js';
import { z } from 'zod';
import { decodeCursor, encodeCursor } from '../utils/helpers.js';
import { logger } from '../utils/logger.js';
import * as feedService from '../services/feed.service.js';
import { queueChatNotification } from '../services/chat-notification.service.js';

const idParamSchema = z.object({
    id: z.string().min(1),
});

const userIdParamSchema = z.object({
    userId: z.string().min(1),
});

const paginationSchema = z.object({
    cursor: z.string().optional(),
    limit: z.coerce.number().min(1).max(50).default(20),
});

export async function chatRoutes(fastify: FastifyInstance): Promise<void> {
    // Get all conversations for the authenticated user
    fastify.get(
        '/conversations',
        { preHandler: [authMiddleware, validateQuery(paginationSchema)] },
        async (request, reply) => {
            const userId = request.user!.uid;
            const { cursor, limit } = request.query as { cursor?: string; limit: number };

            const cursorDate = cursor ? (decodeCursor(cursor) as Record<string, string>) : null;
            const parsedCursorDate = cursorDate ? new Date(cursorDate.lastMessageAt) : undefined;

            const conversations = await prisma.conversation.findMany({
                where: {
                    OR: [
                        {
                            participantA: userId,
                            OR: [
                                { deletedAtA: null },
                                { lastMessageAt: { gt: prisma.conversation.fields.deletedAtA } }
                            ]
                        },
                        {
                            participantB: userId,
                            OR: [
                                { deletedAtB: null },
                                { lastMessageAt: { gt: prisma.conversation.fields.deletedAtB } }
                            ]
                        }
                    ],
                    ...(parsedCursorDate && { lastMessageAt: { lt: parsedCursorDate } }),
                },
                orderBy: { lastMessageAt: 'desc' },
                take: limit + 1,
            });

            const hasMore = conversations.length > limit;
            const items = hasMore ? conversations.slice(0, -1) : conversations;

            // Get other participant details for each conversation
            const conversationsWithDetails = await Promise.all(
                items.map(async (conv: any) => {
                    const otherUserId = conv.participantA === userId ? conv.participantB : conv.participantA;
                    const otherUser = await prisma.user.findUnique({
                        where: { id: otherUserId },
                        select: { id: true, username: true, avatarUrl: true },
                    });

                    // Count unread messages
                    const unreadCount = await prisma.message.count({
                        where: {
                            senderId: otherUserId,
                            receiverId: userId,
                            isRead: false,
                        },
                    });

                    const isMuted = conv.participantA === userId ? conv.mutedA : conv.mutedB;

                    return {
                        ...conv,
                        isMuted,
                        otherUser,
                        unreadCount,
                    };
                })
            );

            const nextCursor = hasMore && items.length > 0
                ? encodeCursor({ lastMessageAt: items[items.length - 1].lastMessageAt })
                : null;

            // Mark all undelivered messages to this user as delivered
            const undeliveredMessages = await prisma.message.findMany({
                where: {
                    receiverId: userId,
                    isDelivered: false,
                },
                select: { id: true, senderId: true },
            });

            if (undeliveredMessages.length > 0) {
                // Mark as delivered
                await prisma.message.updateMany({
                    where: {
                        receiverId: userId,
                        isDelivered: false,
                    },
                    data: { isDelivered: true },
                });

                // Group by sender and notify each
                const bySender = undeliveredMessages.reduce((acc, msg) => {
                    if (!acc[msg.senderId]) acc[msg.senderId] = [];
                    acc[msg.senderId].push(msg.id);
                    return acc;
                }, {} as Record<string, string[]>);

                // Notify each sender via socket
                if (fastify.io) {
                    for (const [senderId, messageIds] of Object.entries(bySender)) {
                        fastify.io.to(`user:${senderId}`).emit('chat:delivered', {
                            deliveredTo: userId,
                            messageIds,
                        });
                    }
                }

                logger.debug({ userId, count: undeliveredMessages.length }, 'Marked messages as delivered on conversations fetch');
            }

            return reply.send({
                success: true,
                data: conversationsWithDetails,
                nextCursor,
                hasMore,
            });
        }
    );

    // Get messages in a conversation
    fastify.get(
        '/conversations/:id/messages',
        { preHandler: [authMiddleware, validateParams(idParamSchema), validateQuery(paginationSchema)] },
        async (request, reply) => {
            const userId = request.user!.uid;
            const { id } = request.params as { id: string };
            const { cursor, limit } = request.query as { cursor?: string; limit: number };

            // Verify user is part of this conversation
            const conversation = await prisma.conversation.findUnique({
                where: { id },
            });

            if (!conversation || (conversation.participantA !== userId && conversation.participantB !== userId)) {
                return reply.status(403).send({
                    success: false,
                    error: 'Not authorized to view this conversation',
                });
            }

            const otherUserId = conversation.participantA === userId
                ? conversation.participantB
                : conversation.participantA;

            const cursorDate = cursor ? (decodeCursor(cursor) as Record<string, string>) : null;
            const parsedCursorDate = cursorDate ? new Date(cursorDate.createdAt) : undefined;

            const isParticipantA = conversation.participantA === userId;
            const deletedAt = isParticipantA ? conversation.deletedAtA : conversation.deletedAtB;

            const messages = await prisma.message.findMany({
                where: {
                    OR: [
                        { senderId: userId, receiverId: otherUserId },
                        { senderId: otherUserId, receiverId: userId },
                    ],
                    ...(parsedCursorDate && { createdAt: { lt: parsedCursorDate } }),
                    ...(deletedAt && { createdAt: { gt: deletedAt } }),
                },
                orderBy: { createdAt: 'desc' },
                take: limit + 1,
                include: {
                    sender: {
                        select: { id: true, username: true, avatarUrl: true },
                    },
                },
            });

            // First, get undelivered message IDs to notify sender
            const undeliveredMessages = await prisma.message.findMany({
                where: {
                    senderId: otherUserId,
                    receiverId: userId,
                    isDelivered: false,
                },
                select: { id: true },
            });
            const undeliveredMessageIds = undeliveredMessages.map(m => m.id);

            // Mark messages as delivered and read
            await prisma.message.updateMany({
                where: {
                    senderId: otherUserId,
                    receiverId: userId,
                    isRead: false,
                },
                data: { isRead: true, isDelivered: true },
            });

            // Notify sender about delivery via socket
            if (fastify.io && undeliveredMessageIds.length > 0) {
                fastify.io.to(`user:${otherUserId}`).emit('chat:delivered', {
                    deliveredTo: userId,
                    messageIds: undeliveredMessageIds,
                });
            }

            // Notify sender that messages were read
            if (fastify.io) {
                fastify.io.to(`user:${otherUserId}`).emit('chat:read', { readerId: userId });
            }

            const hasMore = messages.length > limit;
            const items = hasMore ? messages.slice(0, -1) : messages;

            const nextCursor = hasMore && items.length > 0
                ? encodeCursor({ createdAt: items[items.length - 1].createdAt })
                : null;

            return reply.send({
                success: true,
                data: items.reverse(), // Return in chronological order
                nextCursor,
                hasMore,
            });
        }
    );

    // Start or get a conversation with another user
    fastify.post(
        '/conversations/:userId',
        { preHandler: [authMiddleware, validateParams(userIdParamSchema)] },
        async (request, reply) => {
            const currentUserId = request.user!.uid;
            const { userId: otherUserId } = request.params as { userId: string };

            if (currentUserId === otherUserId) {
                return reply.status(400).send({
                    success: false,
                    error: 'Cannot start conversation with yourself',
                });
            }

            // Check if other user exists
            const otherUser = await prisma.user.findUnique({
                where: { id: otherUserId },
                select: { id: true, username: true, avatarUrl: true },
            });

            if (!otherUser) {
                return reply.status(404).send({
                    success: false,
                    error: 'User not found',
                });
            }

            // Check if either user has blocked the other
            const blocked = await feedService.isBlocked(currentUserId, otherUserId);
            if (blocked) {
                return reply.status(403).send({
                    success: false,
                    error: 'Cannot start conversation with this user',
                });
            }

            // Normalize participant order (smaller ID first)
            const [participantA, participantB] = [currentUserId, otherUserId].sort();

            // Find or create conversation
            let conversation = await prisma.conversation.findUnique({
                where: {
                    participantA_participantB: { participantA, participantB },
                },
            });

            if (!conversation) {
                conversation = await prisma.conversation.create({
                    data: { participantA, participantB },
                });
            }

            return reply.send({
                success: true,
                data: {
                    ...conversation,
                    otherUser,
                },
            });
        }
    );

    // Send a message (REST fallback, Socket.io preferred)
    fastify.post(
        '/conversations/:id/messages',
        { preHandler: [authMiddleware, validateParams(idParamSchema)] },
        async (request, reply) => {
            const userId = request.user!.uid;
            const { id } = request.params as { id: string };
            const { content } = request.body as { content: string };

            if (!content || content.trim().length === 0) {
                return reply.status(400).send({
                    success: false,
                    error: 'Message content is required',
                });
            }

            // Verify user is part of this conversation
            const conversation = await prisma.conversation.findUnique({
                where: { id },
            });

            if (!conversation || (conversation.participantA !== userId && conversation.participantB !== userId)) {
                return reply.status(403).send({
                    success: false,
                    error: 'Not authorized to send messages in this conversation',
                });
            }

            const receiverId = conversation.participantA === userId
                ? conversation.participantB
                : conversation.participantA;

            // Check if either user has blocked the other
            const blocked = await feedService.isBlocked(userId, receiverId);
            if (blocked) {
                return reply.status(403).send({
                    success: false,
                    error: 'Cannot send message to this user',
                });
            }

            // Create message and update conversation
            const [message] = await prisma.$transaction([
                prisma.message.create({
                    data: {
                        senderId: userId,
                        receiverId,
                        content: content.trim(),
                    },
                    include: {
                        sender: {
                            select: { id: true, username: true, avatarUrl: true },
                        },
                    },
                }),
                prisma.conversation.update({
                    where: { id },
                    data: {
                        lastMessageAt: new Date(),
                        lastMessage: content.trim().substring(0, 100),
                    },
                }),
            ]);

            // Emit socket event to receiver for real-time delivery
            if (fastify.io) {
                fastify.io.to(`user:${receiverId}`).emit('chat:message', {
                    id: message.id,
                    senderId: userId,
                    content: message.content,
                    createdAt: message.createdAt,
                });
            }

            // Always send push notification — frontend handles in-app suppression
            queueChatNotification(receiverId, userId, id).catch((err) => {
                logger.error({ err, receiverId, senderId: userId }, 'Failed to queue push notification');
            });

            return reply.status(201).send({
                success: true,
                data: message,
            });
        }
    );

    // Get unread chat count
    fastify.get(
        '/unread-count',
        { preHandler: [authMiddleware] },
        async (request, reply) => {
            const userId = request.user!.uid;

            // Get IDs of users whose conversation is muted by the current user
            const mutedConversations = await prisma.conversation.findMany({
                where: {
                    OR: [
                        { participantA: userId, mutedA: true },
                        { participantB: userId, mutedB: true },
                    ],
                },
                select: {
                    participantA: true,
                    participantB: true,
                },
            });

            const mutedSenderIds = mutedConversations.map(c =>
                c.participantA === userId ? c.participantB : c.participantA
            );

            // Count unique senders with unread messages (count conversations, not messages)
            const unreadConversations = await prisma.message.groupBy({
                by: ['senderId'],
                where: {
                    receiverId: userId,
                    isRead: false,
                    senderId: { notIn: mutedSenderIds },
                },
            });

            return reply.send({
                success: true,
                data: { count: unreadConversations.length },
            });
        }
    );

    // Delete a conversation (soft delete for user)
    fastify.delete(
        '/conversations/:id',
        { preHandler: [authMiddleware, validateParams(idParamSchema)] },
        async (request, reply) => {
            const userId = request.user!.uid;
            const { id } = request.params as { id: string };

            // Verify conversation exists and user is part of it
            const conversation = await prisma.conversation.findUnique({
                where: { id },
            });

            if (!conversation || (conversation.participantA !== userId && conversation.participantB !== userId)) {
                return reply.status(403).send({
                    success: false,
                    error: 'Not authorized to delete this conversation',
                });
            }

            // Update deletedAt for the user
            const isParticipantA = conversation.participantA === userId;
            const updateData = isParticipantA ? { deletedAtA: new Date() } : { deletedAtB: new Date() };

            await prisma.conversation.update({
                where: { id },
                data: updateData,
            });

            return reply.send({
                success: true,
                message: 'Conversation deleted',
            });
        }
    );

    // Mute/Unmute a conversation
    fastify.put(
        '/conversations/:id/mute',
        { preHandler: [authMiddleware, validateParams(idParamSchema)] },
        async (request, reply) => {
            const userId = request.user!.uid;
            const { id } = request.params as { id: string };
            const { muted } = request.body as { muted: boolean };

            if (typeof muted !== 'boolean') {
                return reply.status(400).send({
                    success: false,
                    error: 'Muted status must be a boolean',
                });
            }

            // Verify conversation exists and user is part of it
            const conversation = await prisma.conversation.findUnique({
                where: { id },
            });

            if (!conversation || (conversation.participantA !== userId && conversation.participantB !== userId)) {
                return reply.status(403).send({
                    success: false,
                    error: 'Not authorized to update this conversation',
                });
            }

            const isParticipantA = conversation.participantA === userId;
            const updateData = isParticipantA ? { mutedA: muted } : { mutedB: muted };

            await prisma.conversation.update({
                where: { id },
                data: updateData,
            });

            return reply.send({
                success: true,
                message: `Conversation ${muted ? 'muted' : 'unmuted'}`,
            });
        }
    );
}
