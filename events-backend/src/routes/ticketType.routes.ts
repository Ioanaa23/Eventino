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
const router = Router({ mergeParams: true });
router.get('/', getTicketTypesByEventId);
router.get('/:id', validateParams(ticketTypeIdSchema), getTicketTypeById);
router.post(
  '/',
  authenticate,
  requireAdmin,
  validate(createTicketTypeSchema),
  createTicketType
);
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(ticketTypeIdSchema),
  validate(updateTicketTypeSchema),
  updateTicketType
);
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(ticketTypeIdSchema),
  deleteTicketType
);

export default router;
