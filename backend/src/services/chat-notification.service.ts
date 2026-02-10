import { redis, RedisKeys } from '../config/redis.js';
import { prisma } from '../config/database.js';
import { sendPushNotification } from './push.service.js';
import { chatNotificationQueue } from '../jobs/queue.js';
import { logger } from '../utils/logger.js';

const BATCH_WINDOW_SECONDS = 10;

/**
 * Queue a chat notification for batching.
 *
 * Rules:
 * - First message → immediate push ("Ahmet size mesaj gönderdi")
 * - Subsequent messages within 30s → just accumulate in Redis
 * - After 30s → BullMQ job sends grouped notification that replaces the first
 */
export async function queueChatNotification(
    receiverId: string,
    senderId: string,
    conversationId?: string
): Promise<void> {
    try {
        // Fetch sender username and avatar for notification
        const sender = await prisma.user.findUnique({
            where: { id: senderId },
            select: { username: true, avatarUrl: true },
        });
        const senderName = sender?.username || 'Birisi';
        const senderAvatar = sender?.avatarUrl;

        const batchActiveKey = RedisKeys.chatBatchActive(receiverId);
        const sendersKey = RedisKeys.chatBatchSenders(receiverId);

        // Check if batch window is already active
        const isActive = await redis.exists(batchActiveKey);

        // Store/increment sender info in Redis hash
        const existingData = await redis.hget(sendersKey, senderId);
        if (existingData) {
            const parsed = JSON.parse(existingData) as { name: string; avatar?: string | null; count: number };
            parsed.count += 1;
            // Update avatar if not present (or just keep existing)
            if (!parsed.avatar && senderAvatar) parsed.avatar = senderAvatar;
            await redis.hset(sendersKey, senderId, JSON.stringify(parsed));
        } else {
            await redis.hset(sendersKey, senderId, JSON.stringify({ name: senderName, avatar: senderAvatar, count: 1 }));
        }
        // Safety TTL on senders hash (auto-cleanup)
        await redis.expire(sendersKey, BATCH_WINDOW_SECONDS + 10);

        // Store conversation metadata for batch processor routing
        if (conversationId) {
            await redis.hset(sendersKey, '__meta__', JSON.stringify({ conversationId }));
        }

        const lastPushKey = RedisKeys.chatLastPush(receiverId, senderId);
        const wasThrottled = await redis.exists(lastPushKey);

        if (!isActive && !wasThrottled) {
            // ── First message (and not throttled): send immediate push ──
            await sendPushNotification({
                userId: receiverId,
                title: senderName,
                body: 'size mesaj gönderdi',
                data: {
                    type: 'single_chat',
                    senderId,
                    senderUsername: senderName,
                    senderAvatarUrl: senderAvatar,
                    conversationId: conversationId || ''
                },
                collapseId: `chat:${receiverId}`,
            });

            // Set throttle key for this sender (13s to overlap with batch window)
            await redis.set(lastPushKey, '1', 'EX', BATCH_WINDOW_SECONDS + 3);

            // Start 30s batch window
            await redis.set(batchActiveKey, '1', 'EX', BATCH_WINDOW_SECONDS);

            // Schedule batch job (deduplicates by jobId)
            await chatNotificationQueue.add(
                'process-chat-batch',
                { receiverId },
                {
                    delay: BATCH_WINDOW_SECONDS * 1000,
                    jobId: `chat-batch-${receiverId}`,
                    removeOnComplete: true,
                    removeOnFail: true,
                }
            );

            logger.debug({ receiverId, senderId }, 'Immediate push sent, batch window started');
        } else {
            // If throttled but no active batch window, we must start one!
            if (!isActive && wasThrottled) {
                await redis.set(batchActiveKey, '1', 'EX', BATCH_WINDOW_SECONDS);
                await chatNotificationQueue.add(
                    'process-chat-batch',
                    { receiverId },
                    {
                        delay: BATCH_WINDOW_SECONDS * 1000,
                        jobId: `chat-batch-${receiverId}`,
                        removeOnComplete: true,
                        removeOnFail: true,
                    }
                );
                logger.debug({ receiverId, senderId }, 'Immediate push throttled, batch window started');
            } else {
                logger.debug({ receiverId, senderId }, 'Message added to active batch window');
            }
        }
    } catch (error) {
        logger.error({ err: error, receiverId, senderId }, 'Failed to queue chat notification');
    }
}

