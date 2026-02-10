import { Server } from 'socket.io';
import { AuthenticatedSocket } from './index.js';
import { prisma } from '../config/database.js';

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

            // Always send push notification — frontend handles in-app suppression
            const conversationId = getConversationId(userId, receiverId);
            queueChatNotification(receiverId, userId, conversationId).catch((err) => {
                logger.error({ err, receiverId, senderId: userId }, 'Failed to queue push notification');
            });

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

            // Mark all unread messages from sender as read
            await prisma.message.updateMany({
                where: {
                    senderId,
                    receiverId: userId,
                    isRead: false,
                },
                data: { isRead: true },
            });

            // Notify sender that messages were read
            io.to(`user:${senderId}`).emit('chat:read', { readerId: userId });
        } catch (error) {
            logger.error({ err: error }, 'Error marking messages as read');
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

}

