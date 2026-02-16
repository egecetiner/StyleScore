import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load environment-specific .env file based on NODE_ENV
// Usage: NODE_ENV=production tsx watch src/server.ts  (for prod db)
//        NODE_ENV=development tsx watch src/server.ts  (for local db, default)
const envFile = process.env.NODE_ENV === 'production'
  ? '.env.production'
  : '.env.development';

const envPath = path.resolve(__dirname, '../../', envFile);
dotenv.config({ path: envPath });

console.log(`📋 Environment: ${process.env.NODE_ENV || 'development'} (loaded ${envFile})`);

const envSchema = z.object({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default('3000'),
  HOST: z.string().default('0.0.0.0'),

  // Database
  DATABASE_URL: z.string().url(),

  // Redis
  REDIS_URL: z.string().url(),

  // Firebase
  FIREBASE_PROJECT_ID: z.string(),
  FIREBASE_PRIVATE_KEY: z.string(),
  FIREBASE_CLIENT_EMAIL: z.string().email(),

  // Sentry
  SENTRY_DSN: z.string().optional(),

  // PostHog
  POSTHOG_API_KEY: z.string().optional(),
  POSTHOG_HOST: z.string().url().optional(),

  // Security
  CORS_ORIGINS: z.string().default('http://localhost:8081'),
  RATE_LIMIT_MAX: z.string().transform(Number).default('100'),
  RATE_LIMIT_WINDOW_MS: z.string().transform(Number).default('60000'),

  // Socket.io
  SOCKET_CORS_ORIGINS: z.string().default('http://localhost:8081'),

  // Google Cloud Storage
  GCS_BUCKET_NAME: z.string().optional().default('stylescore'),
  GCS_PROJECT_ID: z.string().optional(),

  // OneSignal
  ONESIGNAL_APP_ID: z.string(),
  ONESIGNAL_API_KEY: z.string(),
});

const parseEnv = () => {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error('❌ Invalid environment variables:');
    console.error(parsed.error.flatten().fieldErrors);
    throw new Error('Invalid environment variables');
  }

  return parsed.data;
};

export const config = parseEnv();

export const isDev = config.NODE_ENV === 'development';
export const isProd = config.NODE_ENV === 'production';
export const isTest = config.NODE_ENV === 'test';
