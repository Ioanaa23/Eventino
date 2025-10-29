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

// ===================================
// Validation Schemas
// ===================================

const createCheckoutSessionSchema = Joi.object({
  eventId: Joi.number().integer().positive().required(),
  ticketTypeId: Joi.number().integer().positive().required(),
  seatId: Joi.number().integer().positive().optional(),
  discountCode: Joi.string().optional(), // Discount code for loyalty points
  successUrl: Joi.string().optional(), // Allow Stripe placeholders like {CHECKOUT_SESSION_ID}
  cancelUrl: Joi.string().optional(),  // Allow any string format
});

const refundSchema = Joi.object({
  reason: Joi.string().valid(
    'duplicate',
    'fraudulent',
    'requested_by_customer'
  ).optional(),
});

// ===================================
// Public Routes
// ===================================

/**
 * @route   GET /api/stripe/config
 * @desc    Get Stripe publishable key for frontend
 * @access  Public
 */
router.get('/config', getStripeConfig);

/**
 * @route   POST /api/stripe/webhook
 * @desc    Handle Stripe webhook events
 * @access  Public (Stripe only - verified by signature)
 * @note    Must use raw body, not parsed JSON
 */
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  handleWebhook
);

// ===================================
// Private Routes (Authenticated)
// ===================================

/**
 * @route   POST /api/stripe/create-checkout-session
 * @desc    Create a Stripe checkout session for event ticket purchase
 * @access  Private (Authenticated users)
 */
router.post(
  '/create-checkout-session',
  authenticate,
  requireAuthenticated,
  validate(createCheckoutSessionSchema),
  createCheckoutSession
);

/**
 * @route   GET /api/stripe/session/:sessionId
 * @desc    Get Stripe checkout session details
 * @access  Private (Authenticated users)
 */
router.get(
  '/session/:sessionId',
  authenticate,
  requireAuthenticated,
  getSessionDetails
);

/**
 * @route   GET /api/stripe/session/:sessionId/reservation
 * @desc    Get paid reservation for a Stripe session
 * @access  Private (Authenticated users)
 */
router.get(
  '/session/:sessionId/reservation',
  authenticate,
  requireAuthenticated,
  getReservationBySession
);

// ===================================
// Admin Routes
// ===================================

/**
 * @route   POST /api/stripe/refund/:sessionId
 * @desc    Create a refund for a paid reservation
 * @access  Private (Admin only)
 */
router.post(
  '/refund/:sessionId',
  authenticate,
  requireAdmin,
  validate(refundSchema),
  createRefund
);

export default router;


