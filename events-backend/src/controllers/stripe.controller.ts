import { Request, Response } from 'express';
import { stripeService } from '../services/stripe.service';
import { paidReservationService } from '../services/paidReservation.service';
import logger from '../config/logger';
import Stripe from 'stripe';

/**
 * @route   POST /api/stripe/create-checkout-session
 * @desc    Create a Stripe checkout session for event ticket purchase
 * @access  Private (Authenticated users)
 */
export const createCheckoutSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { eventId, ticketTypeId, seatId, discountCode, successUrl, cancelUrl } = req.body;
    const userId = req.user?.id;

    // Validate required fields
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'User not authenticated',
      });
      return;
    }

    if (!eventId || !ticketTypeId) {
      res.status(400).json({
        success: false,
        message: 'eventId and ticketTypeId are required',
      });
      return;
    }

    logger.info('Creating checkout session', {
      userId,
      eventId,
      ticketTypeId,
      seatId,
      discountCode: discountCode || null,
    });

    // Create Stripe checkout session
    const session = await stripeService.createCheckoutSession({
      userId,
      eventId: parseInt(eventId),
      ticketTypeId: parseInt(ticketTypeId),
      seatId: seatId ? parseInt(seatId) : undefined,
      discountCode,
      successUrl,
      cancelUrl,
    });

    res.status(200).json({
      success: true,
      message: 'Checkout session created successfully',
      data: {
        sessionId: session.id,
        url: session.url,
      },
    });
  } catch (error: any) {
    logger.error('Error creating checkout session:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create checkout session',
    });
  }
};

/**
 * @route   GET /api/stripe/session/:sessionId
 * @desc    Get Stripe checkout session details
 * @access  Private (Authenticated users)
 */
export const getSessionDetails = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'User not authenticated',
      });
      return;
    }

    logger.info('Retrieving session details', { sessionId, userId });

    // Retrieve session from Stripe
    const session = await stripeService.retrieveSession(sessionId);

    // Verify session belongs to requesting user
    const sessionUserId = session.metadata?.userId;
    if (sessionUserId && parseInt(sessionUserId) !== userId) {
      res.status(403).json({
        success: false,
        message: 'Unauthorized access to session',
      });
      return;
    }

    // If payment is successful and no reservation exists, create it automatically
    if (session.payment_status === 'paid') {
      logger.info('✅ Payment status is PAID, checking for existing reservation', { sessionId });
      
      const existingReservation = await paidReservationService.getPaidReservationByStripeSessionId(sessionId);
      
      if (existingReservation) {
        logger.info('ℹ️  Paid reservation already exists', { 
          reservationId: existingReservation.id,
          sessionId 
        });
      } else {
        logger.info('🔄 No existing reservation found, creating new paid reservation', { sessionId });
        
        try {
          // Process successful payment (same logic as webhook)
          logger.info('Calling handleSuccessfulPayment...', { 
            sessionId,
            metadata: session.metadata,
            amount: session.amount_total 
          });
          
          await stripeService.handleSuccessfulPayment(session);
          
          logger.info('✅ Paid reservation created successfully for session', { sessionId });
        } catch (error: any) {
          logger.error('❌ Error creating paid reservation:', {
            error: error.message,
            stack: error.stack,
            sessionId,
            metadata: session.metadata
          });
          // Continue anyway - return session details
        }
      }
    } else {
      logger.warn('⚠️  Payment status is NOT paid', {
        sessionId,
        paymentStatus: session.payment_status
      });
    }

    res.status(200).json({
      success: true,
      message: 'Session retrieved successfully',
      data: {
        id: session.id,
        payment_status: session.payment_status,
        customerEmail: session.customer_email,
        amountTotal: session.amount_total ? session.amount_total / 100 : 0,
        currency: session.currency,
        metadata: session.metadata,
      },
    });
  } catch (error: any) {
    logger.error('Error retrieving session:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve session',
    });
  }
};

