import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';

/**
 * Performance monitoring middleware - tracks request duration
 */
export const performanceMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = Date.now();
  
  // Store original end function
  const originalEnd = res.end.bind(res);

  // Override end function to calculate duration
  res.end = function (...args: any[]) {
    const duration = Date.now() - startTime;
    
    // Log slow requests (> 1 second)
    if (duration > 1000) {
      logger.warn(`Slow request detected: ${req.method} ${req.path} took ${duration}ms`, {
        method: req.method,
        path: req.path,
        duration,
        statusCode: res.statusCode,
      });
    } else {
      logger.debug(`Request completed: ${req.method} ${req.path} in ${duration}ms`);
    }

    // Add performance header
    res.setHeader('X-Response-Time', `${duration}ms`);

    // Call original end
    return originalEnd(...args);
  };

  next();
};

/**
 * Request size limiter middleware
 */
export const requestSizeMiddleware = (maxSizeBytes: number = 10 * 1024 * 1024) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const contentLength = parseInt(req.get('content-length') || '0', 10);
    
    if (contentLength > maxSizeBytes) {
      logger.warn(`Request too large: ${contentLength} bytes (max: ${maxSizeBytes})`);
      res.status(413).json({
        success: false,
        message: 'Request entity too large',
        maxSize: `${maxSizeBytes / (1024 * 1024)}MB`,
      });
      return;
    }

    next();
  };
};

/**
 * Add security and performance headers
 */
export const securityHeadersMiddleware = (_req: Request, res: Response, next: NextFunction): void => {
  // Security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Remove server header
  res.removeHeader('X-Powered-By');
  
  // Performance headers
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  next();
};

/**
 * Add HSTS header for HTTPS connections
 */
export const hstsMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  // Only add HSTS if connection is secure
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  
  next();
};

export default performanceMiddleware;







