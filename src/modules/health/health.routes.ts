import express from 'express';
import prisma from '../../config/prisma';
import { isRedisReady } from '../../config/redis';

const router = express.Router();

router.get('/', async (_req, res) => {
  let postgresStatus: 'up' | 'down' = 'down';
  try {
    await prisma.$queryRaw`SELECT 1`;
    postgresStatus = 'up';
  } catch {
    postgresStatus = 'down';
  }

  const redisStatus = isRedisReady() ? 'up' : 'offline';

  res.status(postgresStatus === 'up' ? 200 : 503).send({
    status: postgresStatus === 'up' ? 'ok' : 'degraded',
    services: {
      postgres: postgresStatus,
      redis: redisStatus,
    },
    timestamp: new Date().toISOString(),
  });
});

export default router;
