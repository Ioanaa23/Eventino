import { PrismaClient, PaidReservation } from '@prisma/client';
import {
  CreatePaidReservationRequest,
  UpdatePaidReservationRequest,
  PublicPaidReservation,
} from '../types';
import logger from '../config/logger';
import { ticketTypeService } from './ticketType.service';
import { seatService } from './seat.service';
export class PaidReservationService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }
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
      const event = await this.prisma.event.findUnique({
        where: { id: data.eventId },
      });

      if (!event) {
        throw new Error(`Event with ID ${data.eventId} not found`);
      }
      const eventDate = new Date(event.date);
      const now = new Date();
      eventDate.setHours(0, 0, 0, 0);
      now.setHours(0, 0, 0, 0);
      
      if (eventDate < now) {
        throw new Error('Cannot purchase tickets for past events. This event has already occurred.');
      }
      const ticketType = await ticketTypeService.getTicketTypeById(
        data.ticketTypeId
      );

      if (!ticketType || ticketType.eventId !== data.eventId) {
        throw new Error(
          `Ticket type with ID ${data.ticketTypeId} not found for this event`
        );
      }
      if (ticketType.availableQuantity <= 0) {
        throw new Error(
          `No tickets available for ${ticketType.name}`
        );
      }
      if (data.seatId && !data.skipInventoryUpdate) {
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

        await seatService.reserveSeat(data.seatId);
      }
      if (!data.skipInventoryUpdate) {
        await ticketTypeService.decreaseAvailableQuantity(data.ticketTypeId, 1);
      }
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
  async updatePaidReservation(
    id: number,
    data: UpdatePaidReservationRequest
  ): Promise<PaidReservation> {
    try {
      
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
  async deletePaidReservation(id: number): Promise<PaidReservation> {
    try {
      
      const existing = await this.getPaidReservationById(id);
      if (!existing) {
        throw new Error(`Paid reservation with ID ${id} not found`);
      }
      if (existing.seatId) {
        await seatService.unreserveSeat(existing.seatId);
      }
      if (existing.ticketTypeId) {
        await ticketTypeService.increaseAvailableQuantity(
          existing.ticketTypeId,
          1
        );
      }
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
  toPublicPaidReservations(reservations: any[]): PublicPaidReservation[] {
    return reservations.map((r) => this.toPublicPaidReservation(r));
  }
}
import prisma from '../config/database';
export const paidReservationService = new PaidReservationService(prisma);
