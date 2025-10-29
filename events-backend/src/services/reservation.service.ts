import { PrismaClient, TicketReservation } from '@prisma/client';
import {
  CreateReservationRequest,
  PublicTicketReservation,
} from '../types';
import logger from '../config/logger';
import { ticketTypeService } from './ticketType.service';
import { seatService } from './seat.service';

/**
 * ReservationService
 * Handles all business logic for ticket reservations (temporary/unpaid)
 */
export class ReservationService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Create a new ticket reservation
   * - Validates event, ticket type, and seat (if provided)
   * - Reserves seat if hasSeatMap
   * - Decreases ticket type quantity
   * - Grants loyalty points from event
   */
  async createReservation(
    data: CreateReservationRequest
  ): Promise<TicketReservation> {
    try {
      logger.info('Creating reservation', {
        userId: data.userId,
        eventId: data.eventId,
        ticketTypeId: data.ticketTypeId,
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
        throw new Error('Cannot reserve tickets for past events. This event has already occurred.');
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

        if (seat.isReserved) {
          throw new Error(`Seat ${seat.label} is already reserved`);
        }

        // Reserve the seat
        await seatService.reserveSeat(data.seatId);
      }

      // Decrease ticket type quantity
      await ticketTypeService.decreaseAvailableQuantity(data.ticketTypeId, 1);

      // Create reservation
      // Note: Loyalty points are NOT granted for unpaid reservations
      // Points are only granted when the reservation is paid (converted to PaidReservation)
      const reservation = await this.prisma.ticketReservation.create({
        data: {
          userId: data.userId,
          eventId: data.eventId,
          seatId: data.seatId || null,
          ticketTypeId: data.ticketTypeId,
          loyaltyPointsGranted: 0, // No points until payment is confirmed
        },
      });

      logger.info(`Reservation created: ${reservation.id}`);
      return reservation;
    } catch (error) {
      logger.error('Error creating reservation:', error);
      throw error;
    }
  }

  /**
   * Get reservation by ID
   */
  async getReservationById(id: number): Promise<TicketReservation | null> {
    try {
      return await this.prisma.ticketReservation.findUnique({
        where: { id },
        include: {
          event: true,
          seat: true,
          ticketType: true,
        },
      });
    } catch (error) {
      logger.error(`Error fetching reservation ${id}:`, error);
      throw error;
    }
  }

  /**
   * Get all reservations for a user
   */
  async getReservationsByUserId(userId: number): Promise<TicketReservation[]> {
    try {
      return await this.prisma.ticketReservation.findMany({
        where: { userId },
        include: {
          event: true,
          seat: true,
          ticketType: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error(`Error fetching reservations for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Get all reservations for an event
   */
  async getReservationsByEventId(eventId: number): Promise<TicketReservation[]> {
    try {
      return await this.prisma.ticketReservation.findMany({
        where: { eventId },
        include: {
          user: true,
          seat: true,
          ticketType: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error(`Error fetching reservations for event ${eventId}:`, error);
      throw error;
    }
  }

  /**
   * Get all reservations (admin only)
   */
  async getAllReservations(): Promise<TicketReservation[]> {
    try {
      return await this.prisma.ticketReservation.findMany({
        include: {
          user: true,
          event: true,
          seat: true,
          ticketType: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error('Error fetching all reservations:', error);
      throw error;
    }
  }

  /**
   * Delete a reservation
   * - Unreserves seat if applicable
   * - Increases ticket type quantity
   */
  async deleteReservation(id: number): Promise<TicketReservation> {
    try {
      // Verify reservation exists
      const existing = await this.getReservationById(id);
      if (!existing) {
        throw new Error(`Reservation with ID ${id} not found`);
      }

      // Unreserve seat if applicable
      if (existing.seatId) {
        await seatService.unreserveSeat(existing.seatId);
      }

      // Increase ticket type quantity
      await ticketTypeService.increaseAvailableQuantity(
        existing.ticketTypeId,
        1
      );

      // Delete reservation
      const reservation = await this.prisma.ticketReservation.delete({
        where: { id },
      });

      logger.info(`Reservation deleted: ${id}`);
      return reservation;
    } catch (error) {
      logger.error(`Error deleting reservation ${id}:`, error);
      throw error;
    }
  }

  /**
   * Convert TicketReservation to PublicTicketReservation
   * Returns nested objects for frontend compatibility
   */
  toPublicReservation(reservation: any): any {
    return {
      id: reservation.id,
      userId: reservation.userId,
      eventId: reservation.eventId,
      seatId: reservation.seatId,
      ticketTypeId: reservation.ticketTypeId,
      loyaltyPointsGranted: reservation.loyaltyPointsGranted,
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
   * Convert array of TicketReservations to PublicTicketReservations
   */
  toPublicReservations(reservations: any[]): PublicTicketReservation[] {
    return reservations.map((r) => this.toPublicReservation(r));
  }
}

// Export singleton instance
import prisma from '../config/database';
export const reservationService = new ReservationService(prisma);

