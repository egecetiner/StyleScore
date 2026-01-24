import { FastifyError, FastifyRequest, FastifyReply } from 'fastify';
import { ZodError } from 'zod';
import { Sentry } from '../config/sentry.js';
import { logger } from '../utils/logger.js';
import { isProd } from '../config/index.js';

export interface ApiError extends Error {
    statusCode?: number;
    code?: string;
}

/**
 * Global error handler for Fastify
 */
export function errorHandler(
    error: FastifyError | ApiError | ZodError,
    request: FastifyRequest,
    reply: FastifyReply
): void {
    // Log the error
    logger.error({
        err: error,
        url: request.url,
        method: request.method,
        userId: request.user?.uid,
    });

    // Handle Zod validation errors
    if (error instanceof ZodError) {
        reply.status(400).send({
            success: false,
            error: 'Validation Error',
            message: 'Invalid request data',
            details: error.errors.map(e => ({
                path: e.path.join('.'),
                message: e.message,
            })),
        });
        return;
    }

    // Determine status code
    const statusCode = (error as ApiError).statusCode ||
        (error as FastifyError).statusCode ||
        500;

    // Capture error in Sentry for production
    // Only capture server errors (5xx)
    if (isProd && statusCode >= 500) {
        Sentry.captureException(error, {
            user: request.user ? { id: request.user.uid } : undefined,
            extra: {
                url: request.url,
                method: request.method,
            },
        });
    }

    // Send error response
    reply.status(statusCode).send({
        success: false,
        error: error.name || 'Internal Server Error',
        message: isProd && statusCode === 500
            ? 'An unexpected error occurred'
            : error.message,
    });
}

/**
 * Create a custom API error
 */
export function createError(message: string, statusCode: number, code?: string): ApiError {
    const error = new Error(message) as ApiError;
    error.statusCode = statusCode;
    error.code = code;
    return error;
}

// Common error factories
export const NotFoundError = (resource: string) =>
    createError(`${resource} not found`, 404, 'NOT_FOUND');

export const UnauthorizedError = (message = 'Unauthorized') =>
    createError(message, 401, 'UNAUTHORIZED');

export const ForbiddenError = (message = 'Forbidden') =>
    createError(message, 403, 'FORBIDDEN');

export const BadRequestError = (message: string) =>
    createError(message, 400, 'BAD_REQUEST');

export const ConflictError = (message: string) =>
    createError(message, 409, 'CONFLICT');
