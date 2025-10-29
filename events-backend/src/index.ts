import app from './app';
import { config } from './config/env';
import logger from './config/logger';
import prisma from './config/database';
import { closeRedis, isRedisConnected } from './config/redis';
import fs from 'fs';
import path from 'path';

// Create necessary directories
const createDirectories = () => {
  const dirs = [
    config.upload.dir,
    'logs',
  ];

  dirs.forEach((dir) => {
    const dirPath = path.join(__dirname, '..', dir);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
      logger.info(`Created directory: ${dir}`);
    }
  });
};

// Start server
const startServer = async () => {
  try {
    // Create necessary directories
    createDirectories();

    // Test database connection
    await prisma.$connect();
    logger.info('Database connected successfully');

    // Test Redis connection (if enabled)
    if (config.redis.enabled) {
      const redisConnected = await isRedisConnected();
      if (redisConnected) {
        logger.info('Redis connected successfully');
      } else {
        logger.warn('Redis connection failed - caching will be disabled');
      }
    } else {
      logger.info('Redis is disabled - caching will not be available');
    }

    // Start listening
    const server = app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port} in ${config.env} mode`);
      logger.info(`API available at: http://localhost:${config.port}${config.apiPrefix}`);
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      logger.info(`${signal} received, shutting down gracefully`);
      
      server.close(async () => {
        logger.info('HTTP server closed');
        
        // Close Redis connection
        if (config.redis.enabled) {
          await closeRedis();
        }
        
        // Close database connection
        await prisma.$disconnect();
        logger.info('Database connection closed');
        
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error('Forced shutdown due to timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle unhandled rejections
process.on('unhandledRejection', (reason: Error) => {
  logger.error('Unhandled Rejection:', reason);
  throw reason;
});

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Start the server
startServer();


