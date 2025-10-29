import { Router } from 'express';
import {
  createSeat,
  createSeats,
  getSeatsByEventId,
  getAvailableSeats,
  getSeatById,
  updateSeat,
  deleteSeat,
  deleteAllSeats,
} from '../controllers/seat.controller';
import { authenticate } from '../middleware/auth';
import { requireAdmin } from '../middleware/authorize';
import { validate, validateParams } from '../middleware/validator';
import {
  createSeatSchema,
  updateSeatSchema,
  bulkSeatsSchema,
  seatIdSchema,
} from '../utils/validators';

// mergeParams: true allows access to parent route params (eventId)
const router = Router({ mergeParams: true });

/**
 * Seat Routes
 * Base path: /api/events/:eventId/seats
 */

/**
 * @route   GET /api/events/:eventId/seats
 * @desc    Get all seats for an event
 * @access  Public
 */
router.get('/', getSeatsByEventId);

/**
 * @route   GET /api/events/:eventId/seats/available
 * @desc    Get available (non-reserved) seats for an event
 * @access  Public
 */
router.get('/available', getAvailableSeats);

/**
 * @route   GET /api/events/:eventId/seats/:id
 * @desc    Get a specific seat by ID
 * @access  Public
 */
router.get('/:id', validateParams(seatIdSchema), getSeatById);

/**
 * @route   POST /api/events/:eventId/seats
 * @desc    Create a new seat for an event
 * @access  Admin only
 */
router.post(
  '/',
  authenticate,
  requireAdmin,
  validate(createSeatSchema),
  createSeat
);

/**
 * @route   POST /api/events/:eventId/seats/bulk
 * @desc    Create multiple seats at once
 * @access  Admin only
 */
router.post(
  '/bulk',
  authenticate,
  requireAdmin,
  validate(bulkSeatsSchema),
  createSeats
);

/**
 * @route   PUT /api/events/:eventId/seats/:id
 * @desc    Update a seat
 * @access  Admin only
 */
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(seatIdSchema),
  validate(updateSeatSchema),
  updateSeat
);

/**
 * @route   DELETE /api/events/:eventId/seats/:id
 * @desc    Delete a seat
 * @access  Admin only
 */
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(seatIdSchema),
  deleteSeat
);

/**
 * @route   DELETE /api/events/:eventId/seats
 * @desc    Delete all seats for an event
 * @access  Admin only
 */
router.delete('/', authenticate, requireAdmin, deleteAllSeats);

export default router;

