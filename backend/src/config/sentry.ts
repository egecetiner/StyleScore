import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';
import { config, isProd } from './index.js';
import { logger } from '../utils/logger.js';
import type { FastifyInstance } from 'fastify';

export function initSentry(): void {
  if (!config.SENTRY_DSN) {
    logger.warn('⚠️ Sentry DSN not configured, error tracking disabled');
    return;
  }

  Sentry.init({
    dsn: config.SENTRY_DSN,
    environment: config.NODE_ENV,
    integrations: [nodeProfilingIntegration()],
    // Tracing - capture transactions
    tracesSampleRate: isProd ? 0.1 : 1.0, // 10% in prod, 100% in dev
    // Profiling - profile during active traces
    profileSessionSampleRate: isProd ? 0.1 : 1.0,
    profileLifecycle: 'trace',
    // Send default PII data (IP addresses, etc.)
    sendDefaultPii: true,
    // Ignore specific errors
    ignoreErrors: [
      'User not found',
      'User not found in database',
      /User not found/i,
      'Profile not found',
    ],
  });

  logger.info('✅ Sentry initialized');
}

export function setupSentryFastifyErrorHandler(app: FastifyInstance): void {
  if (!config.SENTRY_DSN) {
    return;
  }
  Sentry.setupFastifyErrorHandler(app);
  logger.info('✅ Sentry Fastify error handler registered');
}

export { Sentry };
