import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { redis, RedisKeys } from '../config/redis.js';
import { verifyFirebaseToken } from '../config/firebase.js';
import { prisma } from '../config/database.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';
import { chatHandler } from './chat.handler.js';
import { flushQueueToDB } from '../services/notification-engine.service.js';
import { getUnreadCount } from '../services/notification.service.js';
import Redis from 'ioredis';

let ioInstance: Server | null = null;

export function getIoInstance(): Server | null {
    return ioInstance;
}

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

    // Store singleton reference
    ioInstance = io;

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
        await redis.set(RedisKeys.userOnline(userId), '1', 'EX', 3600); // 1 hour

        // Update lastActiveAt in DB (fire-and-forget)
        prisma.user.update({
            where: { id: userId },
            data: { lastActiveAt: new Date() },
        }).catch(() => { /* ignore */ });

        // Join user's personal room
        socket.join(`user:${userId}`);

        // Register event handlers
        chatHandler(io, authSocket);

        // ─── Scenario 3: Flush offline queue on connect ──────────
        try {
            const offlineQueueKey = RedisKeys.offlineBatchQueue(userId);
            const offlineEvents = await redis.lrange(offlineQueueKey, 0, -1);

            if (offlineEvents.length > 0) {
                // Aggregate + save to DB (no push — user is now online)
                await flushQueueToDB(userId, offlineQueueKey, false, false);

                // Clear cron timer
                await redis.del(RedisKeys.cronScheduled(userId));

                logger.debug({ userId, count: offlineEvents.length }, 'Flushed offline queue on connect (Scenario 3)');
            }
        } catch (err) {
            logger.error({ err, userId }, 'Failed to flush offline queue on connect');
        }

        // Emit initial notification unread count on connect
        try {
            const unreadCount = await getUnreadCount(userId);
            io.to(`user:${userId}`).emit('notification:count', { count: unreadCount });
        } catch (err) {
            logger.error({ err, userId }, 'Failed to emit initial notification count');
        }

        // Refresh online status on native ping packets (every 30 min)
        let lastRefresh = Date.now();
        socket.conn.on('packet', async (packet: any) => {
            if (packet.type === 'ping') {
                const now = Date.now();
                if (now - lastRefresh >= 1800000) { // 30 min
                    await redis.expire(RedisKeys.userOnline(userId), 3600);
                    lastRefresh = now;
                }
            }
        });

        // ─── Scenario 2: Flush online queue on disconnect ────────
        socket.on('disconnect', async () => {
            logger.info({ userId, socketId: socket.id }, 'Socket disconnected');

            await redis.srem(RedisKeys.userSockets(userId), socket.id);

            const count = await redis.scard(RedisKeys.userSockets(userId));
            if (count === 0) {
                // All sockets gone → user is fully offline
                await redis.del(RedisKeys.userOnline(userId));

                // Save lastActiveAt to DB
                prisma.user.update({
                    where: { id: userId },
                    data: { lastActiveAt: new Date() },
                }).catch(() => { /* ignore */ });

                // Flush online batch queue to DB (no push — these were online events)
                try {
                    const onlineQueueKey = RedisKeys.onlineBatchQueue(userId);
                    const onlineEvents = await redis.lrange(onlineQueueKey, 0, -1);

                    if (onlineEvents.length > 0) {
                        await flushQueueToDB(userId, onlineQueueKey, false, false);
                        logger.debug({ userId, count: onlineEvents.length }, 'Flushed online queue on disconnect (Scenario 2)');
                    }
                } catch (err) {
                    logger.error({ err, userId }, 'Failed to flush online queue on disconnect');
                }
            }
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
