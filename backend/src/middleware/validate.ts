import { FastifyRequest, FastifyReply } from 'fastify';
import { ZodSchema, ZodError } from 'zod';

/**
 * Create a validation middleware for request body
 */
export function validateBody<T>(schema: ZodSchema<T>) {
    return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
        try {
            request.body = schema.parse(request.body);
        } catch (error) {
            if (error instanceof ZodError) {
                return reply.status(400).send({
                    success: false,
                    error: 'Validation Error',
                    message: 'Invalid request body',
                    details: error.errors.map(e => ({
                        path: e.path.join('.'),
                        message: e.message,
                    })),
                });
            }
            throw error;
        }
    };
}

/**
 * Create a validation middleware for query parameters
 */
export function validateQuery<T>(schema: ZodSchema<T>) {
    return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
        try {
            request.query = schema.parse(request.query) as typeof request.query;
        } catch (error) {
            if (error instanceof ZodError) {
                return reply.status(400).send({
                    success: false,
                    error: 'Validation Error',
                    message: 'Invalid query parameters',
                    details: error.errors.map(e => ({
                        path: e.path.join('.'),
                        message: e.message,
                    })),
                });
            }
            throw error;
        }
    };
}

/**
 * Create a validation middleware for route parameters
 */
export function validateParams<T>(schema: ZodSchema<T>) {
    return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
        try {
            request.params = schema.parse(request.params) as typeof request.params;
        } catch (error) {
            if (error instanceof ZodError) {
                return reply.status(400).send({
                    success: false,
                    error: 'Validation Error',
                    message: 'Invalid route parameters',
                    details: error.errors.map(e => ({
                        path: e.path.join('.'),
                        message: e.message,
                    })),
                });
            }
            throw error;
        }
    };
}
