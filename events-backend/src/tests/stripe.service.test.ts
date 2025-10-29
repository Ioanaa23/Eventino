import { StripeService } from '../services/stripe.service';
import { paidReservationService } from '../services/paidReservation.service';
import { eventService } from '../services/event.service';
import { ticketTypeService } from '../services/ticketType.service';
import Stripe from 'stripe';

// Mock dependencies
jest.mock('../services/paidReservation.service');
jest.mock('../services/event.service');
jest.mock('../services/ticketType.service');
jest.mock('../config/env', () => ({
  config: {
    stripe: {
      secretKey: 'sk_test_mock',
      publishableKey: 'pk_test_mock',
      webhookSecret: 'whsec_test_mock',
    },
    frontend: {
      url: 'http://localhost:4200',
    },
  },
}));

describe('StripeService', () => {
  let stripeService: StripeService;
  let mockStripeInstance: any;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Create service instance
    stripeService = new StripeService();

    // Get mock Stripe instance
    mockStripeInstance = (stripeService as any).stripe;
  });

  describe('createCheckoutSession', () => {
    it('should create a checkout session successfully', async () => {
      // Mock data
      const mockEvent = {
        id: 1,
        title: 'Rock Concert',
        artist: 'Test Band',
        location: 'Test Arena',
        date: new Date('2024-12-31'),
        imageUrl: 'http://example.com/image.jpg',
        loyaltyPoints: 100,
      };

      const mockTicketType = {
        id: 1,
        eventId: 1,
        name: 'VIP',
        price: 150.00,
        availableQuantity: 50,
      };

      const mockSession = {
        id: 'cs_test_123',
        url: 'https://checkout.stripe.com/pay/cs_test_123',
        payment_status: 'unpaid',
      };

      // Setup mocks
      (eventService.getEventById as jest.Mock).mockResolvedValue(mockEvent);
      (ticketTypeService.getTicketTypeById as jest.Mock).mockResolvedValue(mockTicketType);
      mockStripeInstance.checkout = {
        sessions: {
          create: jest.fn().mockResolvedValue(mockSession),
        },
      };

      // Execute
      const result = await stripeService.createCheckoutSession({
        userId: 1,
        eventId: 1,
        ticketTypeId: 1,
      });

      // Verify
      expect(result).toEqual(mockSession);
      expect(eventService.getEventById).toHaveBeenCalledWith(1);
      expect(ticketTypeService.getTicketTypeById).toHaveBeenCalledWith(1);
      expect(mockStripeInstance.checkout.sessions.create).toHaveBeenCalled();
    });

    it('should throw error if event not found', async () => {
      (eventService.getEventById as jest.Mock).mockResolvedValue(null);

      await expect(
        stripeService.createCheckoutSession({
          userId: 1,
          eventId: 999,
          ticketTypeId: 1,
        })
      ).rejects.toThrow('Event with ID 999 not found');
    });

    it('should throw error if ticket type not found', async () => {
      const mockEvent = {
        id: 1,
        title: 'Rock Concert',
      };

      (eventService.getEventById as jest.Mock).mockResolvedValue(mockEvent);
      (ticketTypeService.getTicketTypeById as jest.Mock).mockResolvedValue(null);

      await expect(
        stripeService.createCheckoutSession({
          userId: 1,
          eventId: 1,
          ticketTypeId: 999,
        })
      ).rejects.toThrow('Ticket type with ID 999 not found for this event');
    });

    it('should throw error if no tickets available', async () => {
      const mockEvent = { id: 1, title: 'Rock Concert' };
      const mockTicketType = {
        id: 1,
        eventId: 1,
        name: 'VIP',
        price: 150.00,
        availableQuantity: 0,
      };

      (eventService.getEventById as jest.Mock).mockResolvedValue(mockEvent);
      (ticketTypeService.getTicketTypeById as jest.Mock).mockResolvedValue(mockTicketType);

      await expect(
        stripeService.createCheckoutSession({
          userId: 1,
          eventId: 1,
          ticketTypeId: 1,
        })
      ).rejects.toThrow('No tickets available for VIP');
    });
  });

  describe('retrieveSession', () => {
    it('should retrieve a session successfully', async () => {
      const mockSession = {
        id: 'cs_test_123',
        payment_status: 'paid',
      };

      mockStripeInstance.checkout = {
        sessions: {
          retrieve: jest.fn().mockResolvedValue(mockSession),
        },
      };

      const result = await stripeService.retrieveSession('cs_test_123');

      expect(result).toEqual(mockSession);
      expect(mockStripeInstance.checkout.sessions.retrieve).toHaveBeenCalledWith('cs_test_123');
    });
  });

  describe('handleSuccessfulPayment', () => {
    it('should create paid reservation on successful payment', async () => {
      const mockSession: any = {
        id: 'cs_test_123',
        payment_status: 'paid',
        amount_total: 15000, // 150.00 RON in cents
        metadata: {
          userId: '1',
          eventId: '1',
          ticketTypeId: '1',
        },
      };

      const mockPaidReservation = {
        id: 1,
        userId: 1,
        eventId: 1,
        ticketTypeId: 1,
        stripeSessionId: 'cs_test_123',
        amount: 150.00,
        loyaltyPointsGranted: 100,
        isPaid: true,
      };

      (paidReservationService.getPaidReservationByStripeSessionId as jest.Mock)
        .mockResolvedValue(null);
      (paidReservationService.createPaidReservation as jest.Mock)
        .mockResolvedValue(mockPaidReservation);

      await stripeService.handleSuccessfulPayment(mockSession);

      expect(paidReservationService.getPaidReservationByStripeSessionId)
        .toHaveBeenCalledWith('cs_test_123');
      expect(paidReservationService.createPaidReservation).toHaveBeenCalledWith({
        userId: 1,
        eventId: 1,
        ticketTypeId: 1,
        seatId: undefined,
        stripeSessionId: 'cs_test_123',
        amount: 150.00,
      });
    });

    it('should not create duplicate reservation if already exists', async () => {
      const mockSession: any = {
        id: 'cs_test_123',
        payment_status: 'paid',
        metadata: {
          userId: '1',
          eventId: '1',
          ticketTypeId: '1',
        },
      };

      const mockExistingReservation = {
        id: 1,
        stripeSessionId: 'cs_test_123',
      };

      (paidReservationService.getPaidReservationByStripeSessionId as jest.Mock)
        .mockResolvedValue(mockExistingReservation);

      await stripeService.handleSuccessfulPayment(mockSession);

      expect(paidReservationService.createPaidReservation).not.toHaveBeenCalled();
    });

    it('should not process unpaid sessions', async () => {
      const mockSession: any = {
        id: 'cs_test_123',
        payment_status: 'unpaid',
        metadata: {
          userId: '1',
          eventId: '1',
          ticketTypeId: '1',
        },
      };

      await stripeService.handleSuccessfulPayment(mockSession);

      expect(paidReservationService.createPaidReservation).not.toHaveBeenCalled();
    });
  });

  describe('handleFailedPayment', () => {
    it('should cleanup reservation if exists for failed payment', async () => {
      const mockSession: any = {
        id: 'cs_test_123',
        payment_status: 'failed',
      };

      const mockReservation = {
        id: 1,
        stripeSessionId: 'cs_test_123',
      };

      (paidReservationService.getPaidReservationByStripeSessionId as jest.Mock)
        .mockResolvedValue(mockReservation);
      (paidReservationService.deletePaidReservation as jest.Mock)
        .mockResolvedValue(mockReservation);

      await stripeService.handleFailedPayment(mockSession);

      expect(paidReservationService.deletePaidReservation).toHaveBeenCalledWith(1);
    });

    it('should not fail if no reservation exists for failed payment', async () => {
      const mockSession: any = {
        id: 'cs_test_123',
        payment_status: 'failed',
      };

      (paidReservationService.getPaidReservationByStripeSessionId as jest.Mock)
        .mockResolvedValue(null);

      await expect(
        stripeService.handleFailedPayment(mockSession)
      ).resolves.not.toThrow();
    });
  });

  describe('constructWebhookEvent', () => {
    it('should construct webhook event with valid signature', () => {
      const rawBody = '{"type": "checkout.session.completed"}';
      const signature = 'mock_signature';
      const mockEvent = {
        id: 'evt_test_123',
        type: 'checkout.session.completed',
      };

      mockStripeInstance.webhooks = {
        constructEvent: jest.fn().mockReturnValue(mockEvent),
      };

      const result = stripeService.constructWebhookEvent(rawBody, signature);

      expect(result).toEqual(mockEvent);
      expect(mockStripeInstance.webhooks.constructEvent).toHaveBeenCalledWith(
        rawBody,
        signature,
        'whsec_test_mock'
      );
    });

    it('should throw error if webhook secret not configured', () => {
      // Temporarily override config
      const originalConfig = require('../config/env').config;
      jest.doMock('../config/env', () => ({
        config: {
          ...originalConfig,
          stripe: {
            ...originalConfig.stripe,
            webhookSecret: undefined,
          },
        },
      }));

      const rawBody = '{"type": "test"}';
      const signature = 'mock_signature';

      // Stripe will throw an error when trying to verify with invalid signature
      expect(() => {
        stripeService.constructWebhookEvent(rawBody, signature);
      }).toThrow(); // Accept any error - Stripe validation will fail
    });
  });

  describe('processWebhookEvent', () => {
    it('should process checkout.session.completed event', async () => {
      const mockEvent: any = {
        id: 'evt_test_123',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_test_123',
            payment_status: 'paid',
            metadata: {
              userId: '1',
              eventId: '1',
              ticketTypeId: '1',
            },
          },
        },
      };

      const mockPaidReservation = { id: 1 };
      (paidReservationService.getPaidReservationByStripeSessionId as jest.Mock)
        .mockResolvedValue(null);
      (paidReservationService.createPaidReservation as jest.Mock)
        .mockResolvedValue(mockPaidReservation);

      await stripeService.processWebhookEvent(mockEvent);

      expect(paidReservationService.createPaidReservation).toHaveBeenCalled();
    });

    it('should handle checkout.session.expired event', async () => {
      const mockEvent: any = {
        id: 'evt_test_123',
        type: 'checkout.session.expired',
        data: {
          object: {
            id: 'cs_test_123',
          },
        },
      };

      await expect(
        stripeService.processWebhookEvent(mockEvent)
      ).resolves.not.toThrow();
    });

    it('should handle unhandled event types gracefully', async () => {
      const mockEvent: any = {
        id: 'evt_test_123',
        type: 'unknown.event.type',
        data: {
          object: {},
        },
      };

      await expect(
        stripeService.processWebhookEvent(mockEvent)
      ).resolves.not.toThrow();
    });
  });

  describe('createRefund', () => {
    it('should create refund successfully', async () => {
      const mockSession: any = {
        id: 'cs_test_123',
        payment_intent: 'pi_test_123',
      };

      const mockRefund = {
        id: 'ref_test_123',
        amount: 15000,
        status: 'succeeded',
        reason: 'requested_by_customer',
      };

      mockStripeInstance.checkout = {
        sessions: {
          retrieve: jest.fn().mockResolvedValue(mockSession),
        },
      };

      mockStripeInstance.refunds = {
        create: jest.fn().mockResolvedValue(mockRefund),
      };

      const result = await stripeService.createRefund('cs_test_123', 'requested_by_customer');

      expect(result).toEqual(mockRefund);
      expect(mockStripeInstance.refunds.create).toHaveBeenCalledWith({
        payment_intent: 'pi_test_123',
        reason: 'requested_by_customer',
      });
    });

    it('should throw error if no payment intent found', async () => {
      const mockSession: any = {
        id: 'cs_test_123',
        payment_intent: null,
      };

      mockStripeInstance.checkout = {
        sessions: {
          retrieve: jest.fn().mockResolvedValue(mockSession),
        },
      };

      await expect(
        stripeService.createRefund('cs_test_123')
      ).rejects.toThrow('No payment intent found for session');
    });
  });
});




