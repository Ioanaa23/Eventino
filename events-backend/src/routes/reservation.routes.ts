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
router.post(
  '/',
  authenticate,
  requireAuthenticated,
  validate(createReservationSchema),
  createReservation
);
router.get('/my', authenticate, requireAuthenticated, getMyReservations);
router.get('/', authenticate, requireAdmin, getAllReservations);
router.get(
  '/:id',
  authenticate,
  requireAuthenticated,
  getReservationById
);
router.delete(
  '/:id',
  authenticate,
  requireAuthenticated,
  deleteReservation
);

export default router;
