import Stripe from 'stripe';
import { config } from '../config/env';
import logger from '../config/logger';
import { paidReservationService } from './paidReservation.service';
import { reservationService } from './reservation.service';
import { eventService } from './event.service';
import { ticketTypeService } from './ticketType.service';
import { discountService } from './discount.service';

/**
 * StripeService
 * Handles all Stripe payment processing operations
 */
export class StripeService {
  private stripe: Stripe | null;

  constructor() {
    if (!config.stripe.secretKey) {
      logger.warn('⚠️  Stripe not configured - payment features disabled for local development');
      this.stripe = null;
    } else {
      this.stripe = new Stripe(config.stripe.secretKey, {
        apiVersion: '2023-10-16',
      });
    }
  }

  /**
   * Verify Stripe is configured
   * @throws Error if Stripe is not configured
   */
  private ensureStripeConfigured(): void {
    if (!this.stripe) {
      throw new Error('Stripe is not configured. Please set STRIPE_SECRET_KEY in your .env file.');
    }
  }

  /**
   * Create a Stripe Checkout Session for event ticket purchase
   * 
   * @param userId - User ID making the purchase
   * @param eventId - Event ID
   * @param ticketTypeId - Ticket Type ID
   * @param seatId - Optional Seat ID (for events with seat maps)
   * @param discountCode - Optional discount code
   * @param successUrl - URL to redirect on successful payment
   * @param cancelUrl - URL to redirect on cancelled payment
   * @returns Stripe Checkout Session
   */
  async createCheckoutSession(params: {
    userId: number;
    eventId: number;
    ticketTypeId: number;
    seatId?: number;
    discountCode?: string;
    successUrl?: string;
    cancelUrl?: string;
  }): Promise<Stripe.Checkout.Session> {
    this.ensureStripeConfigured();
    
    try {
      const { userId, eventId, ticketTypeId, seatId, discountCode, successUrl, cancelUrl } = params;

      logger.info('Creating Stripe checkout session', {
        userId,
        eventId,
        ticketTypeId,
        seatId,
      });

      // Fetch event details
      const event = await eventService.getEventById(eventId);
      if (!event) {
        throw new Error(`Event with ID ${eventId} not found`);
      }

      // Fetch ticket type details
      const ticketType = await ticketTypeService.getTicketTypeById(ticketTypeId);
      if (!ticketType || ticketType.eventId !== eventId) {
        throw new Error(`Ticket type with ID ${ticketTypeId} not found for this event`);
      }

      // Check ticket availability
      if (ticketType.availableQuantity <= 0) {
        throw new Error(`No tickets available for ${ticketType.name}`);
      }

      // Apply discount code if provided
      let finalPrice = ticketType.price;
      let discountPercentage = 0;
      let validatedDiscountCode = '';

      if (discountCode) {
        const validation = await discountService.validateDiscountCode(userId, discountCode);
        if (validation.valid && validation.discount) {
          discountPercentage = validation.discount;
          finalPrice = discountService.calculateDiscountedPrice(ticketType.price, discountPercentage);
          validatedDiscountCode = discountCode;
          logger.info(`Applied discount code ${discountCode}: ${discountPercentage}% off`, {
            originalPrice: ticketType.price,
            finalPrice,
          });
        } else {
          logger.warn(`Invalid discount code provided: ${discountCode}`, {
            userId,
            message: validation.message,
          });
          throw new Error(validation.message || 'Invalid discount code');
        }
      }

      // Create line items for Stripe
      const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
        {
          price_data: {
            currency: 'ron', // Romanian Leu
            product_data: {
              name: `${event.title} - ${ticketType.name}`,
              description: `${event.artist} • ${event.location} • ${new Date(event.date).toLocaleDateString('ro-RO')}${discountPercentage > 0 ? ` • Reducere ${discountPercentage}%` : ''}`,
              images: event.imageUrl ? [event.imageUrl] : undefined,
            },
            unit_amount: Math.round(finalPrice * 100), // Convert to cents
          },
          quantity: 1,
        },
      ];

      // Create metadata to track reservation details
      const metadata: Record<string, string> = {
        userId: userId.toString(),
        eventId: eventId.toString(),
        ticketTypeId: ticketTypeId.toString(),
        eventTitle: event.title,
        ticketTypeName: ticketType.name,
        loyaltyPoints: event.loyaltyPoints.toString(),
        originalPrice: ticketType.price.toString(),
        finalPrice: finalPrice.toString(),
      };

      if (seatId) {
        metadata.seatId = seatId.toString();
      }

      if (validatedDiscountCode) {
        metadata.discountCode = validatedDiscountCode;
        metadata.discountPercentage = discountPercentage.toString();
      }

      // Create Stripe Checkout Session
      const session = await this.stripe!.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: lineItems,
        mode: 'payment',
        success_url: successUrl || `${config.frontend.url}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: cancelUrl || `${config.frontend.url}/payment-cancelled`,
        metadata,
        customer_email: undefined, // Could be populated with user email if available
        billing_address_collection: 'auto',
        expires_at: Math.floor(Date.now() / 1000) + 1800, // 30 minutes expiration
      });

      logger.info(`Stripe checkout session created: ${session.id}`);
      return session;
    } catch (error) {
      logger.error('Error creating Stripe checkout session:', error);
      throw error;
    }
  }

  /**
   * Retrieve a Stripe Checkout Session
   * 
   * @param sessionId - Stripe Session ID
   * @returns Stripe Checkout Session
   */
  async retrieveSession(sessionId: string): Promise<Stripe.Checkout.Session> {
    this.ensureStripeConfigured();
    
    try {
      const session = await this.stripe!.checkout.sessions.retrieve(sessionId);
      return session;
    } catch (error) {
      logger.error(`Error retrieving Stripe session ${sessionId}:`, error);
      throw error;
    }
  }

  /**
   * Handle successful payment webhook from Stripe
   * Creates a paid reservation when payment is confirmed
   * 
   * @param session - Stripe Checkout Session from webhook
   */
  async handleSuccessfulPayment(session: Stripe.Checkout.Session): Promise<void> {
    try {
      logger.info('Processing successful payment webhook', {
        sessionId: session.id,
        paymentStatus: session.payment_status,
      });

      // Verify payment was successful
      if (session.payment_status !== 'paid') {
        logger.warn(`Payment not completed for session ${session.id}. Status: ${session.payment_status}`);
        return;
      }

      // Check if reservation already exists
      const existingReservation = await paidReservationService.getPaidReservationByStripeSessionId(session.id);
      if (existingReservation) {
        logger.info(`Paid reservation already exists for session ${session.id}`);
        return;
      }

      // Extract metadata
      const metadata = session.metadata;
      if (!metadata) {
        throw new Error('No metadata found in Stripe session');
      }

      const userId = parseInt(metadata.userId);
      const eventId = parseInt(metadata.eventId);
      const ticketTypeId = parseInt(metadata.ticketTypeId);
      const seatId = metadata.seatId ? parseInt(metadata.seatId) : undefined;
      const amount = session.amount_total ? session.amount_total / 100 : 0; // Convert from cents

      // Create paid reservation
      const paidReservation = await paidReservationService.createPaidReservation({
        userId,
        eventId,
        ticketTypeId,
        seatId,
        stripeSessionId: session.id,
        amount,
      });

      logger.info('Paid reservation created successfully', {
        reservationId: paidReservation.id,
        sessionId: session.id,
        amount,
        loyaltyPoints: paidReservation.loyaltyPointsGranted,
      });

      // Delete unpaid ticket reservation if exists
      try {
        const userReservations = await reservationService.getReservationsByUserId(userId);
        const matchingReservation = userReservations.find(
          r => r.eventId === eventId && 
               r.ticketTypeId === ticketTypeId && 
               (!seatId || r.seatId === seatId)
        );

        if (matchingReservation) {
          await reservationService.deleteReservation(matchingReservation.id);
          logger.info('Deleted unpaid reservation after payment', {
            reservationId: matchingReservation.id,
            userId,
            eventId,
          });
        }
      } catch (error) {
        logger.warn('Could not delete unpaid reservation:', error);
        // Not critical - don't throw
      }
    } catch (error) {
      logger.error('Error handling successful payment:', error);
      // Re-throw to ensure webhook returns error status
      throw error;
    }
  }

  /**
   * Handle failed payment webhook from Stripe
   * 
   * @param session - Stripe Checkout Session from webhook
   */
  async handleFailedPayment(session: Stripe.Checkout.Session): Promise<void> {
    try {
      logger.warn('Processing failed payment webhook', {
        sessionId: session.id,
        paymentStatus: session.payment_status,
      });

      // Check if a reservation was created (shouldn't happen, but just in case)
      const existingReservation = await paidReservationService.getPaidReservationByStripeSessionId(session.id);
      
      if (existingReservation) {
        logger.warn(`Found existing reservation for failed payment. Cleaning up.`, {
          reservationId: existingReservation.id,
          sessionId: session.id,
        });
        
        // Delete the reservation to free up the seat/ticket
        await paidReservationService.deletePaidReservation(existingReservation.id);
      }
    } catch (error) {
      logger.error('Error handling failed payment:', error);
    }
  }

  /**
   * Construct Stripe webhook event from raw body and signature
   * 
   * @param rawBody - Raw request body
   * @param signature - Stripe signature header
   * @returns Stripe Event
   */
  constructWebhookEvent(rawBody: string | Buffer, signature: string): Stripe.Event {
    this.ensureStripeConfigured();
    
    try {
      const webhookSecret = config.stripe.webhookSecret;
      
      if (!webhookSecret) {
        throw new Error('Stripe webhook secret not configured');
      }

      const event = this.stripe!.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret
      );

      return event;
    } catch (error) {
      logger.error('Error constructing webhook event:', error);
      throw error;
    }
  }

  /**
   * Process Stripe webhook event
   * 
   * @param event - Stripe Event
   */
  async processWebhookEvent(event: Stripe.Event): Promise<void> {
    try {
      logger.info('Processing Stripe webhook event', {
        type: event.type,
        id: event.id,
      });

      switch (event.type) {
        case 'checkout.session.completed':
          const completedSession = event.data.object as Stripe.Checkout.Session;
          await this.handleSuccessfulPayment(completedSession);
          break;

        case 'checkout.session.expired':
          const expiredSession = event.data.object as Stripe.Checkout.Session;
          logger.info('Checkout session expired', { sessionId: expiredSession.id });
          break;

        case 'payment_intent.payment_failed':
          const paymentIntent = event.data.object as Stripe.PaymentIntent;
          logger.warn('Payment intent failed', { paymentIntentId: paymentIntent.id });
          break;

        default:
          logger.info(`Unhandled webhook event type: ${event.type}`);
      }
    } catch (error) {
      logger.error('Error processing webhook event:', error);
      throw error;
    }
  }

  /**
   * Create a refund for a payment
   * 
   * @param sessionId - Stripe Session ID
   * @param reason - Refund reason
   * @returns Stripe Refund
   */
  async createRefund(sessionId: string, reason?: string): Promise<Stripe.Refund> {
    this.ensureStripeConfigured();
    
    try {
      logger.info('Creating refund for session', { sessionId, reason });

      // Retrieve the session to get payment intent
      const session = await this.retrieveSession(sessionId);
      
      if (!session.payment_intent) {
        throw new Error('No payment intent found for session');
      }

      const paymentIntentId = typeof session.payment_intent === 'string' 
        ? session.payment_intent 
        : session.payment_intent.id;

      // Create refund
      const refund = await this.stripe!.refunds.create({
        payment_intent: paymentIntentId,
        reason: reason as Stripe.RefundCreateParams.Reason || 'requested_by_customer',
      });

      logger.info('Refund created successfully', {
        refundId: refund.id,
        amount: refund.amount,
        status: refund.status,
      });

      return refund;
    } catch (error) {
      logger.error('Error creating refund:', error);
      throw error;
    }
  }

  /**
   * Get Stripe instance (for advanced usage)
   * @returns Stripe instance or null if not configured
   */
  getStripeInstance(): Stripe | null {
    return this.stripe;
  }
}

// Export singleton instance
export const stripeService = new StripeService();

