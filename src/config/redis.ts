import Redis, { RedisOptions } from 'ioredis';
import config from './config';
import logger from './logger';

let lastErrorLoggedAt = 0;

const commonOptions: RedisOptions = {
  maxRetriesPerRequest: 1,
  enableReadyCheck: true,
  enableOfflineQueue: false,
  connectTimeout: 2000,
  lazyConnect: true,
  retryStrategy: (times: number) => Math.min(times * 2000, 15000),
};

const createRedisClient = () => {
  if (config.redis.url) {
    return new Redis(config.redis.url, commonOptions);
  }

  return new Redis({
    ...commonOptions,
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password || undefined,
  });
};

const redisClient = createRedisClient();

redisClient.on('error', (error) => {
  const now = Date.now();
  if (now - lastErrorLoggedAt > 30000) {
    lastErrorLoggedAt = now;
    logger.warn(`Redis unavailable (${error.message}). Server-side cache will bypass until Redis is online.`);
  }
});

redisClient.on('connect', () => {
  logger.info('Connected to Redis');
});

redisClient.on('ready', () => {
  logger.info('Redis is ready for server-side caching');
});

export const connectRedis = async () => {
  try {
    await redisClient.connect();
  } catch {
    // Non-fatal: Redis container may be started independently by the user
  }
};

export const isRedisReady = () => redisClient.status === 'ready';

export default redisClient;
