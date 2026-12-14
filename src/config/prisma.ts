import { PrismaClient } from '@prisma/client';
import config from './config';
import logger from './logger';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log:
      config.env === 'development'
        ? [
            { emit: 'event', level: 'error' },
            { emit: 'event', level: 'warn' },
          ]
        : [{ emit: 'event', level: 'error' }],
  });

prisma.$on('error' as never, (event: { message: string }) => {
  logger.error(`Prisma error: ${event.message}`);
});

if (config.env !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