/**
 * Process a batched chat notification after the 30s window expires.
 * Only sends a grouped notification if there were additional messages
 * beyond the first (which was sent immediately).
 */
export async function processChatNotificationBatch(receiverId: string): Promise<void> {
    try {
        const sendersKey = RedisKeys.chatBatchSenders(receiverId);

        // Get all senders from the batch window
        const sendersData = await redis.hgetall(sendersKey);
        if (!sendersData || Object.keys(sendersData).length === 0) {
            return;
        }

        const senders = Object.entries(sendersData)
            .filter(([id]) => id !== '__meta__')
            .map(([id, data]) => ({
                id,
                ...(JSON.parse(data) as { name: string; avatar?: string | null; count: number }),
            }));

        // Filter out senders whose messages have explicitly been read
        // (e.g. user is currently in that chat)
        const activeSenders = [];
        for (const sender of senders) {
            const unreadCount = await prisma.message.count({
                where: {
                    senderId: sender.id,
                    receiverId,
                    isRead: false,
                },
            });
            if (unreadCount > 0) {
                // Determine effective count: min of batch count or total unread
                // (Prevents showing "5 messages" if 4 were read but 1 is new)
                sender.count = Math.min(sender.count, unreadCount);
                activeSenders.push(sender);
            }
        }

        // If no unread messages left from any sender, we stop
        if (activeSenders.length === 0) {
            await redis.del(sendersKey);
            return;
        }
        const metaRaw = sendersData['__meta__'];
        const meta = metaRaw ? JSON.parse(metaRaw) as { conversationId?: string } : {};

        const totalMessages = activeSenders.reduce((sum, s) => sum + s.count, 0);

        // If it's the exact same single message that triggered the immediate push, don't send again.
        // Condition: 
        // 1. Only 1 active sender
        // 2. That sender has only 1 message
        // 3. No other senders were filtered out (senders.length === 1)
        if (activeSenders.length === 1 && activeSenders[0].count === 1 && senders.length === 1) {
            await redis.del(sendersKey);
            return;
        }

        // If only 1 message total, the immediate push already covered it 
        // (unless it was from a different sender than the single-chat push? 
        // No, immediate push is single_chat. If we have >1 total messages or >1 senders, we notify.)
        // But if we filtered down to 1 sender and 1 message?
        // Case: A sent 1 msg (immediate push). B sent 1 msg.
        // Batch has A(1), B(1).
        // User read A.
        // activeSenders = [B(1)].
        // totalMessages = 1.
        // Should we send push? Yes, for B.
        // But the check `if (totalMessages <= 1)` below might return?
        // Immediate push was for A. We need push for B.
        // So we should NOT return if uniqueSenderCount changes?

        // The logic `if (totalMessages <= 1)` assumes "if nothing NEW happened".
        // But here "totalMessages" is calculated from `activeSenders`.
        // If `activeSenders` has different sender than the original one, we must notify.

        // Simpler approach: Just always send if `activeSenders.length > 0`.
        // OneSignal collapses by `collapseId` anyway.
        // If we send "B sent message", it replaces "A sent message".
        // That is correct behavior (A is read, B is new).

        // So I will REMOVE the `if (totalMessages <= 1)` check or modify it.
        // Actually, if `totalMessages === 1` and it's the SAME sender as immediate push, we don't need to send.
        // But tracking "who was immediate" is hard here (redis doesn't say).
        // Redis says `count`.
        // If `count` is 1 and it's 1 sender...
        // Immediate push sent for *first* message of *first* sender.
        // If batch has 1 message from 1 sender, it means NO further messages came.
        // So we don't need push.

        // Wait!
        // Case: A sent 1 msg. Immediate push sent.
        // 10s passes. No other msg.
        // Batch runs. senders=[A(1)].
        // User read A? -> activeSenders=[]. Returns. Correct.
        // User didn't read A? -> activeSenders=[A(1)].
        // totalMessages=1.
        // Code returns. Correct (immediate push handles it).

        // Case: A sent 1 msg. B sent 1 msg.
        // Immediate push sent for A.
        // Batch has A(1), B(1).
        // User read A.
        // activeSenders=[B(1)].
        // totalMessages=1.
        // Code returns? NO! We need to notify for B!
        // Because B didn't get immediate push (batch window was active).

        // So: processing must continue if `activeSenders` contains someone who wasn't the "immediate" one?
        // Or simplified: Just send it. OneSignal de-dupe? OneSignal doesn't de-dupe if content is different.
        // If I send "A sent message" again, it just vibrates again.
        // Maybe fine?
        // But we want to avoid double notification for A.

        // Fix: Only return if `totalMessages <= 1` AND `senders` was NOT filtered?
        // Complex.

        // Let's look at `uniqueSenderCount`.
        const uniqueSenderCount = activeSenders.length;

        // If we have any active senders/messages, we should probably just send the notification 
        // to ensure the state on device is correct (e.g. "B sent message").
        // The only case to skip is: "A sent 1 message" (and immediate push was "A sent 1 message").
        // But if B sent 1 message, immediate push was "A...", now we want "B...".
        // So we skipp logic `if (totalMessages <= 1)` logic entirely?
        // If I skip it, I might send duplicate for A.

        // Compromise: 
        // Check if `activeSenders` has only 1 sender AND that sender has `count === 1`...
        // AND that sender was the one who started the batch?
        // We don't know who started the batch.

        // However, `redis.hgetall` returns senders. One of them triggered `queueChatNotification` with `isActive=false`.
        // We can't distinguish.

        // Let's just remove the early return `if (totalMessages <= 1)`.
        // If A sent 1 message and it's unread, we send "A sent message" again after 10s.
        // Is that bad?
        // "Ahmet mesaj gönderdi" ... 10s later ... "Ahmet mesaj gönderdi".
        // It's a bit annoying but safe.
        // BUT, notice `activeSenders` logic:
        // If I didn't read A, `activeSenders` has A.
        // Only if I read A, A is removed.

        // Ideally we shouldn't spam.
        // But preventing spam vs missing B's notification.
        // Missing B is worse.

        // Let's remove the check.

        let title: string;
        let body: string;
        let data: Record<string, unknown>;

        if (uniqueSenderCount === 1) {
            // Single sender, multiple messages
            title = activeSenders[0].name;
            const cnt = activeSenders[0].count; // Used filtered count
            body = cnt === 1 ? 'size mesaj gönderdi' : `size ${cnt} mesaj gönderdi`;

            data = {
                type: 'single_chat',
                senderId: activeSenders[0].id,
                senderUsername: activeSenders[0].name,
                senderAvatarUrl: activeSenders[0].avatar,
                conversationId: meta.conversationId || ''
            };
        } else if (uniqueSenderCount === 2) {
            title = 'Yeni Mesajlar';
            body = `${activeSenders[0].name} ve ${activeSenders[1].name} mesaj gönderdi`;
            data = { type: 'multi_chat' };
        } else if (uniqueSenderCount <= 5) {
            title = 'Yeni Mesajlar';
            body = `${activeSenders[0].name}, ${activeSenders[1].name} ve ${uniqueSenderCount - 2} kişi daha mesaj gönderdi`;
            data = { type: 'multi_chat' };
        } else {
            title = 'Yeni Mesajlar';
            body = `${uniqueSenderCount} kişiden yeni mesaj ✉️`;
            data = { type: 'multi_chat' };
        }

        // Send grouped push (replaces the immediate one via collapse_id)
        await sendPushNotification({
            userId: receiverId,
            title,
            body,
            data,
            collapseId: `chat:${receiverId}`,
        });

        // Set throttle key for all included senders
        // Use a slightly longer window (13s) to prevent race conditions where
        // a new message arrives exactly when the previous batch ends.
        for (const sender of activeSenders) {
            const throttleKey = RedisKeys.chatLastPush(receiverId, sender.id);
            await redis.set(throttleKey, '1', 'EX', BATCH_WINDOW_SECONDS + 3);
        }

        // Clear batch data
        await redis.del(sendersKey);

        logger.info(
            { receiverId, uniqueSenderCount, totalMessages },
            'Batched chat notification sent'
        );
    } catch (error) {
        logger.error({ err: error, receiverId }, 'Failed to process chat notification batch');
    }
}
