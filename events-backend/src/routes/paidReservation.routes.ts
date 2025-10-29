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
router.post(
  '/',
  authenticate,
  requireAuthenticated,
  validate(createPaidReservationSchema),
  createPaidReservation
);
router.get('/my', authenticate, requireAuthenticated, getMyPaidReservations);
router.get('/', authenticate, requireAdmin, getAllPaidReservations);
router.get(
  '/:id',
  authenticate,
  requireAuthenticated,
  getPaidReservationById
);
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validate(updatePaidReservationSchema),
  updatePaidReservation
);
router.delete('/:id', authenticate, requireAdmin, deletePaidReservation);

export default router;
