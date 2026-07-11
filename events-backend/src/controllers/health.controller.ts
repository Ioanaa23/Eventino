import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { isRedisConnected } from '../config/redis';
import { config } from '../config/env';
import logger from '../config/logger';

const prisma = new PrismaClient();
export const basicHealthCheck = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    environment: config.env,
  });
};
export const detailedHealthCheck = async (_req: Request, res: Response): Promise<void> => {
  const startTime = Date.now();
  const checks: Record<string, { status: 'healthy' | 'unhealthy'; message?: string; duration?: number }> = {};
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
export const readinessCheck = async (_req: Request, res: Response): Promise<void> => {
  try {
    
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
export const livenessCheck = (_req: Request, res: Response): void => {
  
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






