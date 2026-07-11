import Stripe from 'stripe';
import { config } from '../config/env';
import logger from '../config/logger';
import { paidReservationService } from './paidReservation.service';
import { reservationService } from './reservation.service';
import { eventService } from './event.service';
import { ticketTypeService } from './ticketType.service';
import { discountService } from './discount.service';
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
  private ensureStripeConfigured(): void {
    if (!this.stripe) {
      throw new Error('Stripe is not configured. Please set STRIPE_SECRET_KEY in your .env file.');
    }
  }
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
      const event = await eventService.getEventById(eventId);
      if (!event) {
        throw new Error(`Event with ID ${eventId} not found`);
      }
      const ticketType = await ticketTypeService.getTicketTypeById(ticketTypeId);
      if (!ticketType || ticketType.eventId !== eventId) {
        throw new Error(`Ticket type with ID ${ticketTypeId} not found for this event`);
      }
      if (ticketType.availableQuantity <= 0) {
        throw new Error(`No tickets available for ${ticketType.name}`);
      }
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
      const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
        {
          price_data: {
            currency: 'ron', 
            product_data: {
              name: `${event.title} - ${ticketType.name}`,
              description: `${event.artist} • ${event.location} • ${new Date(event.date).toLocaleDateString('ro-RO')}${discountPercentage > 0 ? ` •
                 Reducere ${discountPercentage}%` : ''}`,
              images: event.imageUrl ? [event.imageUrl] : undefined,
            },
            unit_amount: Math.round(finalPrice * 100), 
          },
          quantity: 1,
        },
      ];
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
      const session = await this.stripe!.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: lineItems,
        mode: 'payment',
        success_url: successUrl || `${config.frontend.url}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: cancelUrl || `${config.frontend.url}/payment-cancelled`,
        metadata,
        customer_email: undefined, 
        billing_address_collection: 'auto',
        expires_at: Math.floor(Date.now() / 1000) + 1800, 
      });

      logger.info(`Stripe checkout session created: ${session.id}`);
      return session;
    } catch (error) {
      logger.error('Error creating Stripe checkout session:', error);
      throw error;
    }
  }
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
  async handleSuccessfulPayment(session: Stripe.Checkout.Session): Promise<void> {
    try {
      logger.info('Processing successful payment webhook', {
        sessionId: session.id,
        paymentStatus: session.payment_status,
      });
      if (session.payment_status !== 'paid') {
        logger.warn(`Payment not completed for session ${session.id}. Status: ${session.payment_status}`);
        return;
      }
      const existingReservation = await paidReservationService.getPaidReservationByStripeSessionId(session.id);
      if (existingReservation) {
        logger.info(`Paid reservation already exists for session ${session.id}`);
        return;
      }
      const metadata = session.metadata;
      if (!metadata) {
        throw new Error('No metadata found in Stripe session');
      }

      const userId = parseInt(metadata.userId);
      const eventId = parseInt(metadata.eventId);
      const ticketTypeId = parseInt(metadata.ticketTypeId);
      const seatId = metadata.seatId ? parseInt(metadata.seatId) : undefined;
      const amount = session.amount_total ? session.amount_total / 100 : 0; 
      const userReservations = await reservationService.getReservationsByUserId(userId);
      const matchingReservation = userReservations.find(
        r => r.eventId === eventId && 
             r.ticketTypeId === ticketTypeId && 
             (!seatId || r.seatId === seatId)
      );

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
      try {
        if (matchingReservation) {
          await reservationService.deleteReservationRecordOnly(matchingReservation.id);
          logger.info('Deleted unpaid reservation after payment', {
            reservationId: matchingReservation.id,
            userId,
            eventId,
          });
        }
      } catch (error) {
        logger.warn('Could not delete unpaid reservation:', error);
        
      }
    } catch (error) {
      logger.error('Error handling successful payment:', error);
      
      throw error;
    }
  }
  async handleFailedPayment(session: Stripe.Checkout.Session): Promise<void> {
    try {
      logger.warn('Processing failed payment webhook', {
        sessionId: session.id,
        paymentStatus: session.payment_status,
      });
      const existingReservation = await paidReservationService.getPaidReservationByStripeSessionId(session.id);
      
      if (existingReservation) {
        logger.warn(`Found existing reservation for failed payment. Cleaning up.`, {
          reservationId: existingReservation.id,
          sessionId: session.id,
        });
        await paidReservationService.deletePaidReservation(existingReservation.id);
      }
    } catch (error) {
      logger.error('Error handling failed payment:', error);
    }
  }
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
  async createRefund(sessionId: string, reason?: string): Promise<Stripe.Refund> {
    this.ensureStripeConfigured();
    
    try {
      logger.info('Creating refund for session', { sessionId, reason });
      const session = await this.retrieveSession(sessionId);
      
      if (!session.payment_intent) {
        throw new Error('No payment intent found for session');
      }

      const paymentIntentId = typeof session.payment_intent === 'string' 
        ? session.payment_intent 
        : session.payment_intent.id;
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
  getStripeInstance(): Stripe | null {
    return this.stripe;
  }
}
export const stripeService = new StripeService();