/**
 * @route   GET /api/stripe/session/:sessionId/reservation
 * @desc    Get paid reservation for a Stripe session
 * @access  Private (Authenticated users)
 */
export const getReservationBySession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'User not authenticated',
      });
      return;
    }

    logger.info('Retrieving reservation by session', { sessionId, userId });

    // Get paid reservation
    const reservation = await paidReservationService.getPaidReservationByStripeSessionId(sessionId);

    if (!reservation) {
      res.status(404).json({
        success: false,
        message: 'Reservation not found for this session',
      });
      return;
    }

    // Verify reservation belongs to requesting user
    if (reservation.userId !== userId) {
      res.status(403).json({
        success: false,
        message: 'Unauthorized access to reservation',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Reservation retrieved successfully',
      data: paidReservationService.toPublicPaidReservation(reservation),
    });
  } catch (error: any) {
    logger.error('Error retrieving reservation by session:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve reservation',
    });
  }
};

/**
 * @route   POST /api/stripe/webhook
 * @desc    Handle Stripe webhook events
 * @access  Public (Stripe only - verified by signature)
 */
export const handleWebhook = async (req: Request, res: Response): Promise<void> => {
  try {
    const signature = req.headers['stripe-signature'] as string;

    if (!signature) {
      logger.error('No Stripe signature found in webhook request');
      res.status(400).json({
        success: false,
        message: 'Missing Stripe signature',
      });
      return;
    }

    // Get raw body (must be raw, not parsed JSON)
    const rawBody = req.body;

    logger.info('Processing Stripe webhook', {
      hasSignature: !!signature,
      bodyType: typeof rawBody,
    });

    // Construct and verify webhook event
    const event = stripeService.constructWebhookEvent(rawBody, signature);

    // Process the webhook event
    await stripeService.processWebhookEvent(event);

    // Respond to Stripe
    res.status(200).json({
      success: true,
      message: 'Webhook processed successfully',
      received: true,
    });
  } catch (error: any) {
    logger.error('Webhook processing error:', error);
    
    // Return 400 for signature verification errors
    if (error.type === 'StripeSignatureVerificationError') {
      res.status(400).json({
        success: false,
        message: 'Invalid signature',
      });
      return;
    }

    // Return 500 for other errors but still acknowledge receipt
    res.status(500).json({
      success: false,
      message: error.message || 'Webhook processing failed',
    });
  }
};

/**
 * @route   POST /api/stripe/refund/:sessionId
 * @desc    Create a refund for a paid reservation
 * @access  Private (Admin only)
 */
export const createRefund = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const { reason } = req.body;

    logger.info('Creating refund', { sessionId, reason });

    // Get paid reservation
    const reservation = await paidReservationService.getPaidReservationByStripeSessionId(sessionId);

    if (!reservation) {
      res.status(404).json({
        success: false,
        message: 'Reservation not found for this session',
      });
      return;
    }

    // Create refund in Stripe
    const refund = await stripeService.createRefund(sessionId, reason);

    // Delete the paid reservation (frees up seat/ticket)
    await paidReservationService.deletePaidReservation(reservation.id);

    res.status(200).json({
      success: true,
      message: 'Refund created successfully',
      data: {
        refundId: refund.id,
        amount: refund.amount / 100,
        status: refund.status,
        reason: refund.reason,
      },
    });
  } catch (error: any) {
    logger.error('Error creating refund:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create refund',
    });
  }
};

/**
 * @route   GET /api/stripe/config
 * @desc    Get Stripe publishable key for frontend
 * @access  Public
 */
export const getStripeConfig = async (_req: Request, res: Response): Promise<void> => {
  try {
    const { config } = await import('../config/env');
    
    res.status(200).json({
      success: true,
      data: {
        publishableKey: config.stripe.publishableKey,
      },
    });
  } catch (error: any) {
    logger.error('Error getting Stripe config:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get Stripe configuration',
    });
  }
};

