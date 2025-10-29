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
import ticketTypeRoutes from './ticketType.routes';
import seatRoutes from './seat.routes';

const router = Router();
router.get('/', validateQuery(eventFilterSchema), getAllEvents);
router.get('/filter', validateQuery(eventFilterSchema), filterEvents);
router.get('/upcoming', getUpcomingEvents);
router.get('/search', searchEvents);
router.get('/category/:category', getEventsByCategory);
router.get('/:id', validateParams(eventIdSchema), getEventById);
router.post('/', authenticate, requireAdmin, validate(createEventSchema), createEvent);
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(eventIdSchema),
  validate(updateEventSchema),
  updateEvent
);
router.delete('/:id', authenticate, requireAdmin, validateParams(eventIdSchema), deleteEvent);
router.use('/:eventId/ticket-types', ticketTypeRoutes);
router.use('/:eventId/seats', seatRoutes);

export default router;
