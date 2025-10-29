import { Request, Response } from 'express';
import { adminService } from '../services/admin.service';
import { userService } from '../services/user.service';
import { asyncHandler } from '../utils/asyncHandler';
import logger from '../config/logger';

/**
 * AdminController
 * Handles HTTP requests for admin panel and management
 * All endpoints are protected and require ADMIN role
 */

/**
 * Get dashboard statistics
 * GET /api/admin/stats/dashboard
 * Admin only
 */
export const getDashboardStats = asyncHandler(
  async (req: Request, res: Response) => {
    logger.info(`GET /api/admin/stats/dashboard - User: ${req.user?.userId}`);

    const stats = await adminService.getDashboardStats();

    res.status(200).json({
      success: true,
      data: stats,
    });
  }
);

/**
 * Get user statistics
 * GET /api/admin/stats/users
 * Admin only
 */
export const getUserStats = asyncHandler(
  async (req: Request, res: Response) => {
    logger.info(`GET /api/admin/stats/users - User: ${req.user?.userId}`);

    const stats = await adminService.getUserStats();

    res.status(200).json({
      success: true,
      data: stats,
    });
  }
);

/**
 * Get event statistics
 * GET /api/admin/stats/events
 * Admin only
 */
export const getEventStats = asyncHandler(
  async (req: Request, res: Response) => {
    logger.info(`GET /api/admin/stats/events - User: ${req.user?.userId}`);

    const stats = await adminService.getEventStats();

    res.status(200).json({
      success: true,
      data: stats,
    });
  }
);

/**
 * Get reservation statistics
 * GET /api/admin/stats/reservations
 * Admin only
 */
export const getReservationStats = asyncHandler(
  async (req: Request, res: Response) => {
    logger.info(`GET /api/admin/stats/reservations - User: ${req.user?.userId}`);

    const stats = await adminService.getReservationStats();

    res.status(200).json({
      success: true,
      data: stats,
    });
  }
);

/**
 * Get all users with pagination
 * GET /api/admin/users?page=1&limit=50
 * Admin only
 */
export const getAllUsers = asyncHandler(
  async (req: Request, res: Response) => {
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 50;

    logger.info(`GET /api/admin/users - Page: ${page}, Limit: ${limit}`);

    const result = await adminService.getAllUsers(page, limit);

    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

/**
 * Delete a user
 * DELETE /api/admin/users/:userId
 * Admin only
 */
export const deleteUser = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = Number(req.params.userId);

    logger.info(`DELETE /api/admin/users/${userId} - Admin: ${req.user?.userId}`);

    // Nu permite admin să se șteargă singur
    if (userId === req.user?.userId) {
      res.status(400).json({
        success: false,
        message: 'You cannot delete your own account as admin',
      });
      return;
    }

    const result = await adminService.deleteUser(userId);

    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

/**
 * Update user role
 * PUT /api/admin/users/:userId/role
 * Body: { roles: ['USER'] | ['ADMIN'] | ['USER', 'ADMIN'] }
 * Admin only
 */
export const updateUserRole = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = Number(req.params.userId);
    const { roles } = req.body;

    logger.info(`PUT /api/admin/users/${userId}/role - New roles: ${roles}`);

    // Validare
    if (!roles || !Array.isArray(roles)) {
      res.status(400).json({
        success: false,
        message: 'Roles must be an array',
      });
      return;
    }

    const validRoles = roles.every((role: string) =>
      ['USER', 'ADMIN'].includes(role)
    );

    if (!validRoles) {
      res.status(400).json({
        success: false,
        message: 'Invalid roles. Must be USER or ADMIN',
      });
      return;
    }

    const updatedUser = await adminService.updateUserRole(userId, roles);

    res.status(200).json({
      success: true,
      data: updatedUser,
    });
  }
);

/**
 * Get detailed event report
 * GET /api/admin/events/:eventId/report
 * Admin only
 */
export const getEventReport = asyncHandler(
  async (req: Request, res: Response) => {
    const eventId = Number(req.params.eventId);

    logger.info(`GET /api/admin/events/${eventId}/report - User: ${req.user?.userId}`);

    const report = await adminService.getEventReport(eventId);

    res.status(200).json({
      success: true,
      data: report,
    });
  }
);

/**
 * Create new user
 * POST /api/admin/users
 * Body: { email: string, password: string, roles?: string[] }
 * Admin only
 */
export const createUser = asyncHandler(
  async (req: Request, res: Response) => {
    const { email, password, roles } = req.body;

    logger.info(`POST /api/admin/users - Creating user: ${email}`);

    // Validare
    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
      return;
    }

    // Validare email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({
        success: false,
        message: 'Invalid email format',
      });
      return;
    }

    // Validare password strength
    if (password.length < 6) {
      res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
      return;
    }

    // Validare roles
    const userRoles = roles || ['USER'];
    const validRoles = userRoles.every((role: string) =>
      ['USER', 'ADMIN'].includes(role)
    );

    if (!validRoles) {
      res.status(400).json({
        success: false,
        message: 'Invalid roles. Must be USER or ADMIN',
      });
      return;
    }

    try {
      const newUser = await userService.createUser(email, password, userRoles);

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: newUser,
      });
    } catch (error: any) {
      if (error.message.includes('already exists')) {
        res.status(409).json({
          success: false,
          message: 'User with this email already exists',
        });
        return;
      }
      throw error;
    }
  }
);

