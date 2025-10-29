import { Request, Response, NextFunction } from 'express';
import { cache } from '../config/redis';
import { config } from '../config/env';
import logger from '../config/logger';
const generateCacheKey = (req: Request): string => {
  const { path, query } = req;
  const userId = (req as any).user?.id || 'anonymous';
  const queryString = JSON.stringify(query);
  return `cache:${path}:${userId}:${queryString}`;
};
export const cacheMiddleware = (ttl?: number) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    
    if (req.method !== 'GET') {
      return next();
    }
    if (!config.redis.enabled) {
      return next();
    }

    try {
      const cacheKey = generateCacheKey(req);
      const cachedResponse = await cache.get<{ data: unknown; timestamp: string }>(cacheKey);

      if (cachedResponse) {
        logger.debug(`Cache HIT for ${cacheKey}`);
        const responseData = typeof cachedResponse.data === 'object' && cachedResponse.data !== null
          ? { ...cachedResponse.data as Record<string, unknown>, cached: true, cachedAt: cachedResponse.timestamp }
          : { data: cachedResponse.data, cached: true, cachedAt: cachedResponse.timestamp };
        
        res.status(200).json(responseData);
        return;
      }

      logger.debug(`Cache MISS for ${cacheKey}`);
      const originalJson = res.json.bind(res);
      res.json = function (body: unknown) {
        
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const ttlToUse = ttl || config.cache.ttl.default;
          
          cache.set(
            cacheKey,
            {
              data: body,
              timestamp: new Date().toISOString(),
            },
            ttlToUse
          ).catch((err) => {
            logger.error(`Failed to cache response for ${cacheKey}:`, err);
          });
        }
        return originalJson(body);
      };

      next();
    } catch (error) {
      logger.error('Cache middleware error:', error);
      
      next();
    }
  };
};
export const invalidateCache = (patterns: string[]) => {
  return async (_req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!config.redis.enabled) {
        return next();
      }

      for (const pattern of patterns) {
        const deletedCount = await cache.delPattern(`cache:${pattern}*`);
        if (deletedCount > 0) {
          logger.info(`Invalidated ${deletedCount} cache entries matching pattern: ${pattern}`);
        }
      }

      next();
    } catch (error) {
      logger.error('Cache invalidation error:', error);
      
      next();
    }
  };
};
export const cacheConfigs = {
  
  events: cacheMiddleware(config.cache.ttl.events),
  users: cacheMiddleware(config.cache.ttl.users),
  default: cacheMiddleware(config.cache.ttl.default),
  short: cacheMiddleware(60),
  long: cacheMiddleware(3600),
};
export const invalidationPatterns = {
  
  events: ['/api/events'],
  event: (eventId: number) => [`/api/events/${eventId}`],
  users: ['/api/users', '/api/auth'],
  reservations: ['/api/reservations', '/api/paid-reservations'],
  wishlist: ['/api/wishlist'],
  loyaltyPoints: ['/api/loyalty-points'],
  all: [''],
};

export default cacheMiddleware;
