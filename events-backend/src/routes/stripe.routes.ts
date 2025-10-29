import { Router } from 'express';
import express from 'express';
import {
  createCheckoutSession,
  getSessionDetails,
  getReservationBySession,
  handleWebhook,
  createRefund,
  getStripeConfig,
} from '../controllers/stripe.controller';
import { authenticate } from '../middleware/auth';
import { requireAdmin, requireAuthenticated } from '../middleware/authorize';
import { validate } from '../middleware/validator';
import Joi from 'joi';

const router = Router();
const createCheckoutSessionSchema = Joi.object({
  eventId: Joi.number().integer().positive().required(),
  ticketTypeId: Joi.number().integer().positive().required(),
  seatId: Joi.number().integer().positive().optional(),
  discountCode: Joi.string().optional(), 
  successUrl: Joi.string().optional(), 
  cancelUrl: Joi.string().optional(),  
});

const refundSchema = Joi.object({
  reason: Joi.string().valid(
    'duplicate',
    'fraudulent',
    'requested_by_customer'
  ).optional(),
});
router.get('/config', getStripeConfig);
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  handleWebhook
);
router.post(
  '/create-checkout-session',
  authenticate,
  requireAuthenticated,
  validate(createCheckoutSessionSchema),
  createCheckoutSession
);
router.get(
  '/session/:sessionId',
  authenticate,
  requireAuthenticated,
  getSessionDetails
);
router.get(
  '/session/:sessionId/reservation',
  authenticate,
  requireAuthenticated,
  getReservationBySession
);
router.post(
  '/refund/:sessionId',
  authenticate,
  requireAdmin,
  validate(refundSchema),
  createRefund
);

export default router;
