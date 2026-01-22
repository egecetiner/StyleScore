import { FastifyInstance } from 'fastify';
import { userRoutes } from './users.routes.js';
import { pollRoutes } from './polls.routes.js';
import { feedRoutes } from './feed.routes.js';
import { followRoutes } from './follow.routes.js';
import { notificationRoutes } from './notifications.routes.js';
import { uploadRoutes } from './upload.routes.js';

export async function registerRoutes(fastify: FastifyInstance): Promise<void> {
    // Health check endpoint
    fastify.get('/health', async (_request, reply) => {
        return reply.send({
            status: 'ok',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
        });
    });

    // API v1 routes
    fastify.register(async (api) => {
        // User routes
        api.register(userRoutes, { prefix: '/users' });

        // Poll routes
        api.register(pollRoutes, { prefix: '/polls' });

        // Feed routes
        api.register(feedRoutes, { prefix: '/feed' });

        // Follow routes (nested under users)
        api.register(followRoutes, { prefix: '/users' });

        // Notification routes
        api.register(notificationRoutes, { prefix: '/notifications' });

        // Upload routes
        api.register(uploadRoutes, { prefix: '/upload' });
    }, { prefix: '/api/v1' });
}
