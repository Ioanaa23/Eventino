/// <reference path="../types/express.d.ts" />
import { Request, Response, NextFunction } from 'express';
import { jwtService } from '../services/jwt.service';
import { userService } from '../services/user.service';
import logger from '../config/logger';

/**
 * Authentication middleware
 * Verifies JWT token and attaches user details to request
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Extract token from Authorization header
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

    // Verify token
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

    // Check if user still exists
    const user = await userService.findById(decoded.userId);
    if (!user) {
      logger.warn(`User not found for token: ${decoded.userId}`);
      res.status(401).json({
        success: false,
        message: 'User not found. Please login again.',
      });
      return;
    }

    // Attach user details to request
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

/**
 * Optional authentication middleware
 * Attaches user if token is provided, but doesn't require it
 */
export const optionalAuthenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = jwtService.extractTokenFromHeader(authHeader);

    if (!token) {
      // No token provided, continue without user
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
      // Invalid token, but we don't fail the request
      logger.warn('Optional auth: Invalid token provided, continuing without user');
    }

    return next();
  } catch (error) {
    logger.error('Optional authentication error:', error);
    // Don't fail the request, just continue without user
    return next();
  }
};

/**
 * Get current user from request
 * Throws error if user is not authenticated
 */
export const getCurrentUser = (req: Request) => {
  if (!req.user) {
    throw new Error('User not authenticated');
  }
  return req.user;
};

/**
 * Check if request has authenticated user
 */
export const isAuthenticated = (req: Request): boolean => {
  return req.user !== undefined;
};

