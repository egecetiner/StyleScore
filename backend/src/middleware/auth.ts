import { FastifyRequest, FastifyReply, FastifyInstance } from 'fastify';
import { verifyFirebaseToken } from '../config/firebase.js';
import type { AuthenticatedRequest } from '../types/index.js';

declare module 'fastify' {
    interface FastifyRequest {
        user?: {
            uid: string;
            email?: string;
            firebaseCreatedAt?: Date;
        };
    }
}

/**
 * Authentication middleware - verifies Firebase ID token
 */
export async function authMiddleware(
    request: FastifyRequest,
    reply: FastifyReply
): Promise<void> {
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return reply.status(401).send({
            success: false,
            error: 'Unauthorized',
            message: 'Missing or invalid authorization header',
        });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    const decodedToken = await verifyFirebaseToken(token);

    if (!decodedToken) {
        return reply.status(401).send({
            success: false,
            error: 'Unauthorized',
            message: 'Invalid or expired token',
        });
    }

    // Attach user info to request
    request.user = {
        uid: decodedToken.uid,
        email: decodedToken.email,
    };
}

/**
 * Optional auth middleware - doesn't fail if no token
 */
export async function optionalAuthMiddleware(
    request: FastifyRequest,
    _reply: FastifyReply
): Promise<void> {
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return;
    }

    const token = authHeader.substring(7);
    const decodedToken = await verifyFirebaseToken(token);

    if (decodedToken) {
        request.user = {
            uid: decodedToken.uid,
            email: decodedToken.email,
        };
    }
}

/**
 * Register auth plugin to Fastify
 */
export async function registerAuthPlugin(fastify: FastifyInstance): Promise<void> {
    fastify.decorate('authenticate', authMiddleware);
    fastify.decorate('optionalAuth', optionalAuthMiddleware);
}
