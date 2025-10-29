import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { isRedisConnected } from '../config/redis';
import { config } from '../config/env';
import logger from '../config/logger';

const prisma = new PrismaClient();

/**
 * Basic health check
 */
export const basicHealthCheck = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    environment: config.env,
  });
};

/**
 * Detailed health check with DB and Redis connectivity
 */
export const detailedHealthCheck = async (_req: Request, res: Response): Promise<void> => {
  const startTime = Date.now();
  const checks: Record<string, { status: 'healthy' | 'unhealthy'; message?: string; duration?: number }> = {};

  // Check Database
  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbDuration = Date.now() - dbStart;
    
    checks.database = {
      status: 'healthy',
      message: 'PostgreSQL connection successful',
      duration: dbDuration,
    };
  } catch (error) {
    logger.error('Database health check failed:', error);
    checks.database = {
      status: 'unhealthy',
      message: error instanceof Error ? error.message : 'Database connection failed',
    };
  }

  // Check Redis
  if (config.redis.enabled) {
    try {
      const redisStart = Date.now();
      const redisHealthy = await isRedisConnected();
      const redisDuration = Date.now() - redisStart;
      
      checks.redis = {
        status: redisHealthy ? 'healthy' : 'unhealthy',
        message: redisHealthy ? 'Redis connection successful' : 'Redis connection failed',
        duration: redisDuration,
      };
    } catch (error) {
      logger.error('Redis health check failed:', error);
      checks.redis = {
        status: 'unhealthy',
        message: error instanceof Error ? error.message : 'Redis connection failed',
      };
    }
  } else {
    checks.redis = {
      status: 'healthy',
      message: 'Redis disabled',
    };
  }

  // Calculate overall health
  const allHealthy = Object.values(checks).every((check) => check.status === 'healthy');
  const totalDuration = Date.now() - startTime;

  const statusCode = allHealthy ? 200 : 503;

  res.status(statusCode).json({
    success: allHealthy,
    message: allHealthy ? 'All systems operational' : 'Some systems are unhealthy',
    timestamp: new Date().toISOString(),
    environment: config.env,
    uptime: process.uptime(),
    totalDuration,
    checks,
    system: {
      nodeVersion: process.version,
      platform: process.platform,
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        unit: 'MB',
      },
    },
  });
};

/**
 * Readiness probe (for Kubernetes/Docker)
 */
export const readinessCheck = async (_req: Request, res: Response): Promise<void> => {
  try {
    // Check if database is ready
    await prisma.$queryRaw`SELECT 1`;
    
    res.status(200).json({
      success: true,
      message: 'Service is ready',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Readiness check failed:', error);
    res.status(503).json({
      success: false,
      message: 'Service is not ready',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    });
  }
};

/**
 * Liveness probe (for Kubernetes/Docker)
 */
export const livenessCheck = (_req: Request, res: Response): void => {
  // Simple check - if we can respond, we're alive
  res.status(200).json({
    success: true,
    message: 'Service is alive',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
};

export default {
  basicHealthCheck,
  detailedHealthCheck,
  readinessCheck,
  livenessCheck,
};







