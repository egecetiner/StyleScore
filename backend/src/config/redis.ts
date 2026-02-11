import Redis from 'ioredis';
import { config } from './index.js';

export const redis = new Redis(config.REDIS_URL, {
    maxRetriesPerRequest: 3,
    retryStrategy: (times) => {
        // Retry with exponential backoff, max 30 seconds
        return Math.min(times * 100, 30000);
    },
    lazyConnect: true,
});

redis.on('connect', () => {
    console.info('✅ Redis connected successfully');
});

redis.on('error', (error) => {
    console.error('❌ Redis connection error:', error);
});

redis.on('close', () => {
    console.info('📤 Redis connection closed');
});

export async function connectRedis(): Promise<void> {
    try {
        await redis.connect();
    } catch (error) {
        // If already connected, ignore
        if ((error as Error).message?.includes('already')) {
            return;
        }
        throw error;
    }
}

export async function disconnectRedis(): Promise<void> {
    await redis.quit();
}

// Redis key patterns
export const RedisKeys = {
    // Feed keys
    userFollowingFeed: (userId: string) => `feed:following:${userId}`,
    discoverFeed: () => 'feed:discover',

    // Rate limiting
    rateLimit: (identifier: string) => `ratelimit:${identifier}`,

    // Socket sessions
    userSockets: (userId: string) => `sockets:user:${userId}`,

    // Poll vote aggregation (real-time)
    pollVotes: (pollId: string) => `poll:${pollId}:votes`,

    // User online status
    userOnline: (userId: string) => `online:${userId}`,

    // Typing indicators
    typing: (conversationId: string) => `typing:${conversationId}`,

    // Chat notification batching
    chatBatchActive: (receiverId: string) => `chat:batch:${receiverId}:active`,
    chatBatchSenders: (receiverId: string) => `chat:batch:${receiverId}:senders`,
    chatLastPush: (receiverId: string, senderId: string) => `chat:last_push:${receiverId}:${senderId}`,

    // User language preference
    userLanguage: (userId: string) => `user:${userId}:language`,

    // Notification batch queue (15-min window)
    notifBatchQueue: (userId: string) => `notif:batch:${userId}`,
    // Throttled queue (evening digest)
    notifThrottledQueue: (userId: string) => `notif:throttled:${userId}`,
    // Daily push counter (TTL resets at midnight)
    dailyPushCount: (userId: string) => `notif:daily_push:${userId}`,
    // User last active timestamp for seen-filter
    userLastActive: (userId: string) => `user:last_active:${userId}`,
} as const;
