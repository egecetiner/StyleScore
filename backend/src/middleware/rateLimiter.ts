import { FastifyInstance } from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { redis } from '../config/redis.js';
import { config } from '../config/index.js';

/**
 * Register rate limiting plugin with Redis store
 */
export async function registerRateLimiter(fastify: FastifyInstance): Promise<void> {
    // In development, use much higher limits
    const isDev = config.NODE_ENV === 'development';
    const maxRequests = isDev ? 1000 : config.RATE_LIMIT_MAX;
    
    await fastify.register(rateLimit, {
        max: maxRequests,
        timeWindow: config.RATE_LIMIT_WINDOW_MS,
        redis,
        nameSpace: 'ratelimit:',
        skipOnError: true, // Don't fail if Redis is down
        keyGenerator: (request) => {
            // Use user ID if authenticated, otherwise IP
            return request.user?.uid || request.ip;
        },
        errorResponseBuilder: (_request, context) => {
            return {
                success: false,
                error: 'Too Many Requests',
                message: `Rate limit exceeded. Try again in ${Math.ceil(context.ttl / 1000)} seconds.`,
                retryAfter: context.ttl,
            };
        },
    });
}

/**
 * Create a custom rate limiter for specific routes
 */
export function createRouteRateLimit(max: number, timeWindowMs: number) {
    return {
        config: {
            rateLimit: {
                max,
                timeWindow: timeWindowMs,
            },
        },
    };
}

// Pre-configured rate limits for different operations
export const RateLimits = {
    // Authentication - stricter limits
    auth: createRouteRateLimit(10, 60000), // 10 per minute

    // Creating content - moderate limits
    createPoll: createRouteRateLimit(30, 60000), // 30 per minute
    createComment: createRouteRateLimit(60, 60000), // 60 per minute

    // Voting - higher limits
    vote: createRouteRateLimit(120, 60000), // 120 per minute

    // Messaging - moderate limits
    sendMessage: createRouteRateLimit(60, 60000), // 60 per minute

    // Following - moderate limits
    follow: createRouteRateLimit(60, 60000), // 60 per minute
} as const;
