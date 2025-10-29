import { Request, Response, NextFunction } from 'express';
import { cache } from '../config/redis';
import { config } from '../config/env';
import logger from '../config/logger';

/**
 * Cache key generator based on request
 */
const generateCacheKey = (req: Request): string => {
  const { path, query } = req;
  const userId = (req as any).user?.id || 'anonymous';
  const queryString = JSON.stringify(query);
  return `cache:${path}:${userId}:${queryString}`;
};

/**
 * Cache middleware for GET requests
 * @param ttl - Time to live in seconds (optional, uses default from config)
 */
export const cacheMiddleware = (ttl?: number) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    // Skip caching if Redis is disabled
    if (!config.redis.enabled) {
      return next();
    }

    try {
      const cacheKey = generateCacheKey(req);
      
      // Try to get cached response
      const cachedResponse = await cache.get<{ data: unknown; timestamp: string }>(cacheKey);

      if (cachedResponse) {
        logger.debug(`Cache HIT for ${cacheKey}`);
        
        // Send cached response
        const responseData = typeof cachedResponse.data === 'object' && cachedResponse.data !== null
          ? { ...cachedResponse.data as Record<string, unknown>, cached: true, cachedAt: cachedResponse.timestamp }
          : { data: cachedResponse.data, cached: true, cachedAt: cachedResponse.timestamp };
        
        res.status(200).json(responseData);
        return;
      }

      logger.debug(`Cache MISS for ${cacheKey}`);

      // Store original json method
      const originalJson = res.json.bind(res);

      // Override json method to cache the response
      res.json = function (body: unknown) {
        // Only cache successful responses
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

        // Call original json method
        return originalJson(body);
      };

      next();
    } catch (error) {
      logger.error('Cache middleware error:', error);
      // Continue without caching on error
      next();
    }
  };
};

/**
 * Cache invalidation middleware - clears cache based on patterns
 * @param patterns - Array of cache key patterns to invalidate
 */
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
      // Continue even if invalidation fails
      next();
    }
  };
};

/**
 * Predefined cache configurations for different endpoints
 */
export const cacheConfigs = {
  // Events - 10 minutes
  events: cacheMiddleware(config.cache.ttl.events),
  
  // Users - 15 minutes
  users: cacheMiddleware(config.cache.ttl.users),
  
  // Default - 5 minutes
  default: cacheMiddleware(config.cache.ttl.default),
  
  // Short cache - 1 minute (for frequently changing data)
  short: cacheMiddleware(60),
  
  // Long cache - 1 hour (for rarely changing data)
  long: cacheMiddleware(3600),
};

/**
 * Cache invalidation patterns for different operations
 */
export const invalidationPatterns = {
  // Invalidate all event-related caches
  events: ['/api/events'],
  
  // Invalidate specific event cache
  event: (eventId: number) => [`/api/events/${eventId}`],
  
  // Invalidate user-related caches
  users: ['/api/users', '/api/auth'],
  
  // Invalidate reservations cache
  reservations: ['/api/reservations', '/api/paid-reservations'],
  
  // Invalidate wishlist cache
  wishlist: ['/api/wishlist'],
  
  // Invalidate loyalty points cache
  loyaltyPoints: ['/api/loyalty-points'],
  
  // Invalidate all caches
  all: [''],
};

export default cacheMiddleware;

