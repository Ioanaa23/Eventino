import { PrismaClient, Seat } from '@prisma/client';
import { 
  CreateSeatRequest, 
  UpdateSeatRequest, 
  PublicSeat 
} from '../types';
import logger from '../config/logger';

/**
 * SeatService
 * Handles all business logic for seat management
 */
export class SeatService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Create a new seat for an event
   * @param eventId - ID of the event
   * @param data - Seat data
   * @returns Created seat
   */
  async createSeat(
    eventId: number,
    data: CreateSeatRequest
  ): Promise<Seat> {
    try {
      // Verify event exists
      const event = await this.prisma.event.findUnique({
        where: { id: eventId },
      });

      if (!event) {
        throw new Error(`Event with ID ${eventId} not found`);
      }

      // Check if seat with same label already exists for this event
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

  /**
   * Create multiple seats at once (bulk create)
   * @param eventId - ID of the event
   * @param seats - Array of seat data
   * @returns Array of created seats
   */
  async createSeats(
    eventId: number,
    seats: CreateSeatRequest[]
  ): Promise<Seat[]> {
    try {
      // Verify event exists
      const event = await this.prisma.event.findUnique({
        where: { id: eventId },
      });

      if (!event) {
        throw new Error(`Event with ID ${eventId} not found`);
      }

      // Create all seats in a transaction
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

  /**
   * Get seat by ID
   * @param id - Seat ID
   * @returns Seat or null
   */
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

  /**
   * Get all seats for a specific event
   * @param eventId - Event ID
   * @returns Array of seats
   */
  async getSeatsByEventId(eventId: number): Promise<Seat[]> {
    try {
      return await this.prisma.seat.findMany({
        where: { eventId },
        orderBy: [{ section: 'asc' }, { label: 'asc' }],
      });
    } catch (error) {
      logger.error(`Error fetching seats for event ${eventId}:`, error);
      throw error;
    }
  }

  /**
   * Get available (non-reserved) seats for an event
   * @param eventId - Event ID
   * @returns Array of available seats
   */
  async getAvailableSeatsByEventId(eventId: number): Promise<Seat[]> {
    try {
      return await this.prisma.seat.findMany({
        where: {
          eventId,
          isReserved: false,
        },
        orderBy: [{ section: 'asc' }, { label: 'asc' }],
      });
    } catch (error) {
      logger.error(`Error fetching available seats for event ${eventId}:`, error);
      throw error;
    }
  }

  /**
   * Get seats by section for an event
   * @param eventId - Event ID
   * @param section - Section name
   * @returns Array of seats in the section
   */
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

  /**
   * Update seat
   * @param id - Seat ID
   * @param data - Update data
   * @returns Updated seat
   */
  async updateSeat(
    id: number,
    data: UpdateSeatRequest
  ): Promise<Seat> {
    try {
      // Verify seat exists
      const existing = await this.getSeatById(id);
      if (!existing) {
        throw new Error(`Seat with ID ${id} not found`);
      }

      // If updating label, check for duplicates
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

  /**
   * Delete seat
   * @param id - Seat ID
   * @returns Deleted seat
   */
  async deleteSeat(id: number): Promise<Seat> {
    try {
      // Verify seat exists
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

  /**
   * Delete all seats for an event
   * @param eventId - Event ID
   * @returns Count of deleted seats
   */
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

  /**
   * Reserve a seat
   * @param id - Seat ID
   * @returns Updated seat
   */
  async reserveSeat(id: number): Promise<Seat> {
    try {
      const seat = await this.getSeatById(id);
      if (!seat) {
        throw new Error(`Seat with ID ${id} not found`);
      }

      if (seat.isReserved) {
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

  /**
   * Unreserve a seat (e.g., when reservation is cancelled)
   * @param id - Seat ID
   * @returns Updated seat
   */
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

  /**
   * Check if seat exists
   * @param id - Seat ID
   * @returns True if exists
   */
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

  /**
   * Get seat statistics for an event
   * @param eventId - Event ID
   * @returns Statistics (total, available, reserved)
   */
  async getSeatStats(eventId: number): Promise<{
    total: number;
    available: number;
    reserved: number;
  }> {
    try {
      const [total, reserved] = await Promise.all([
        this.prisma.seat.count({ where: { eventId } }),
        this.prisma.seat.count({ where: { eventId, isReserved: true } }),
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

  /**
   * Convert Seat to PublicSeat (remove sensitive data)
   * @param seat - Full seat object
   * @returns Public seat
   */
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

  /**
   * Convert array of Seats to PublicSeats
   * @param seats - Array of seats
   * @returns Array of public seats
   */
  toPublicSeats(seats: Seat[]): PublicSeat[] {
    return seats.map((seat) => this.toPublicSeat(seat));
  }
}

// Export singleton instance
import prisma from '../config/database';
export const seatService = new SeatService(prisma);

