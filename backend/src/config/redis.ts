import Redis from 'ioredis';
import { config } from './index.js';
import { logger } from '../utils/logger.js';

logger.info({ redisUrl: config.REDIS_URL }, '🔌 Initializing Redis client');

export const redis = new Redis(config.REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy: times => {
    // Retry with exponential backoff, max 30 seconds
    return Math.min(times * 100, 30000);
  },
  lazyConnect: true,
});

redis.on('connect', () => {
  logger.info('✅ Redis connected successfully');
});

redis.on('error', error => {
  logger.error({ err: error }, '❌ Redis connection error');
});

redis.on('close', () => {
  logger.info('📤 Redis connection closed');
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
  chatBadgeIncremented: (receiverId: string, senderId: string) =>
    `chat:badge-incremented:${receiverId}:${senderId}`,
  chatLastPush: (receiverId: string, senderId: string) =>
    `chat:last_push:${receiverId}:${senderId}`,

  // User language preference
  userLanguage: (userId: string) => `user:${userId}:language`,

  // Batch notification queues
  onlineBatchQueue: (userId: string) => `online_batch:${userId}`,
  offlineBatchQueue: (userId: string) => `offline_batch:${userId}`,
  cronScheduled: (userId: string) => `cron_scheduled:${userId}`,
  dailyPush: (userId: string) => `daily_push:${userId}`,
} as const;
