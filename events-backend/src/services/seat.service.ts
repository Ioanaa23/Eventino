import { PrismaClient, Seat } from '@prisma/client';
import { 
  CreateSeatRequest, 
  UpdateSeatRequest, 
  PublicSeat 
} from '../types';
import logger from '../config/logger';
export class SeatService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }
  async createSeat(
    eventId: number,
    data: CreateSeatRequest
  ): Promise<Seat> {
    try {
      
      const event = await this.prisma.event.findUnique({
        where: { id: eventId },
      });

      if (!event) {
        throw new Error(`Event with ID ${eventId} not found`);
      }
      const existingSeat = await this.prisma.seat.findFirst({
        where: {
          eventId,
          label: data.label,
        },
      });

      if (existingSeat) {
        throw new Error(
          `Seat with label "${data.label}" already exists for this event`
        );
      }

      const seat = await this.prisma.seat.create({
        data: {
          eventId,
          label: data.label,
          x: data.x,
          y: data.y,
          price: data.price ?? null,
          section: data.section ?? null,
          isReserved: false,
        },
      });

      logger.info(`Seat created: ${seat.id} (${seat.label}) for event ${eventId}`);
      return seat;
    } catch (error) {
      logger.error('Error creating seat:', error);
      throw error;
    }
  }
  async createSeats(
    eventId: number,
    seats: CreateSeatRequest[]
  ): Promise<Seat[]> {
    try {
      
      const event = await this.prisma.event.findUnique({
        where: { id: eventId },
      });

      if (!event) {
        throw new Error(`Event with ID ${eventId} not found`);
      }
      const createdSeats = await this.prisma.$transaction(
        seats.map((seatData) =>
          this.prisma.seat.create({
            data: {
              eventId,
              label: seatData.label,
              x: seatData.x,
              y: seatData.y,
              price: seatData.price ?? null,
              section: seatData.section ?? null,
              isReserved: false,
            },
          })
        )
      );

      logger.info(`${createdSeats.length} seats created for event ${eventId}`);
      return createdSeats;
    } catch (error) {
      logger.error('Error creating seats in bulk:', error);
      throw error;
    }
  }
  async getSeatById(id: number): Promise<Seat | null> {
    try {
      return await this.prisma.seat.findUnique({
        where: { id },
      });
    } catch (error) {
      logger.error(`Error fetching seat ${id}:`, error);
      throw error;
    }
  }
  async getSeatsByEventId(eventId: number): Promise<Seat[]> {
    try {
      const [seats, paidReservations] = await Promise.all([
        this.prisma.seat.findMany({
          where: { eventId },
          orderBy: [{ section: 'asc' }, { label: 'asc' }],
        }),
        this.prisma.paidReservation.findMany({
          where: { eventId, seatId: { not: null } },
          select: { seatId: true },
        }),
      ]);

      const reservedSeatIds = new Set<number>();
      paidReservations.forEach((reservation) => {
        if (reservation.seatId) reservedSeatIds.add(reservation.seatId);
      });

      return seats.map((seat) => ({
        ...seat,
        isReserved: seat.isReserved || reservedSeatIds.has(seat.id),
      }));
    } catch (error) {
      logger.error(`Error fetching seats for event ${eventId}:`, error);
      throw error;
    }
  }
  async getAvailableSeatsByEventId(eventId: number): Promise<Seat[]> {
    try {
      const seats = await this.getSeatsByEventId(eventId);
      return seats.filter((seat) => !seat.isReserved);
    } catch (error) {
      logger.error(`Error fetching available seats for event ${eventId}:`, error);
      throw error;
    }
  }
  async getSeatsBySection(eventId: number, section: string): Promise<Seat[]> {
    try {
      return await this.prisma.seat.findMany({
        where: {
          eventId,
          section,
        },
        orderBy: { label: 'asc' },
      });
    } catch (error) {
      logger.error(`Error fetching seats for section ${section}:`, error);
      throw error;
    }
  }
  async updateSeat(
    id: number,
    data: UpdateSeatRequest
  ): Promise<Seat> {
    try {
      
      const existing = await this.getSeatById(id);
      if (!existing) {
        throw new Error(`Seat with ID ${id} not found`);
      }
      if (data.label && data.label !== existing.label) {
        const duplicate = await this.prisma.seat.findFirst({
          where: {
            eventId: existing.eventId,
            label: data.label,
          },
        });

        if (duplicate) {
          throw new Error(
            `Seat with label "${data.label}" already exists for this event`
          );
        }
      }

      const seat = await this.prisma.seat.update({
        where: { id },
        data: {
          ...(data.label && { label: data.label }),
          ...(data.x !== undefined && { x: data.x }),
          ...(data.y !== undefined && { y: data.y }),
          ...(data.price !== undefined && { price: data.price }),
          ...(data.section !== undefined && { section: data.section }),
          ...(data.isReserved !== undefined && { isReserved: data.isReserved }),
        },
      });

      logger.info(`Seat updated: ${id}`);
      return seat;
    } catch (error) {
      logger.error(`Error updating seat ${id}:`, error);
      throw error;
    }
  }
  async deleteSeat(id: number): Promise<Seat> {
    try {
      
      const existing = await this.getSeatById(id);
      if (!existing) {
        throw new Error(`Seat with ID ${id} not found`);
      }

      const seat = await this.prisma.seat.delete({
        where: { id },
      });

      logger.info(`Seat deleted: ${id}`);
      return seat;
    } catch (error) {
      logger.error(`Error deleting seat ${id}:`, error);
      throw error;
    }
  }
  async deleteAllSeatsForEvent(eventId: number): Promise<number> {
    try {
      const result = await this.prisma.seat.deleteMany({
        where: { eventId },
      });

      logger.info(`Deleted ${result.count} seats for event ${eventId}`);
      return result.count;
    } catch (error) {
      logger.error(`Error deleting seats for event ${eventId}:`, error);
      throw error;
    }
  }
  async reserveSeat(id: number): Promise<Seat> {
    try {
      const seat = await this.getSeatById(id);
      if (!seat) {
        throw new Error(`Seat with ID ${id} not found`);
      }
      const existingPaidReservation = await this.prisma.paidReservation.findFirst({
        where: { seatId: id },
      });

      if (seat.isReserved || existingPaidReservation) {
        throw new Error(`Seat ${seat.label} is already reserved`);
      }

      return await this.prisma.seat.update({
        where: { id },
        data: { isReserved: true },
      });
    } catch (error) {
      logger.error(`Error reserving seat ${id}:`, error);
      throw error;
    }
  }
  async unreserveSeat(id: number): Promise<Seat> {
    try {
      const seat = await this.getSeatById(id);
      if (!seat) {
        throw new Error(`Seat with ID ${id} not found`);
      }

      return await this.prisma.seat.update({
        where: { id },
        data: { isReserved: false },
      });
    } catch (error) {
      logger.error(`Error unreserving seat ${id}:`, error);
      throw error;
    }
  }
  async seatExists(id: number): Promise<boolean> {
    try {
      const count = await this.prisma.seat.count({
        where: { id },
      });
      return count > 0;
    } catch (error) {
      logger.error(`Error checking seat existence ${id}:`, error);
      throw error;
    }
  }
  async getSeatStats(eventId: number): Promise<{
    total: number;
    available: number;
    reserved: number;
  }> {
    try {
      const [total, reserved] = await Promise.all([
        this.prisma.seat.count({ where: { eventId } }),
        this.getSeatsByEventId(eventId).then((seats) =>
          seats.filter((seat) => seat.isReserved).length
        ),
      ]);

      return {
        total,
        available: total - reserved,
        reserved,
      };
    } catch (error) {
      logger.error(`Error fetching seat stats for event ${eventId}:`, error);
      throw error;
    }
  }
  toPublicSeat(seat: Seat): PublicSeat {
    return {
      id: seat.id,
      label: seat.label,
      x: seat.x,
      y: seat.y,
      isReserved: seat.isReserved,
      price: seat.price,
      section: seat.section,
    };
  }
  toPublicSeats(seats: Seat[]): PublicSeat[] {
    return seats.map((seat) => this.toPublicSeat(seat));
  }
}
import prisma from '../config/database';
export const seatService = new SeatService(prisma);
