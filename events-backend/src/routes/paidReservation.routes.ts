import { Router } from 'express';
import {
  createPaidReservation,
  getMyPaidReservations,
  getAllPaidReservations,
  getPaidReservationById,
  updatePaidReservation,
  deletePaidReservation,
} from '../controllers/reservation.controller';
import { authenticate } from '../middleware/auth';
import { requireAdmin, requireAuthenticated } from '../middleware/authorize';
import { validate } from '../middleware/validator';
import {
  createPaidReservationSchema,
  updatePaidReservationSchema,
  reservationIdSchema,
} from '../utils/validators';

const router = Router();

// ===================================
// PaidReservation Routes
// ===================================

/**
 * @route   POST /api/paid-reservations
 * @desc    Create a new paid reservation
 * @access  Private (User or Admin)
 */
router.post(
  '/',
  authenticate,
  requireAuthenticated,
  validate(createPaidReservationSchema),
  createPaidReservation
);

/**
 * @route   GET /api/paid-reservations/my
 * @desc    Get all paid reservations for current user
 * @access  Private (User or Admin)
 */
router.get('/my', authenticate, requireAuthenticated, getMyPaidReservations);

/**
 * @route   GET /api/paid-reservations
 * @desc    Get all paid reservations (admin only)
 * @access  Private (Admin)
 */
router.get('/', authenticate, requireAdmin, getAllPaidReservations);

/**
 * @route   GET /api/paid-reservations/:id
 * @desc    Get paid reservation by ID
 * @access  Private (Owner or Admin)
 */
router.get(
  '/:id',
  authenticate,
  requireAuthenticated,
  getPaidReservationById
);

/**
 * @route   PUT /api/paid-reservations/:id
 * @desc    Update a paid reservation
 * @access  Private (Admin)
 */
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validate(updatePaidReservationSchema),
  updatePaidReservation
);

/**
 * @route   DELETE /api/paid-reservations/:id
 * @desc    Delete a paid reservation (refund)
 * @access  Private (Admin)
 */
router.delete('/:id', authenticate, requireAdmin, deletePaidReservation);

export default router;




