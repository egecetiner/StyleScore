import { FastifyInstance } from 'fastify';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';
import * as userService from '../services/user.service.js';
import * as feedService from '../services/feed.service.js';
import { createUserSchema, updateUserSchema, usernameParamSchema, idParamSchema } from '../types/schemas.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { RateLimits } from '../middleware/rateLimiter.js';
import { prisma } from '../config/database.js';

export async function userRoutes(fastify: FastifyInstance): Promise<void> {
    // Sync user after Firebase auth (create or update)
    fastify.post(
        '/sync',
        {
            preHandler: [authMiddleware, validateBody(createUserSchema)],
            ...RateLimits.auth,
        },
        async (request, reply) => {
            const { uid } = request.user!;
            const body = request.body as {
                email: string;
                username: string;
                gender?: string;
                avatarUrl?: string;
                firebaseCreatedAt?: string;  // ISO date string from Firebase user.metadata.creationTime
            };

            const user = await userService.createUser({
                id: uid,
                email: body.email,
                username: body.username,
                gender: body.gender as any,
                avatarUrl: body.avatarUrl,
                firebaseCreatedAt: body.firebaseCreatedAt ? new Date(body.firebaseCreatedAt) : undefined,
            });

            return reply.send({ success: true, data: user });
        }
    );

    // Get current user profile
    fastify.get(
        '/me',
        { preHandler: [authMiddleware] },
        async (request, reply) => {
            const user = await userService.getUserById(request.user!.uid);

            if (!user) {
                return reply.status(404).send({ success: false, error: 'User not found' });
            }

            return reply.send({ success: true, data: user });
        }
    );

    // Update current user profile
    fastify.patch(
        '/me',
        { preHandler: [authMiddleware, validateBody(updateUserSchema)] },
        async (request, reply) => {
            const user = await userService.updateUser(
                request.user!.uid,
                request.body as any
            );

            return reply.send({ success: true, data: user });
        }
    );

    // Delete current user
    fastify.delete(
        '/me',
        { preHandler: [authMiddleware] },
        async (request, reply) => {
            const userId = request.user!.uid;

            // Get affected users before deletion (followers, following, conversation partners)
            const [followers, following, conversations] = await Promise.all([
                prisma.follow.findMany({
                    where: { followingId: userId },
                    select: { followerId: true }
                }),
                prisma.follow.findMany({
                    where: { followerId: userId },
                    select: { followingId: true }
                }),
                prisma.conversation.findMany({
                    where: {
                        OR: [
                            { participantA: userId },
                            { participantB: userId }
                        ]
                    }
                })
            ]);

            // Delete the user
            await userService.deleteUser(userId);

            // Notify affected users via socket
            if (fastify.io) {
                const affectedUserIds = new Set([
                    ...followers.map(f => f.followerId),
                    ...following.map(f => f.followingId),
                    ...conversations.map(c => c.participantA === userId ? c.participantB : c.participantA)
                ]);

                for (const affectedUserId of affectedUserIds) {
                    fastify.io.to(`user:${affectedUserId}`).emit('user:deleted', {
                        deletedUserId: userId
                    });
                }
            }

            return reply.send({ success: true, message: 'User deleted' });
        }
    );


    // Get user by username
    fastify.get(
        '/username/:username',
        { preHandler: [optionalAuthMiddleware, validateParams(usernameParamSchema)] },
        async (request, reply) => {
            const { username } = request.params as { username: string };
            const viewerId = request.user?.uid;

            const user = await userService.getUserByUsername(username);

            if (!user) {
                return reply.status(404).send({ success: false, error: 'User not found' });
            }

            // Check if target user has blocked the viewer
            if (viewerId && viewerId !== user.id) {
                const blocked = await feedService.isBlockedBy(viewerId, user.id);
                if (blocked) {
                    // Return limited profile info with blocked flag
                    return reply.send({
                        success: true,
                        data: {
                            id: user.id,
                            username: user.username,
                            avatarUrl: user.avatarUrl,
                            isBlocked: true,
                        },
                    });
                }
            }

            // Get profile with follow status if viewer is logged in
            const profile = viewerId ? await userService.getUserProfile(user.id, viewerId) : user;

            return reply.send({ success: true, data: profile });
        }
    );

    // Get user by ID
    fastify.get(
        '/:id',
        { preHandler: [optionalAuthMiddleware, validateParams(idParamSchema)] },
        async (request, reply) => {
            const { id } = request.params as { id: string };
            const viewerId = request.user?.uid;

            // Check if target user has blocked the viewer
            if (viewerId && viewerId !== id) {
                const blocked = await feedService.isBlockedBy(viewerId, id);
                if (blocked) {
                    // Get basic user info for blocked response
                    const basicUser = await userService.getUserById(id);
                    if (!basicUser) {
                        return reply.status(404).send({ success: false, error: 'User not found' });
                    }
                    // Return limited profile info with blocked flag
                    return reply.send({
                        success: true,
                        data: {
                            id: basicUser.id,
                            username: basicUser.username,
                            avatarUrl: basicUser.avatarUrl,
                            isBlocked: true,
                        },
                    });
                }
            }

            const user = await userService.getUserProfile(id, viewerId);

            if (!user) {
                return reply.status(404).send({ success: false, error: 'User not found' });
            }

            return reply.send({ success: true, data: user });
        }
    );

    // Check username availability
    fastify.get(
        '/check-username/:username',
        async (request, reply) => {
            const { username } = request.params as { username: string };
            const isAvailable = await userService.checkUsernameAvailability(username);
            return reply.send({ success: true, data: { available: isAvailable } });
        }
    );

    // Search users
    fastify.get(
        '/search',
        async (request, reply) => {
            const { q, limit } = request.query as { q?: string; limit?: string };

            if (!q || q.length < 2) {
                return reply.send({ success: true, data: [] });
            }

            const users = await userService.searchUsers(q, parseInt(limit || '20'));
            return reply.send({ success: true, data: users });
        }
    );
}
