import { redis, disconnectRedis } from '../src/config/redis';

async function clearCache() {
    console.log('Connecting to Redis...');
    try {
        await redis.flushall();
        console.log('✅ Redis cache cleared successfully');
    } catch (error) {
        console.error('❌ Error clearing Redis cache:', error);
        process.exit(1);
    } finally {
        await disconnectRedis();
        process.exit(0);
    }
}

clearCache();
