import { PrismaClient, TicketReservation } from '@prisma/client';
import {
  CreateReservationRequest,
  PublicTicketReservation,
} from '../types';
import logger from '../config/logger';
import { ticketTypeService } from './ticketType.service';
import { seatService } from './seat.service';
export class ReservationService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }
  async createReservation(
    data: CreateReservationRequest
  ): Promise<TicketReservation> {
    try {
      logger.info('Creating reservation', {
        userId: data.userId,
        eventId: data.eventId,
        ticketTypeId: data.ticketTypeId,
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
        throw new Error('Cannot reserve tickets for past events. This event has already occurred.');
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
        await seatService.reserveSeat(data.seatId);
      }
      await ticketTypeService.decreaseAvailableQuantity(data.ticketTypeId, 1);
      const reservation = await this.prisma.ticketReservation.create({
        data: {
          userId: data.userId,
          eventId: data.eventId,
          seatId: data.seatId || null,
          ticketTypeId: data.ticketTypeId,
          loyaltyPointsGranted: 0, 
        },
      });

      logger.info(`Reservation created: ${reservation.id}`);
      return reservation;
    } catch (error) {
      logger.error('Error creating reservation:', error);
      throw error;
    }
  }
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
  async deleteReservation(id: number): Promise<TicketReservation> {
    try {
      
      const existing = await this.getReservationById(id);
      if (!existing) {
        throw new Error(`Reservation with ID ${id} not found`);
      }
      if (existing.seatId) {
        await seatService.unreserveSeat(existing.seatId);
      }
      await ticketTypeService.increaseAvailableQuantity(
        existing.ticketTypeId,
        1
      );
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
  toPublicReservations(reservations: any[]): PublicTicketReservation[] {
    return reservations.map((r) => this.toPublicReservation(r));
  }
}
import prisma from '../config/database';
export const reservationService = new ReservationService(prisma);
