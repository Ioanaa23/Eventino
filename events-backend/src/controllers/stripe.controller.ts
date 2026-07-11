import { Request, Response } from 'express';
import { stripeService } from '../services/stripe.service';
import { paidReservationService } from '../services/paidReservation.service';
import logger from '../config/logger';
import Stripe from 'stripe';
export const createCheckoutSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { eventId, ticketTypeId, seatId, discountCode, successUrl, cancelUrl } = req.body;
    const userId = req.user?.id;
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
    const session = await stripeService.retrieveSession(sessionId);
    const sessionUserId = session.metadata?.userId;
    if (sessionUserId && parseInt(sessionUserId) !== userId) {
      res.status(403).json({
        success: false,
        message: 'Unauthorized access to session',
      });
      return;
    }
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
          res.status(500).json({
            success: false,
            message: error.message || 'Payment was received, but ticket confirmation failed',
          });
          return;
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
    const reservation = await paidReservationService.getPaidReservationByStripeSessionId(sessionId);

    if (!reservation) {
      res.status(404).json({
        success: false,
        message: 'Reservation not found for this session',
      });
      return;
    }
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
    const rawBody = req.body;

    logger.info('Processing Stripe webhook', {
      hasSignature: !!signature,
      bodyType: typeof rawBody,
    });
    const event = stripeService.constructWebhookEvent(rawBody, signature);
    await stripeService.processWebhookEvent(event);
    res.status(200).json({
      success: true,
      message: 'Webhook processed successfully',
      received: true,
    });
  } catch (error: any) {
    logger.error('Webhook processing error:', error);
    if (error.type === 'StripeSignatureVerificationError') {
      res.status(400).json({
        success: false,
        message: 'Invalid signature',
      });
      return;
    }
    res.status(500).json({
      success: false,
      message: error.message || 'Webhook processing failed',
    });
  }
};
export const createRefund = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.params;
    const { reason } = req.body;

    logger.info('Creating refund', { sessionId, reason });
    const reservation = await paidReservationService.getPaidReservationByStripeSessionId(sessionId);

    if (!reservation) {
      res.status(404).json({
        success: false,
        message: 'Reservation not found for this session',
      });
      return;
    }
    const refund = await stripeService.createRefund(sessionId, reason);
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
