import app from './app';
import config from './config/config';
import logger from './config/logger';
import prisma from './config/prisma';
import redisClient, { connectRedis } from './config/redis';

let server: ReturnType<typeof app.listen> | undefined;

async function connectDatabaseWithRetry(maxAttempts = 3) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await prisma.$connect();
      return;
    } catch (error) {
      if (attempt === maxAttempts) {
        throw error;
      }
      logger.warn(
        `PostgreSQL connection attempt ${attempt}/${maxAttempts} failed (${(error as Error).message}). Retrying...`,
      );
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }
}

async function bootstrap() {
  await connectDatabaseWithRetry();
  logger.info('Connected to PostgreSQL via Prisma');

  void connectRedis();

  server = app.listen(config.port, () => {
    logger.info(`Expense Splitter API listening on port ${config.port}`);
  });
}

const shutdown = async (signal: string, exitCode = 0) => {
  logger.info(`${signal} received, shutting down gracefully...`);
  try {
    if (server) {
      await new Promise<void>((resolve) => server!.close(() => resolve()));
    }
    await prisma.$disconnect();
    if (redisClient.status !== 'end') {
      redisClient.disconnect();
    }
    logger.info('PostgreSQL and Redis connections closed');
  } catch (err) {
    logger.error(`Error during shutdown: ${(err as Error).message}`);
  } finally {
    process.exit(exitCode);
  }
};

process.on('uncaughtException', (error: Error) => {
  logger.error(error);
  void shutdown('uncaughtException', 1);
});

process.on('unhandledRejection', (error: Error) => {
  logger.error(error);
  void shutdown('unhandledRejection', 1);
});

process.on('SIGTERM', () => void shutdown('SIGTERM', 0));
process.on('SIGINT', () => void shutdown('SIGINT', 0));

bootstrap().catch((error: Error) => {
  logger.error(`Failed to start server: ${error.message}`);
  void shutdown('bootstrapError', 1);
});
