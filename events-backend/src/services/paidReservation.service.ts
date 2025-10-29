import { PrismaClient, PaidReservation } from '@prisma/client';
import {
  CreatePaidReservationRequest,
  UpdatePaidReservationRequest,
  PublicPaidReservation,
} from '../types';
import logger from '../config/logger';
import { ticketTypeService } from './ticketType.service';
import { seatService } from './seat.service';

/**
 * PaidReservationService
 * Handles all business logic for paid reservations (completed purchases)
 */
export class PaidReservationService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Create a new paid reservation
   * - Validates event, ticket type, and seat (if provided)
   * - Reserves seat if hasSeatMap
   * - Decreases ticket type quantity
   * - Grants loyalty points from event
   * - Stores Stripe session ID and payment amount
   */
  async createPaidReservation(
    data: CreatePaidReservationRequest
  ): Promise<PaidReservation> {
    try {
      logger.info('Creating paid reservation', {
        userId: data.userId,
        eventId: data.eventId,
        ticketTypeId: data.ticketTypeId,
        amount: data.amount,
      });

      // Verify event exists
      const event = await this.prisma.event.findUnique({
        where: { id: data.eventId },
      });

      if (!event) {
        throw new Error(`Event with ID ${data.eventId} not found`);
      }

      // Check if event has already passed
      const eventDate = new Date(event.date);
      const now = new Date();
      
      // Set time to start of day for comparison
      eventDate.setHours(0, 0, 0, 0);
      now.setHours(0, 0, 0, 0);
      
      if (eventDate < now) {
        throw new Error('Cannot purchase tickets for past events. This event has already occurred.');
      }

      // Verify ticket type exists and belongs to event
      const ticketType = await ticketTypeService.getTicketTypeById(
        data.ticketTypeId
      );

      if (!ticketType || ticketType.eventId !== data.eventId) {
        throw new Error(
          `Ticket type with ID ${data.ticketTypeId} not found for this event`
        );
      }

      // Check ticket availability
      if (ticketType.availableQuantity <= 0) {
        throw new Error(
          `No tickets available for ${ticketType.name}`
        );
      }

      // If seat is provided, verify and reserve it
      if (data.seatId) {
        if (!event.hasSeatMap) {
          throw new Error('This event does not have a seat map');
        }

        const seat = await seatService.getSeatById(data.seatId);

        if (!seat || seat.eventId !== data.eventId) {
          throw new Error(
            `Seat with ID ${data.seatId} not found for this event`
          );
        }

        // Note: We don't check if seat is already reserved here because:
        // - Seat might be reserved by unpaid TicketReservation from the same user
        // - After payment, we delete the unpaid reservation and keep this paid one
        // - The seat remains reserved (isReserved: true) for this paid reservation

        // Ensure seat is marked as reserved (in case it wasn't already)
        if (!seat.isReserved) {
          await seatService.reserveSeat(data.seatId);
        }
      }

      // Decrease ticket type quantity
      await ticketTypeService.decreaseAvailableQuantity(data.ticketTypeId, 1);

      // Create paid reservation
      const paidReservation = await this.prisma.paidReservation.create({
        data: {
          userId: data.userId,
          eventId: data.eventId,
          seatId: data.seatId || null,
          ticketTypeId: data.ticketTypeId,
          stripeSessionId: data.stripeSessionId || null,
          amount: data.amount,
          loyaltyPointsGranted: event.loyaltyPoints,
          isPaid: true,
        },
      });

      logger.info(`Paid reservation created: ${paidReservation.id}`);
      return paidReservation;
    } catch (error) {
      logger.error('Error creating paid reservation:', error);
      throw error;
    }
  }

  /**
   * Get paid reservation by ID
   */
  async getPaidReservationById(id: number): Promise<PaidReservation | null> {
    try {
      return await this.prisma.paidReservation.findUnique({
        where: { id },
        include: {
          event: true,
          seat: true,
          ticketType: true,
        },
      });
    } catch (error) {
      logger.error(`Error fetching paid reservation ${id}:`, error);
      throw error;
    }
  }

  /**
   * Get paid reservation by Stripe session ID
   */
  async getPaidReservationByStripeSessionId(
    stripeSessionId: string
  ): Promise<PaidReservation | null> {
    try {
      return await this.prisma.paidReservation.findUnique({
        where: { stripeSessionId },
        include: {
          event: true,
          seat: true,
          ticketType: true,
        },
      });
    } catch (error) {
      logger.error(
        `Error fetching paid reservation by Stripe session ID ${stripeSessionId}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Get all paid reservations for a user
   */
  async getPaidReservationsByUserId(userId: number): Promise<PaidReservation[]> {
    try {
      return await this.prisma.paidReservation.findMany({
        where: { userId },
        include: {
          event: true,
          seat: true,
          ticketType: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error(`Error fetching paid reservations for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Get all paid reservations for an event
   */
  async getPaidReservationsByEventId(eventId: number): Promise<PaidReservation[]> {
    try {
      return await this.prisma.paidReservation.findMany({
        where: { eventId },
        include: {
          user: true,
          seat: true,
          ticketType: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error(`Error fetching paid reservations for event ${eventId}:`, error);
      throw error;
    }
  }

  /**
   * Get all paid reservations (admin only)
   */
  async getAllPaidReservations(): Promise<PaidReservation[]> {
    try {
      return await this.prisma.paidReservation.findMany({
        include: {
          user: true,
          event: true,
          seat: true,
          ticketType: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error('Error fetching all paid reservations:', error);
      throw error;
    }
  }

  /**
   * Update a paid reservation
   * Useful for updating payment status after Stripe webhook
   */
  async updatePaidReservation(
    id: number,
    data: UpdatePaidReservationRequest
  ): Promise<PaidReservation> {
    try {
      // Verify reservation exists
      const existing = await this.getPaidReservationById(id);
      if (!existing) {
        throw new Error(`Paid reservation with ID ${id} not found`);
      }

      const paidReservation = await this.prisma.paidReservation.update({
        where: { id },
        data: {
          isPaid: data.isPaid,
          stripeSessionId: data.stripeSessionId,
          amount: data.amount,
          loyaltyPointsGranted: data.loyaltyPointsGranted,
        },
      });

      logger.info(`Paid reservation updated: ${id}`);
      return paidReservation;
    } catch (error) {
      logger.error(`Error updating paid reservation ${id}:`, error);
      throw error;
    }
  }

  /**
   * Delete a paid reservation
   * - Unreserves seat if applicable
   * - Increases ticket type quantity
   * CAUTION: Should only be used for refunds or admin corrections
   */
  async deletePaidReservation(id: number): Promise<PaidReservation> {
    try {
      // Verify reservation exists
      const existing = await this.getPaidReservationById(id);
      if (!existing) {
        throw new Error(`Paid reservation with ID ${id} not found`);
      }

      // Unreserve seat if applicable
      if (existing.seatId) {
        await seatService.unreserveSeat(existing.seatId);
      }

      // Increase ticket type quantity (refund)
      if (existing.ticketTypeId) {
        await ticketTypeService.increaseAvailableQuantity(
          existing.ticketTypeId,
          1
        );
      }

      // Delete paid reservation
      const paidReservation = await this.prisma.paidReservation.delete({
        where: { id },
      });

      logger.info(`Paid reservation deleted: ${id}`);
      return paidReservation;
    } catch (error) {
      logger.error(`Error deleting paid reservation ${id}:`, error);
      throw error;
    }
  }

  /**
   * Convert PaidReservation to PublicPaidReservation
   * Returns nested objects for frontend compatibility
   */
  toPublicPaidReservation(reservation: any): any {
    return {
      id: reservation.id,
      userId: reservation.userId,
      eventId: reservation.eventId,
      seatId: reservation.seatId,
      ticketTypeId: reservation.ticketTypeId,
      amount: reservation.amount,
      loyaltyPointsGranted: reservation.loyaltyPointsGranted,
      isPaid: reservation.isPaid,
      createdAt: reservation.createdAt.toISOString(),
      updatedAt: reservation.updatedAt.toISOString(),
      // Nested objects for frontend compatibility
      event: reservation.event ? {
        id: reservation.event.id,
        title: reservation.event.title,
        location: reservation.event.location,
        date: reservation.event.date.toISOString(),
        imageUrl: reservation.event.imageUrl,
      } : null,
      seat: reservation.seat ? {
        id: reservation.seat.id,
        label: reservation.seat.label,
      } : null,
      ticketType: reservation.ticketType ? {
        id: reservation.ticketType.id,
        name: reservation.ticketType.name,
        price: reservation.ticketType.price,
      } : null,
    };
  }

  /**
   * Convert array of PaidReservations to PublicPaidReservations
   */
  toPublicPaidReservations(reservations: any[]): PublicPaidReservation[] {
    return reservations.map((r) => this.toPublicPaidReservation(r));
  }
}

// Export singleton instance
import prisma from '../config/database';
export const paidReservationService = new PaidReservationService(prisma);

