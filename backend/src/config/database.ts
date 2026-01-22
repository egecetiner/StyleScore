import { PrismaClient } from '@prisma/client';
import { isDev } from './index.js';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
    globalForPrisma.prisma ||
    new PrismaClient({
        log: isDev ? ['query', 'info', 'warn', 'error'] : ['error'],
    });

if (isDev) globalForPrisma.prisma = prisma;

export async function connectDatabase(): Promise<void> {
    try {
        await prisma.$connect();
        console.info('✅ Database connected successfully');
    } catch (error) {
        console.error('❌ Database connection failed:', error);
        throw error;
    }
}

export async function disconnectDatabase(): Promise<void> {
    await prisma.$disconnect();
    console.info('📤 Database disconnected');
}
