import { Request, Response, NextFunction } from 'express';
import { Role } from '../types';
import { getCurrentUser, isAuthenticated } from './auth';
import logger from '../config/logger';

/**
 * Authorization middleware factory
 * Creates middleware that checks if user has required role(s)
 * 
 * @param allowedRoles - Array of roles that are allowed to access the route
 * @returns Express middleware function
 * 
 * @example
 * // Only admins can access
 * router.get('/admin', authenticate, authorize([Role.ADMIN]), handler);
 * 
 * // Both users and admins can access
 * router.get('/users', authenticate, authorize([Role.USER, Role.ADMIN]), handler);
 */
export const authorize = (allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      // Check if user is authenticated
      if (!isAuthenticated(req)) {
        logger.warn('Authorization failed: User not authenticated');
        res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
        return;
      }

      const user = getCurrentUser(req);

      // Check if user has at least one of the allowed roles
      const hasRequiredRole = user.roles.some((role) =>
        allowedRoles.includes(role)
      );

      if (!hasRequiredRole) {
        logger.warn(
          `Authorization failed: User ${user.userId} lacks required role. ` +
          `Required: [${allowedRoles.join(', ')}], Has: [${user.roles.join(', ')}]`
        );
        res.status(403).json({
          success: false,
          message: 'Access denied. Insufficient permissions.',
        });
        return;
      }

      logger.info(
        `Authorization successful: User ${user.userId} has role(s) [${user.roles.join(', ')}]`
      );
      return next();
    } catch (error) {
      logger.error('Authorization error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal authorization error',
      });
      return;
    }
  };
};

/**
 * Middleware that requires ADMIN role
 * Shorthand for authorize([Role.ADMIN])
 */
export const requireAdmin = authorize([Role.ADMIN]);

/**
 * Middleware that requires USER role (most common)
 * Shorthand for authorize([Role.USER])
 */
export const requireUser = authorize([Role.USER]);

/**
 * Middleware that allows both USER and ADMIN roles
 */
export const requireAuthenticated = authorize([Role.USER, Role.ADMIN]);

/**
 * Check if user has a specific role
 * @param req - Express request
 * @param role - Role to check
 * @returns True if user has the role
 */
export const hasRole = (req: Request, role: Role): boolean => {
  if (!isAuthenticated(req)) {
    return false;
  }

  try {
    const user = getCurrentUser(req);
    return user.roles.includes(role);
  } catch (error) {
    return false;
  }
};

/**
 * Check if user is admin
 * @param req - Express request
 * @returns True if user is admin
 */
export const isAdmin = (req: Request): boolean => {
  return hasRole(req, Role.ADMIN);
};

/**
 * Check if user is the owner of a resource
 * Useful for endpoints where users can only access their own resources
 * 
 * @param req - Express request
 * @param resourceUserId - User ID of the resource owner
 * @returns True if user owns the resource or is admin
 */
export const isOwnerOrAdmin = (req: Request, resourceUserId: number): boolean => {
  if (!isAuthenticated(req)) {
    return false;
  }

  try {
    const user = getCurrentUser(req);
    return user.userId === resourceUserId || user.roles.includes(Role.ADMIN);
  } catch (error) {
    return false;
  }
};

/**
 * Middleware that requires user to be the owner of a resource OR admin
 * The resource user ID should be in req.params.userId
 * 
 * @example
 * router.get('/users/:userId/profile', authenticate, requireOwnerOrAdmin, handler);
 */
export const requireOwnerOrAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    if (!isAuthenticated(req)) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    const user = getCurrentUser(req);
    const resourceUserId = parseInt(req.params.userId || req.params.uid || req.params.id);

    if (isNaN(resourceUserId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
      return;
    }

    if (!isOwnerOrAdmin(req, resourceUserId)) {
      logger.warn(
        `Access denied: User ${user.userId} tried to access resource owned by ${resourceUserId}`
      );
      res.status(403).json({
        success: false,
        message: 'Access denied. You can only access your own resources.',
      });
      return;
    }

    return next();
  } catch (error) {
    logger.error('Owner/Admin authorization error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal authorization error',
    });
    return;
  }
};







