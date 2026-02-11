import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { redis, RedisKeys } from '../config/redis.js';
import { verifyFirebaseToken } from '../config/firebase.js';
import { prisma } from '../config/database.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';
import { chatHandler } from './chat.handler.js';
import { notificationHandler } from './notification.handler.js';
import Redis from 'ioredis';

export interface AuthenticatedSocket extends Socket {
    userId: string;
}

export function setupSocketIO(server: HttpServer): Server {
    const io = new Server(server, {
        cors: {
            origin: config.SOCKET_CORS_ORIGINS.split(','),
            credentials: true,
        },
        pingTimeout: 60000,
        pingInterval: 25000,
    });

    // Setup Redis adapter for horizontal scaling
    const pubClient = new Redis(config.REDIS_URL);
    const subClient = pubClient.duplicate();

    io.adapter(createAdapter(pubClient, subClient));

    // Authentication middleware
    io.use(async (socket, next) => {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error('Authentication required'));
        }

        const decoded = await verifyFirebaseToken(token);

        if (!decoded) {
            return next(new Error('Invalid token'));
        }

        // Attach user ID to socket
        (socket as AuthenticatedSocket).userId = decoded.uid;
        next();
    });

    io.on('connection', async (socket: Socket) => {
        const authSocket = socket as AuthenticatedSocket;
        const userId = authSocket.userId;

        logger.info({ userId, socketId: socket.id }, 'Socket connected');

        // Store socket ID in Redis for user
        await redis.sadd(RedisKeys.userSockets(userId), socket.id);
        await redis.set(RedisKeys.userOnline(userId), '1', 'EX', 300); // 5 min expiry

        // Track last active time in Redis for notification seen-filter
        await redis.set(RedisKeys.userLastActive(userId), Date.now().toString());
        // Also update DB (fire-and-forget)
        prisma.user.update({
            where: { id: userId },
            data: { lastActiveAt: new Date() },
        }).catch(() => { /* ignore */ });

        // Join user's personal room
        socket.join(`user:${userId}`);

        // Register event handlers
        chatHandler(io, authSocket);
        notificationHandler(io, authSocket);

        // Handle disconnection
        socket.on('disconnect', async () => {
            logger.info({ userId, socketId: socket.id }, 'Socket disconnected');

            // Remove socket from user's socket set
            await redis.srem(RedisKeys.userSockets(userId), socket.id);

            // Check if user has any other active sockets
            const remainingSockets = await redis.scard(RedisKeys.userSockets(userId));
            if (remainingSockets === 0) {
                await redis.del(RedisKeys.userOnline(userId));
                // Flush last active time to DB on full disconnect
                const lastActiveStr = await redis.get(RedisKeys.userLastActive(userId));
                if (lastActiveStr) {
                    prisma.user.update({
                        where: { id: userId },
                        data: { lastActiveAt: new Date(parseInt(lastActiveStr, 10)) },
                    }).catch(() => { /* ignore */ });
                }
            }
        });

        // Heartbeat to keep online status updated
        socket.on('heartbeat', async () => {
            await redis.set(RedisKeys.userOnline(userId), '1', 'EX', 300);
            // Update last active time in Redis for notification seen-filter
            await redis.set(RedisKeys.userLastActive(userId), Date.now().toString());
        });
    });

    logger.info('Socket.io server initialized with Redis adapter');

    return io;
}

/**
 * Send a notification to a specific user
 */
export async function emitToUser(
    io: Server,
    userId: string,
    event: string,
    data: unknown
): Promise<void> {
    io.to(`user:${userId}`).emit(event, data);
}

/**
 * Check if a user is online
 */
export async function isUserOnline(userId: string): Promise<boolean> {
    const status = await redis.get(RedisKeys.userOnline(userId));
    return status === '1';
}
