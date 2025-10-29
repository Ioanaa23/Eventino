
import { Request, Response, NextFunction } from 'express';
import { jwtService } from '../services/jwt.service';
import { userService } from '../services/user.service';
import logger from '../config/logger';
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    
    const authHeader = req.headers.authorization;
    const token = jwtService.extractTokenFromHeader(authHeader);

    if (!token) {
      logger.warn('No token provided in request');
      res.status(401).json({
        success: false,
        message: 'Authentication required. Please provide a valid token.',
      });
      return;
    }
    let decoded;
    try {
      decoded = jwtService.verifyToken(token);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid token';
      logger.warn(`Token verification failed: ${message}`);
      res.status(401).json({
        success: false,
        message: `Authentication failed: ${message}`,
      });
      return;
    }
    const user = await userService.findById(decoded.userId);
    if (!user) {
      logger.warn(`User not found for token: ${decoded.userId}`);
      res.status(401).json({
        success: false,
        message: 'User not found. Please login again.',
      });
      return;
    }
    req.user = {
      id: decoded.userId,
      userId: decoded.userId,
      email: decoded.email,
      roles: decoded.roles,
    };
    logger.info(`User authenticated: ${decoded.userId} (${decoded.email})`);
    return next();
  } catch (error) {
    logger.error('Authentication error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal authentication error',
    });
    return;
  }
};
export const optionalAuthenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = jwtService.extractTokenFromHeader(authHeader);

    if (!token) {
      
      return next();
    }

    try {
      const decoded = jwtService.verifyToken(token);
      const user = await userService.findById(decoded.userId);

      if (user) {
        req.user = {
          id: decoded.userId,
          userId: decoded.userId,
          email: decoded.email,
          roles: decoded.roles,
        };
        logger.info(`Optional auth: User authenticated: ${decoded.userId}`);
      }
    } catch (error) {
      
      logger.warn('Optional auth: Invalid token provided, continuing without user');
    }

    return next();
  } catch (error) {
    logger.error('Optional authentication error:', error);
    
    return next();
  }
};
export const getCurrentUser = (req: Request) => {
  if (!req.user) {
    throw new Error('User not authenticated');
  }
  return req.user;
};
export const isAuthenticated = (req: Request): boolean => {
  return req.user !== undefined;
};
