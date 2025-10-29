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
const router = Router({ mergeParams: true });
router.get('/', getSeatsByEventId);
router.get('/available', getAvailableSeats);
router.get('/:id', validateParams(seatIdSchema), getSeatById);
router.post(
  '/',
  authenticate,
  requireAdmin,
  validate(createSeatSchema),
  createSeat
);
router.post(
  '/bulk',
  authenticate,
  requireAdmin,
  validate(bulkSeatsSchema),
  createSeats
);
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(seatIdSchema),
  validate(updateSeatSchema),
  updateSeat
);
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(seatIdSchema),
  deleteSeat
);
router.delete('/', authenticate, requireAdmin, deleteAllSeats);

export default router;
