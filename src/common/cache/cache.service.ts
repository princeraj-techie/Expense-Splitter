import redisClient, { isRedisReady } from '../../config/redis';
import config from '../../config/config';
import logger from '../../config/logger';

export type CacheStatus = 'HIT' | 'MISS' | 'BYPASS';

const PREFIX = 'es';

const userVersionKey = (userId: string) => `${PREFIX}:u:${userId}:ver`;

/**
 * Versioned Redis cache service.
 * Each user owns a monotonic cache version integer; invalidating all cached
 * reads (members, paginated expenses, balances, settlements) is an atomic O(1) INCR.
 * Falls back transparently to PostgreSQL when Redis is offline.
 */
export const cacheService = {
  async getUserVersion(userId: string): Promise<string> {
    if (!isRedisReady()) return '0';
    try {
      const key = userVersionKey(userId);
      const current = await redisClient.get(key);
      if (current) return current;
      await redisClient.set(key, '1', 'EX', 86400);
      return '1';
    } catch {
      return '0';
    }
  },

  async invalidateUserCache(userId: string): Promise<void> {
    if (!isRedisReady()) return;
    try {
      const key = userVersionKey(userId);
      const next = await redisClient.incr(key);
      await redisClient.expire(key, 86400);
      logger.debug(`Invalidated Redis cache for user ${userId} (v${next})`);
    } catch (err) {
      logger.warn(`Failed to invalidate Redis cache for user ${userId}: ${(err as Error).message}`);
    }
  },

  async getOrSet<T>(
    userId: string,
    scope: string,
    fetcher: () => Promise<T>,
    ttlSeconds = config.cache.ttlSeconds,
  ): Promise<{ data: T; cacheStatus: CacheStatus }> {
    if (!isRedisReady()) {
      const data = await fetcher();
      return { data, cacheStatus: 'BYPASS' };
    }

    try {
      const version = await this.getUserVersion(userId);
      const key = `${PREFIX}:u:${userId}:v${version}:${scope}`;
      const cached = await redisClient.get(key);
      if (cached !== null) {
        return { data: JSON.parse(cached) as T, cacheStatus: 'HIT' };
      }

      const data = await fetcher();
      await redisClient.set(key, JSON.stringify(data), 'EX', ttlSeconds);
      return { data, cacheStatus: 'MISS' };
    } catch (err) {
      logger.warn(`Redis cache fallback for ${scope}: ${(err as Error).message}`);
      const data = await fetcher();
      return { data, cacheStatus: 'BYPASS' };
    }
  },
};
