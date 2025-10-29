import { Router } from 'express';
import {
  createTicketType,
  getTicketTypesByEventId,
  getTicketTypeById,
  updateTicketType,
  deleteTicketType,
} from '../controllers/ticketType.controller';
import { authenticate } from '../middleware/auth';
import { requireAdmin } from '../middleware/authorize';
import { validate, validateParams } from '../middleware/validator';
import {
  createTicketTypeSchema,
  updateTicketTypeSchema,
  ticketTypeIdSchema,
} from '../utils/validators';

// mergeParams: true allows access to parent route params (eventId)
const router = Router({ mergeParams: true });

/**
 * Ticket Type Routes
 * Base path: /api/events/:eventId/ticket-types
 */

/**
 * @route   GET /api/events/:eventId/ticket-types
 * @desc    Get all ticket types for an event
 * @access  Public
 */
router.get('/', getTicketTypesByEventId);

/**
 * @route   GET /api/events/:eventId/ticket-types/:id
 * @desc    Get a specific ticket type by ID
 * @access  Public
 */
router.get('/:id', validateParams(ticketTypeIdSchema), getTicketTypeById);

/**
 * @route   POST /api/events/:eventId/ticket-types
 * @desc    Create a new ticket type for an event
 * @access  Admin only
 */
router.post(
  '/',
  authenticate,
  requireAdmin,
  validate(createTicketTypeSchema),
  createTicketType
);

/**
 * @route   PUT /api/events/:eventId/ticket-types/:id
 * @desc    Update a ticket type
 * @access  Admin only
 */
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(ticketTypeIdSchema),
  validate(updateTicketTypeSchema),
  updateTicketType
);

/**
 * @route   DELETE /api/events/:eventId/ticket-types/:id
 * @desc    Delete a ticket type
 * @access  Admin only
 */
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(ticketTypeIdSchema),
  deleteTicketType
);

export default router;

