import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';
export const performanceMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = Date.now();
  const originalEnd = res.end.bind(res);
  res.end = function (...args: any[]) {
    const duration = Date.now() - startTime;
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
    res.setHeader('X-Response-Time', `${duration}ms`);
    return originalEnd(...args);
  };

  next();
};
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
export const securityHeadersMiddleware = (_req: Request, res: Response, next: NextFunction): void => {
  
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.removeHeader('X-Powered-By');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  next();
};
export const hstsMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  
  next();
};

export default performanceMiddleware;






