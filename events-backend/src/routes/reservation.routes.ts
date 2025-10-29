import { Router } from 'express';
import {
  createReservation,
  getMyReservations,
  getAllReservations,
  getReservationById,
  deleteReservation,
} from '../controllers/reservation.controller';
import { authenticate } from '../middleware/auth';
import { requireAdmin, requireAuthenticated } from '../middleware/authorize';
import { validate } from '../middleware/validator';
import {
  createReservationSchema,
  reservationIdSchema,
} from '../utils/validators';

const router = Router();

// ===================================
// TicketReservation Routes
// ===================================

/**
 * @route   POST /api/reservations
 * @desc    Create a new reservation
 * @access  Private (User or Admin)
 */
router.post(
  '/',
  authenticate,
  requireAuthenticated,
  validate(createReservationSchema),
  createReservation
);

/**
 * @route   GET /api/reservations/my
 * @desc    Get all reservations for current user
 * @access  Private (User or Admin)
 */
router.get('/my', authenticate, requireAuthenticated, getMyReservations);

/**
 * @route   GET /api/reservations
 * @desc    Get all reservations (admin only)
 * @access  Private (Admin)
 */
router.get('/', authenticate, requireAdmin, getAllReservations);

/**
 * @route   GET /api/reservations/:id
 * @desc    Get reservation by ID
 * @access  Private (Owner or Admin)
 */
router.get(
  '/:id',
  authenticate,
  requireAuthenticated,
  getReservationById
);

/**
 * @route   DELETE /api/reservations/:id
 * @desc    Delete a reservation
 * @access  Private (Owner or Admin)
 */
router.delete(
  '/:id',
  authenticate,
  requireAuthenticated,
  deleteReservation
);

export default router;




