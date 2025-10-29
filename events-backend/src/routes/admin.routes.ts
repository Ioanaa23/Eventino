import { Router } from 'express';
import {
  getDashboardStats,
  getUserStats,
  getEventStats,
  getReservationStats,
  getAllUsers,
  createUser,
  deleteUser,
  updateUserRole,
  getEventReport,
} from '../controllers/admin.controller';
import { authenticate } from '../middleware/auth';
import { requireAdmin } from '../middleware/authorize';

const router = Router();

// ===================================
// All Admin Routes Require Authentication + ADMIN Role
// ===================================

// Toate rutele admin sunt protejate
router.use(authenticate);
router.use(requireAdmin);

// ===================================
// Statistics Endpoints
// ===================================

/**
 * GET /api/admin/stats/dashboard
 * Get complete dashboard statistics
 * Includes users, events, and reservations stats
 */
router.get('/stats/dashboard', getDashboardStats);

/**
 * GET /api/admin/stats/users
 * Get user statistics
 * Returns total, new, active users, admin count, etc.
 */
router.get('/stats/users', getUserStats);

/**
 * GET /api/admin/stats/events
 * Get event statistics
 * Returns total, upcoming, past events, popular events, etc.
 */
router.get('/stats/events', getEventStats);

/**
 * GET /api/admin/stats/reservations
 * Get reservation and revenue statistics
 * Returns total reservations, revenue, daily/monthly stats
 */
router.get('/stats/reservations', getReservationStats);

// ===================================
// User Management Endpoints
// ===================================

/**
 * GET /api/admin/users
 * Get all users with pagination
 * Query params: page (default: 1), limit (default: 50)
 */
router.get('/users', getAllUsers);

/**
 * POST /api/admin/users
 * Create a new user
 * Body: { email: string, password: string, roles?: string[] }
 */
router.post('/users', createUser);

/**
 * DELETE /api/admin/users/:userId
 * Delete a user by ID
 * Admin cannot delete themselves
 */
router.delete('/users/:userId', deleteUser);

/**
 * PUT /api/admin/users/:userId/role
 * Update user role
 * Body: { roles: ['USER'] | ['ADMIN'] | ['USER', 'ADMIN'] }
 */
router.put('/users/:userId/role', updateUserRole);

// ===================================
// Analytics Endpoints
// ===================================

/**
 * GET /api/admin/events/:eventId/report
 * Get detailed report for specific event
 * Includes ticket sales, revenue, seat occupancy
 */
router.get('/events/:eventId/report', getEventReport);

export default router;




