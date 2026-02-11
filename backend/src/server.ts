import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { config, isDev } from './config/index.js';
import { connectDatabase, disconnectDatabase, prisma } from './config/database.js';
import { connectRedis, disconnectRedis } from './config/redis.js';
import { initSentry, Sentry, setupSentryFastifyErrorHandler } from './config/sentry.js';
import { initAnalytics, shutdownAnalytics } from './utils/analytics.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { registerRateLimiter } from './middleware/rateLimiter.js';
import { registerRoutes } from './routes/index.js';
import { setupSocketIO } from './sockets/index.js';

import { scheduleLeaderboardJobs, cleanupLeaderboardWorker } from './jobs/leaderboard.job.js';
import { startChatCleanupJob } from './jobs/chatCleanup.js';
import { initializeWorkers, scheduleRecurringJobs, scheduleNotificationJobs } from './jobs/queue.js';
import { setIOInstance } from './services/notification-engine.service.js';
import { setBatchJobIOInstance } from './jobs/notification-batch.job.js';
import { setNotificationServiceIO } from './services/notification.service.js';

// Initialize Sentry first
initSentry();

// Create Fastify instance
const fastify = Fastify({
    logger: isDev
        ? {
            transport: {
                target: 'pino-pretty',
                options: {
                    translateTime: 'HH:MM:ss Z',
                    ignore: 'pid,hostname',
                },
            },
        }
        : true,
    bodyLimit: 104857600, // 100MB limit to support 50MB videos (base64 overhead)
});

// Decorate fastify with prisma for route access
fastify.decorate('prisma', prisma);

// Declare types for decorations
declare module 'fastify' {
    interface FastifyInstance {
        prisma: typeof prisma;
        io: ReturnType<typeof setupSocketIO> | null;
    }
}

async function buildServer() {
    // Decorate with null initially, will be set after socket setup
    fastify.decorate('io', null);

    // Register plugins
    await fastify.register(cors, {
        origin: config.CORS_ORIGINS.split(','),
        credentials: true,
    });

    await fastify.register(helmet, {
        contentSecurityPolicy: false, // Disable for API
    });

    // Rate limiting
    await registerRateLimiter(fastify);

    // Register routes
    await registerRoutes(fastify);

    // Set Sentry error handler (must be before custom error handler)
    setupSentryFastifyErrorHandler(fastify);

    // Set error handler
    fastify.setErrorHandler(errorHandler);

    return fastify;
}

async function start() {
    try {
        // Connect to databases
        await Promise.all([
            connectDatabase(),
            connectRedis(),
        ]);

        // Initialize analytics
        initAnalytics();



        // Schedule leaderboard calculation jobs
        await scheduleLeaderboardJobs();

        // Schedule chat cleanup job
        startChatCleanupJob();

        // Initialize BullMQ workers and schedule recurring jobs
        initializeWorkers();
        await scheduleRecurringJobs();
        await scheduleNotificationJobs();

        // Build and start server
        const app = await buildServer();

        // Setup Socket.io and attach to fastify
        const io = setupSocketIO(app.server);
        app.io = io;

        // Set IO instance for notification engine, batch job, and notification service
        setIOInstance(io);
        setBatchJobIOInstance(io);
        setNotificationServiceIO(io);

        // Graceful shutdown handler
        const shutdown = async (signal: string) => {
            logger.info(`Received ${signal}. Shutting down gracefully...`);

            // Stop accepting new connections
            await app.close();

            // Close Socket.io connections
            io.close();

            // Disconnect from databases
            await Promise.all([
                disconnectDatabase(),
                disconnectRedis(),
                shutdownAnalytics(),

                cleanupLeaderboardWorker(),
            ]);

            logger.info('Graceful shutdown completed');
            process.exit(0);
        };

        // Register shutdown handlers
        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));

        // Handle uncaught errors
        process.on('uncaughtException', (error) => {
            logger.error({ err: error }, 'Uncaught exception');
            Sentry.captureException(error);
            process.exit(1);
        });

        process.on('unhandledRejection', (reason) => {
            logger.error({ err: reason }, 'Unhandled rejection');
            Sentry.captureException(reason);
        });

        // Start listening
        await app.listen({
            port: config.PORT,
            host: config.HOST,
        });

        logger.info(`🚀 Server running at http://${config.HOST}:${config.PORT}`);
        logger.info(`📊 Environment: ${config.NODE_ENV}`);
    } catch (error) {
        logger.error({ err: error }, 'Failed to start server');
        Sentry.captureException(error);
        process.exit(1);
    }
}

// Start the server
start();
