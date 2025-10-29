import { Router } from 'express';
import {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  filterEvents,
  getUpcomingEvents,
  getEventsByCategory,
  searchEvents,
} from '../controllers/event.controller';
import { validate, validateQuery, validateParams } from '../middleware/validator';
import {
  createEventSchema,
  updateEventSchema,
  eventFilterSchema,
  eventIdSchema,
} from '../utils/validators';
import { requireAdmin } from '../middleware/authorize';
import { authenticate } from '../middleware/auth';

// Import sub-resource routes
import ticketTypeRoutes from './ticketType.routes';
import seatRoutes from './seat.routes';

const router = Router();

// ===================================
// Public Routes (No Authentication Required)
// ===================================

/**
 * GET /api/events
 * Get all events with optional filtering and pagination
 * Query params: category, location, dateFrom, dateTo, artist, minPrice, maxPrice, hasSeatMap, limit, offset, sortBy, sortOrder
 */
router.get('/', validateQuery(eventFilterSchema), getAllEvents);

/**
 * GET /api/events/filter
 * Advanced filtering endpoint (same as GET / but more explicit)
 * Query params: same as above
 */
router.get('/filter', validateQuery(eventFilterSchema), filterEvents);

/**
 * GET /api/events/upcoming
 * Get upcoming events (from today onwards)
 * Query params: limit (optional)
 */
router.get('/upcoming', getUpcomingEvents);

/**
 * GET /api/events/search
 * Search events by title or artist
 * Query params: q (search query), limit (optional)
 */
router.get('/search', searchEvents);

/**
 * GET /api/events/category/:category
 * Get events by category
 * Route params: category
 * Query params: limit (optional)
 */
router.get('/category/:category', getEventsByCategory);

/**
 * GET /api/events/:id
 * Get single event by ID
 * Includes ticket types and seat count
 * Route params: id
 */
router.get('/:id', validateParams(eventIdSchema), getEventById);

// ===================================
// Admin Routes (Requires ADMIN role)
// ===================================

/**
 * POST /api/events
 * Create new event
 * Requires ADMIN role
 * Body: CreateEventRequest (validated by createEventSchema)
 */
router.post('/', authenticate, requireAdmin, validate(createEventSchema), createEvent);

/**
 * PUT /api/events/:id
 * Update event by ID
 * Requires ADMIN role
 * Route params: id
 * Body: UpdateEventRequest (validated by updateEventSchema)
 */
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(eventIdSchema),
  validate(updateEventSchema),
  updateEvent
);

/**
 * DELETE /api/events/:id
 * Delete event by ID
 * Requires ADMIN role
 * Route params: id
 */
router.delete('/:id', authenticate, requireAdmin, validateParams(eventIdSchema), deleteEvent);

// ===================================
// Sub-Resource Routes
// ===================================

/**
 * /api/events/:eventId/ticket-types
 * Ticket type management routes for specific events
 * See ticketType.routes.ts for detailed endpoints
 */
router.use('/:eventId/ticket-types', ticketTypeRoutes);

/**
 * /api/events/:eventId/seats
 * Seat management routes for specific events
 * See seat.routes.ts for detailed endpoints
 */
router.use('/:eventId/seats', seatRoutes);

export default router;

