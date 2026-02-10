import { Server } from 'socket.io';
import { AuthenticatedSocket } from './index.js';
import { prisma } from '../config/database.js';
import { redis, RedisKeys } from '../config/redis.js';
import { logger } from '../utils/logger.js';
import { getConversationId } from '../utils/helpers.js';
import { trackEvent } from '../utils/analytics.js';
import * as feedService from '../services/feed.service.js';
import { queueChatNotification } from '../services/chat-notification.service.js';

interface SendMessagePayload {
    receiverId: string;
    content: string;
    tempId?: string; // Client-side ID for optimistic UI
}


export function chatHandler(io: Server, socket: AuthenticatedSocket): void {
    const userId = socket.userId;

    // On socket connect, mark all undelivered messages to this user as delivered
    (async () => {
        try {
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
                for (const [senderId, messageIds] of Object.entries(bySender)) {
                    io.to(`user:${senderId}`).emit('chat:delivered', {
                        deliveredTo: userId,
                        messageIds,
                    });
                }

                logger.debug({ userId, count: undeliveredMessages.length }, 'Marked messages as delivered on socket connect');
            }
        } catch (error) {
            logger.error({ err: error }, 'Error marking messages as delivered on connect');
        }
    })();

    // Send message
    socket.on('chat:send', async (payload: SendMessagePayload, ack) => {
        try {
            const { receiverId, content, tempId } = payload;

            if (!receiverId || !content) {
                return ack?.({ success: false, error: 'Invalid payload' });
            }

            // Check if receiver exists
            const receiver = await prisma.user.findUnique({
                where: { id: receiverId },
                select: { id: true },
            });

            if (!receiver) {
                return ack?.({ success: false, error: 'Receiver not found' });
            }

            // Check if either user has blocked the other
            const blocked = await feedService.isBlocked(userId, receiverId);
            if (blocked) {
                return ack?.({ success: false, error: 'Cannot send message to this user' });
            }

            // Create message
            const message = await prisma.message.create({
                data: {
                    senderId: userId,
                    receiverId,
                    content,
                },
            });

            // Update or create conversation
            const [participantA, participantB] = [userId, receiverId].sort();
            await prisma.conversation.upsert({
                where: {
                    participantA_participantB: { participantA, participantB },
                },
                create: {
                    participantA,
                    participantB,
                    lastMessage: content.substring(0, 100),
                    lastMessageAt: new Date(),
                },
                update: {
                    lastMessage: content.substring(0, 100),
                    lastMessageAt: new Date(),
                },
            });

            // Send to receiver if online
            io.to(`user:${receiverId}`).emit('chat:message', {
                id: message.id,
                senderId: userId,
                content: message.content,
                createdAt: message.createdAt,
                tempId,
            });

            // Check if receiver is in the chat conversation
            const conversationId = getConversationId(userId, receiverId);
            const receiverPresence = await redis.get(RedisKeys.chatPresence(receiverId));
            const isReceiverInChat = receiverPresence === conversationId;

            // Create notification ONLY if receiver is NOT in the chat
            if (!isReceiverInChat) {
                // DB notification for in-app notification list
                await prisma.notification.create({
                    data: {
                        userId: receiverId,
                        type: 'NEW_MESSAGE',
                        title: 'New Message',
                        body: content.substring(0, 50) + (content.length > 50 ? '...' : ''),
                        data: { senderId: userId, messageId: message.id },
                    },
                });

                // Push notification via OneSignal (batched)
                queueChatNotification(receiverId, userId, conversationId).catch((err) => {
                    logger.error({ err, receiverId, senderId: userId }, 'Failed to queue push notification');
                });
            }

            trackEvent(userId, 'message_sent', { receiverId });

            // Acknowledge to sender
            ack?.({
                success: true,
                data: {
                    id: message.id,
                    tempId,
                    createdAt: message.createdAt,
                },
            });

            logger.debug({ userId, receiverId, messageId: message.id }, 'Message sent');
        } catch (error) {
            logger.error({ err: error }, 'Error sending message');
            ack?.({ success: false, error: 'Failed to send message' });
        }
    });

    // Mark messages as read
    socket.on('chat:read', async (payload: { senderId: string }) => {
        try {
            const { senderId } = payload;

            // Mark all unread messages from sender as read (also mark as delivered if not already)
            await prisma.message.updateMany({
                where: {
                    senderId,
                    receiverId: userId,
                    isRead: false,
                },
                data: { isRead: true, isDelivered: true },
            });

            // Notify sender that messages were read
            io.to(`user:${senderId}`).emit('chat:read', { readerId: userId });
        } catch (error) {
            logger.error({ err: error }, 'Error marking messages as read');
        }
    });

    // Mark messages as delivered (when recipient receives them but hasn't read yet)
    socket.on('chat:delivered', async (payload: { senderId: string; messageIds: string[] }) => {
        try {
            const { senderId, messageIds } = payload;

            // Mark specified messages as delivered
            await prisma.message.updateMany({
                where: {
                    id: { in: messageIds },
                    senderId,
                    receiverId: userId,
                    isDelivered: false,
                },
                data: { isDelivered: true },
            });

            // Notify sender that messages were delivered
            io.to(`user:${senderId}`).emit('chat:delivered', {
                deliveredTo: userId,
                messageIds,
            });

            logger.debug({ userId, senderId, messageIds }, 'Messages marked as delivered');
        } catch (error) {
            logger.error({ err: error }, 'Error marking messages as delivered');
        }
    });

    // Enter chat room (mark as present)
    socket.on('chat:enter', async (payload: { conversationId: string }) => {
        try {
            const { conversationId } = payload;
            await redis.set(RedisKeys.chatPresence(userId), conversationId, 'EX', 300); // 5 min expiry, refreshed by heartbeat or re-enter
        } catch (error) {
            logger.error({ err: error }, 'Error entering chat');
        }
    });

    // Delete message for everyone
    socket.on('chat:delete', async (payload: { messageId: string }, ack) => {
        try {
            const { messageId } = payload;

            if (!messageId) {
                return ack?.({ success: false, error: 'Invalid payload' });
            }

            // Find the message and verify ownership
            const message = await prisma.message.findUnique({
                where: { id: messageId },
                select: { id: true, senderId: true, receiverId: true },
            });

            if (!message) {
                return ack?.({ success: false, error: 'Message not found' });
            }

            // Only the sender can delete the message
            if (message.senderId !== userId) {
                return ack?.({ success: false, error: 'Not authorized to delete this message' });
            }

            // Delete the message
            await prisma.message.delete({
                where: { id: messageId },
            });

            // Update conversation lastMessage if this was the last message
            const [participantA, participantB] = [message.senderId, message.receiverId].sort();
            const lastMessage = await prisma.message.findFirst({
                where: {
                    OR: [
                        { senderId: participantA, receiverId: participantB },
                        { senderId: participantB, receiverId: participantA },
                    ],
                },
                orderBy: { createdAt: 'desc' },
                select: { content: true, createdAt: true },
            });

            await prisma.conversation.update({
                where: {
                    participantA_participantB: { participantA, participantB },
                },
                data: {
                    lastMessage: lastMessage?.content?.substring(0, 100) || null,
                    lastMessageAt: lastMessage?.createdAt || new Date(),
                },
            });

            // Notify the receiver about the deleted message
            io.to(`user:${message.receiverId}`).emit('chat:deleted', {
                messageId,
                deletedBy: userId,
            });

            // Also emit to sender for other devices
            io.to(`user:${userId}`).emit('chat:deleted', {
                messageId,
                deletedBy: userId,
            });

            ack?.({ success: true });
            logger.debug({ userId, messageId }, 'Message deleted');
        } catch (error) {
            logger.error({ err: error }, 'Error deleting message');
            ack?.({ success: false, error: 'Failed to delete message' });
        }
    });

    // Leave chat room
    socket.on('chat:leave', async () => {
        try {
            await redis.del(RedisKeys.chatPresence(userId));
        } catch (error) {
            logger.error({ err: error }, 'Error leaving chat');
        }
    });

    // Handle disconnect to clear presence
    socket.on('disconnect', async () => {
        try {
            await redis.del(RedisKeys.chatPresence(userId));
        } catch (error) {
            logger.error({ err: error }, 'Error clearing presence on disconnect');
        }
    });

}

