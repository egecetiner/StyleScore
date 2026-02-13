import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

logger.info('📂 Loading database.ts...');
import { isDev } from './index.js';


const globalForPrisma = global as unknown as { prisma: PrismaClient };

console.log('📂 Initializing PrismaClient...');
export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: isDev ? ['query', 'info', 'warn', 'error'] : ['error'],
  });
console.log('✅ PrismaClient initialized');

if (isDev) globalForPrisma.prisma = prisma;

export async function connectDatabase(): Promise<void> {
  try {
    await prisma.$connect();
    logger.info('✅ Database connected successfully');
  } catch (error) {
    logger.error({ err: error }, '❌ Database connection failed');
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
  logger.info('📤 Database disconnected');
}
