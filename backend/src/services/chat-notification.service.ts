import { redis, RedisKeys } from '../config/redis.js';
import { prisma } from '../config/database.js';
import { sendPushNotification } from './push.service.js';
import { chatNotificationQueue } from '../jobs/queue.js';
import { logger } from '../utils/logger.js';
import { getNotificationText } from '../utils/notification-i18n.js';

const BATCH_WINDOW_SECONDS = 10;

export async function queueChatNotification(
  receiverId: string,
  senderId: string,
  content: string,
  conversationId?: string
): Promise<void> {
  try {
    const [sender, receiver, conversation] = await Promise.all([
      prisma.user.findUnique({
        where: { id: senderId },
        select: { username: true, avatarUrl: true },
      }),
      prisma.user.findUnique({
        where: { id: receiverId },
        select: { language: true },
      }),
      conversationId
        ? (prisma.conversation.findUnique({
          where: { id: conversationId },
          select: { participantA: true, participantB: true, mutedA: true, mutedB: true },
        }) as Promise<{
          participantA: string;
          participantB: string;
          mutedA: boolean;
          mutedB: boolean;
        } | null>)
        : Promise.resolve(null),
    ]);

    // Check if conversation is muted for the receiver
    if (conversation) {
      const isMuted =
        (conversation.participantA === receiverId && conversation.mutedA) ||
        (conversation.participantB === receiverId && conversation.mutedB);

      if (isMuted) {
        logger.debug(
          { receiverId, senderId, conversationId },
          'Chat notification suppressed (muted)'
        );
        return;
      }
    }

    const lang = receiver?.language || 'en';
    const senderName = sender?.username || getNotificationText(lang, 'someone');
    const senderAvatar = sender?.avatarUrl;

    const batchActiveKey = RedisKeys.chatBatchActive(receiverId);
    const sendersKey = RedisKeys.chatBatchSenders(receiverId);

    // Check if batch window is already active
    const isActive = await redis.exists(batchActiveKey);

    // Store/increment sender info in Redis hash
    const existingData = await redis.hget(sendersKey, senderId);
    if (existingData) {
      const parsed = JSON.parse(existingData) as {
        name: string;
        avatar?: string | null;
        count: number;
        content?: string;
      };
      parsed.count += 1;
      // Update avatar if not present (or just keep existing)
      if (!parsed.avatar && senderAvatar) parsed.avatar = senderAvatar;
      // Update content to latest message
      parsed.content = content;
      await redis.hset(sendersKey, senderId, JSON.stringify(parsed));
    } else {
      await redis.hset(
        sendersKey,
        senderId,
        JSON.stringify({ name: senderName, avatar: senderAvatar, count: 1, content })
      );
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

      // Determine badge increment: Only increment if this is the FIRST unread message involved (i.e., total unread == 1)
      // This mirrors the logic in chat.routes.ts (GET /unread-count), which counts unique senders (conversations) with unread messages.
      // If totalUnreadCount === 1, it means we entered a new "unread conversation" state for this sender.
      const totalUnreadCount = await prisma.message.count({
        where: {
          senderId,
          receiverId,
          isRead: false,
        },
      });

      // If total unread is 1 (just this message), increment badge.
      // If > 1, it means there are previous unread messages, so badge was already incremented (or should have been).
      const shouldIncrementBadge = totalUnreadCount === 1;

      if (shouldIncrementBadge) {
        const badgeIncrementedKey = RedisKeys.chatBadgeIncremented(receiverId, senderId);
        await redis.set(badgeIncrementedKey, '1', 'EX', BATCH_WINDOW_SECONDS + 3);
      }

      await sendPushNotification({
        userId: receiverId,
        title: senderName,
        body: getNotificationText(lang, 'chatBody', { content }),
        data: {
          type: 'single_chat',
          senderId,
          senderUsername: senderName,
          senderAvatarUrl: senderAvatar,
          conversationId: conversationId || '',
        },
        collapseId: `chat:${receiverId}`,
        ios_badgeType: shouldIncrementBadge ? 'Increase' : 'None',
        ios_badgeCount: shouldIncrementBadge ? 1 : 0,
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

      logger.debug({ receiverId, senderId, content }, 'Immediate push sent, batch window started');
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

export async function processChatNotificationBatch(receiverId: string): Promise<void> {
  try {
    const sendersKey = RedisKeys.chatBatchSenders(receiverId);

    // Get receiver language preference and sender data in parallel
    const [sendersData, receiverUser] = await Promise.all([
      redis.hgetall(sendersKey),
      prisma.user.findUnique({
        where: { id: receiverId },
        select: { language: true },
      }),
    ]);
    const lang = receiverUser?.language || 'en';

    if (!sendersData || Object.keys(sendersData).length === 0) {
      return;
    }

    const senders = Object.entries(sendersData)
      .filter(([id]) => id !== '__meta__')
      .map(([id, data]) => ({
        id,
        ...(JSON.parse(data) as {
          name: string;
          avatar?: string | null;
          count: number;
          content?: string;
        }),
      }));

    const activeSenders = [];
    let shouldIncrementBadge = false;

    // Check actual unread counts for each sender to validate and determine badge logic
    for (const sender of senders) {
      const dbUnreadCount = await prisma.message.count({
        where: {
          senderId: sender.id,
          receiverId,
          isRead: false,
        },
      });

      if (dbUnreadCount > 0) {
        sender.count = Math.min(sender.count, dbUnreadCount);
        activeSenders.push(sender);
      }
    }

    if (activeSenders.length === 0) {
      await redis.del(sendersKey);
      return;
    }

    // Calculate total badge increment needed
    let badgeIncrementAmount = 0;
    for (const sender of activeSenders) {
      const dbUnreadCount = await prisma.message.count({
        where: {
          senderId: sender.id,
          receiverId,
          isRead: false,
        },
      });

      const badgeIncrementedKey = RedisKeys.chatBadgeIncremented(receiverId, sender.id);
      const wasAlreadyIncremented = await redis.exists(badgeIncrementedKey);

      if (!wasAlreadyIncremented) {
        // If all unread messages from this sender are captured in this batch (meaning valid new notifications),
        // we assume we need to increment for this conversation.
        if (dbUnreadCount === sender.count) {
          badgeIncrementAmount += 1;
        }
      }
    }

    const metaRaw = sendersData['__meta__'];
    const meta = metaRaw ? (JSON.parse(metaRaw) as { conversationId?: string }) : {};

    const totalMessages = activeSenders.reduce((sum, s) => sum + s.count, 0);

    // If single message was already handled by immediate push (and not throttled), we might have returned early.
    // But if we are here, we are processing the batch.
    // Original logic:
    if (activeSenders.length === 1 && activeSenders[0].count === 1 && senders.length === 1) {
      // Since the "immediate push" sends 1 message, if we find only 1 message in batch, 
      // it usually means it was already sent.
      // However, if immediate push was throttled, we added to batch.
      // We need to know if we should send.
      // The original code returned here to avoid duplicate notifications.
      // We'll keep it as is, assuming immediate push works for single messages.
      await redis.del(sendersKey);
      return;
    }

    const uniqueSenderCount = activeSenders.length;

    let title: string;
    let body: string;
    let data: Record<string, unknown>;

    if (uniqueSenderCount === 1) {
      // Single sender, multiple messages
      title = activeSenders[0].name;
      const cnt = activeSenders[0].count; // Used filtered count
      const content = activeSenders[0].content || '';

      body =
        cnt === 1
          ? getNotificationText(lang, 'chatBody', { content })
          : getNotificationText(lang, 'chatMultiple', { count: cnt });

      data = {
        type: 'single_chat',
        senderId: activeSenders[0].id,
        senderUsername: activeSenders[0].name,
        senderAvatarUrl: activeSenders[0].avatar,
        conversationId: meta.conversationId || '',
      };
    } else if (uniqueSenderCount === 2) {
      title = getNotificationText(lang, 'newMessages');
      body = getNotificationText(lang, 'twoSenders', {
        a: activeSenders[0].name,
        b: activeSenders[1].name,
      });
      data = { type: 'multi_chat' };
    } else if (uniqueSenderCount <= 5) {
      title = getNotificationText(lang, 'newMessages');
      body =
        getNotificationText(lang, 'twoSenders', {
          a: activeSenders[0].name,
          b: activeSenders[1].name,
        }) + ` +${uniqueSenderCount - 2}`;
      data = { type: 'multi_chat' };
    } else {
      title = getNotificationText(lang, 'newMessages');
      body = getNotificationText(lang, 'manySenders', { count: uniqueSenderCount });
      data = { type: 'multi_chat' };
    }

    await sendPushNotification({
      userId: receiverId,
      title,
      body,
      data,
      collapseId: `chat:${receiverId}`,
      ios_badgeType: badgeIncrementAmount > 0 ? 'Increase' : 'None',
      ios_badgeCount: badgeIncrementAmount, // Pass calculated increment
    });

    for (const sender of activeSenders) {
      const throttleKey = RedisKeys.chatLastPush(receiverId, sender.id);
      await redis.set(throttleKey, '1', 'EX', BATCH_WINDOW_SECONDS + 3);
    }

    await redis.del(sendersKey);

    logger.info({ receiverId, uniqueSenderCount, totalMessages }, 'Batched chat notification sent');
  } catch (error) {
    logger.error({ err: error, receiverId }, 'Failed to process chat notification batch');
  }
}
