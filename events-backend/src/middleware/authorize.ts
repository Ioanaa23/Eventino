import { Request, Response, NextFunction } from 'express';
import { Role } from '../types';
import { getCurrentUser, isAuthenticated } from './auth';
import logger from '../config/logger';
export const authorize = (allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      
      if (!isAuthenticated(req)) {
        logger.warn('Authorization failed: User not authenticated');
        res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
        return;
      }

      const user = getCurrentUser(req);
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
export const requireAdmin = authorize([Role.ADMIN]);
export const requireUser = authorize([Role.USER]);
export const requireAuthenticated = authorize([Role.USER, Role.ADMIN]);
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
export const isAdmin = (req: Request): boolean => {
  return hasRole(req, Role.ADMIN);
};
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
