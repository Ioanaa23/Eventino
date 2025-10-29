import { PrismaClient, Event } from '@prisma/client';
import prisma from '../config/database';
import logger from '../config/logger';
import {
  PublicEvent,
  CreateEventRequest,
  UpdateEventRequest,
  EventFilterParams,
  PublicTicketType,
} from '../types';

/**
 * EventService
 * Handles all business logic for event management
 */
export class EventService {
  private prisma: PrismaClient;

  constructor(prismaClient: PrismaClient = prisma) {
    this.prisma = prismaClient;
  }

  // ===================================
  // Helper Methods
  // ===================================

  /**
   * Remove diacritics from string for search matching
   * Converts: ă→a, â→a, î→i, ș→s, ț→t, etc.
   */
  private removeDiacritics(str: string): string {
    return str
      .normalize('NFD') // Decompose combined characters
      .replace(/[\u0300-\u036f]/g, '') // Remove diacritical marks
      .toLowerCase();
  }

  /**
   * Check if text matches search term (case and diacritic insensitive)
   */
  private matchesSearch(text: string, searchTerm: string): boolean {
    const normalizedText = this.removeDiacritics(text);
    const normalizedSearch = this.removeDiacritics(searchTerm);
    return normalizedText.includes(normalizedSearch);
  }

  /**
   * Convert Event to PublicEvent (safe for API responses)
   * Converts Date objects to ISO strings and includes ticket types
   */
  toPublicEvent(event: Event & { ticketTypes?: any[]; _count?: any }): PublicEvent {
    const publicEvent: PublicEvent = {
      id: event.id,
      title: event.title,
      artist: event.artist,
      category: event.category,
      date: event.date.toISOString(),
      location: event.location,
      startTime: event.startTime,
      organizer: event.organizer,
      guests: event.guests,
      description: event.description,
      imageUrl: event.imageUrl,
      hasSeatMap: event.hasSeatMap,
      loyaltyPoints: event.loyaltyPoints,
      createdAt: event.createdAt.toISOString(),
      updatedAt: event.updatedAt.toISOString(),
    };

    // Add ticket types if included
    if (event.ticketTypes) {
      publicEvent.ticketTypes = event.ticketTypes.map((tt) => ({
        id: tt.id,
        name: tt.name,
        price: tt.price,
        availableQuantity: tt.availableQuantity,
      }));
    }

    // Add available seats count if included
    if (event._count?.seats) {
      publicEvent.availableSeats = event._count.seats;
    }

    return publicEvent;
  }

  // ===================================
  // CRUD Operations
  // ===================================

  /**
   * Create a new event
   * Optionally includes ticket types
   */
  async createEvent(data: CreateEventRequest): Promise<PublicEvent> {
    try {
      logger.info('Creating new event', { title: data.title, category: data.category });

      const event = await this.prisma.event.create({
        data: {
          title: data.title,
          artist: data.artist,
          category: data.category,
          date: new Date(data.date),
          location: data.location,
          startTime: data.startTime,
          organizer: data.organizer,
          guests: data.guests || null,
          description: data.description,
          imageUrl: data.imageUrl || null,
          hasSeatMap: data.hasSeatMap || false,
          loyaltyPoints: data.loyaltyPoints || 0,
          ticketTypes: data.ticketTypes
            ? {
                create: data.ticketTypes.map((tt) => ({
                  name: tt.name,
                  price: tt.price,
                  availableQuantity: tt.availableQuantity,
                })),
              }
            : undefined,
        },
        include: {
          ticketTypes: true,
        },
      });

      logger.info('Event created successfully', { eventId: event.id });
      return this.toPublicEvent(event);
    } catch (error) {
      logger.error('Error creating event', { error });
      throw new Error('Failed to create event');
    }
  }

  /**
   * Get event by ID
   * Includes ticket types and seat count
   */
  async getEventById(id: number): Promise<PublicEvent | null> {
    try {
      const event = await this.prisma.event.findUnique({
        where: { id },
        include: {
          ticketTypes: true,
          _count: {
            select: { seats: true },
          },
        },
      });

      if (!event) {
        logger.warn('Event not found', { eventId: id });
        return null;
      }

      return this.toPublicEvent(event);
    } catch (error) {
      logger.error('Error fetching event', { eventId: id, error });
      throw new Error('Failed to fetch event');
    }
  }

  /**
   * Get all events with optional filters and pagination
   */
  async getAllEvents(filters: EventFilterParams = {}): Promise<{
    events: PublicEvent[];
    total: number;
    limit: number;
    offset: number;
  }> {
    try {
      const {
        category,
        location,
        dateFrom,
        dateTo,
        artist,
        minPrice,
        maxPrice,
        hasSeatMap,
        limit = 20,
        offset = 0,
        sortBy = 'date',
        sortOrder = 'asc',
      } = filters;

      // Build where clause
      const where: any = {};

      // Note: We'll filter category, location, and artist in-memory to support diacritic-insensitive search
      // Only apply database filters for date, price, and hasSeatMap

      if (dateFrom || dateTo) {
        where.date = {};
        if (dateFrom) {
          // Set to start of day (00:00:00.000)
          const fromDate = new Date(dateFrom);
          fromDate.setHours(0, 0, 0, 0);
          where.date.gte = fromDate;
          logger.info('📅 Date filter - FROM:', { 
            raw: dateFrom, 
            parsed: fromDate.toISOString() 
          });
        }
        if (dateTo) {
          // Set to end of day (23:59:59.999) to include all events on that date
          const toDate = new Date(dateTo);
          toDate.setHours(23, 59, 59, 999);
          where.date.lte = toDate;
          logger.info('📅 Date filter - TO:', { 
            raw: dateTo, 
            parsed: toDate.toISOString() 
          });
        }
      }

      if (hasSeatMap !== undefined) {
        where.hasSeatMap = typeof hasSeatMap === 'string' ? hasSeatMap === 'true' : hasSeatMap;
      }

      // Price filtering requires joining with ticketTypes
      if (minPrice !== undefined || maxPrice !== undefined) {
        where.ticketTypes = {
          some: {
            price: {
              ...(minPrice !== undefined && { gte: minPrice }),
              ...(maxPrice !== undefined && { lte: maxPrice }),
            },
          },
        };
      }

      // Get all events matching date/price/hasSeatMap filters (without pagination yet)
      let events = await this.prisma.event.findMany({
        where,
        include: {
          ticketTypes: true,
          _count: {
            select: { seats: true },
          },
        },
        orderBy: { [sortBy]: sortOrder },
      });

      // Apply in-memory filters for category, location, and artist (diacritic-insensitive)
      if (category) {
        events = events.filter((e) => this.matchesSearch(e.category, category));
      }

      if (location) {
        events = events.filter((e) => this.matchesSearch(e.location, location));
      }

      if (artist) {
        events = events.filter((e) => this.matchesSearch(e.artist, artist));
      }

      // Get total after filtering
      const total = events.length;

      // Apply pagination in-memory
      const paginatedEvents = events.slice(offset, offset + limit);

      logger.info('Events fetched successfully', { 
        count: paginatedEvents.length, 
        total, 
        filters,
        appliedFilters: { category, location, artist, dateFrom, dateTo }
      });

      return {
        events: paginatedEvents.map((e) => this.toPublicEvent(e)),
        total,
        limit,
        offset,
      };
    } catch (error) {
      logger.error('Error fetching events', { error, filters });
      throw new Error('Failed to fetch events');
    }
  }

  /**
   * Update event by ID
   * Only updates provided fields
   */
  async updateEvent(id: number, data: UpdateEventRequest): Promise<PublicEvent | null> {
    try {
      logger.info('Updating event', { eventId: id });

      // Check if event exists
      const existingEvent = await this.prisma.event.findUnique({ where: { id } });
      if (!existingEvent) {
        logger.warn('Event not found for update', { eventId: id });
        return null;
      }

      // Build update data
      const updateData: any = {};

      if (data.title !== undefined) updateData.title = data.title;
      if (data.artist !== undefined) updateData.artist = data.artist;
      if (data.category !== undefined) updateData.category = data.category;
      if (data.date !== undefined) updateData.date = new Date(data.date);
      if (data.location !== undefined) updateData.location = data.location;
      if (data.startTime !== undefined) updateData.startTime = data.startTime;
      if (data.organizer !== undefined) updateData.organizer = data.organizer;
      if (data.guests !== undefined) updateData.guests = data.guests;
      if (data.description !== undefined) updateData.description = data.description;
      if (data.imageUrl !== undefined) updateData.imageUrl = data.imageUrl;
      if (data.hasSeatMap !== undefined) updateData.hasSeatMap = data.hasSeatMap;
      if (data.loyaltyPoints !== undefined) updateData.loyaltyPoints = data.loyaltyPoints;

      const updatedEvent = await this.prisma.event.update({
        where: { id },
        data: updateData,
        include: {
          ticketTypes: true,
          _count: {
            select: { seats: true },
          },
        },
      });

      logger.info('Event updated successfully', { eventId: id });
      return this.toPublicEvent(updatedEvent);
    } catch (error) {
      logger.error('Error updating event', { eventId: id, error });
      throw new Error('Failed to update event');
    }
  }

  /**
   * Delete event by ID
   * Cascades to related entities (ticket types, seats, reservations)
   */
  async deleteEvent(id: number): Promise<boolean> {
    try {
      logger.info('Deleting event', { eventId: id });

      // Check if event exists
      const existingEvent = await this.prisma.event.findUnique({ where: { id } });
      if (!existingEvent) {
        logger.warn('Event not found for deletion', { eventId: id });
        return false;
      }

      await this.prisma.event.delete({ where: { id } });

      logger.info('Event deleted successfully', { eventId: id });
      return true;
    } catch (error) {
      logger.error('Error deleting event', { eventId: id, error });
      throw new Error('Failed to delete event');
    }
  }

  // ===================================
  // Additional Operations
  // ===================================

  /**
   * Check if event exists
   */
  async eventExists(id: number): Promise<boolean> {
    try {
      const count = await this.prisma.event.count({ where: { id } });
      return count > 0;
    } catch (error) {
      logger.error('Error checking event existence', { eventId: id, error });
      throw new Error('Failed to check event existence');
    }
  }

  /**
   * Get upcoming events (from today onwards)
   */
  async getUpcomingEvents(limit: number = 20): Promise<PublicEvent[]> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const events = await this.prisma.event.findMany({
        where: {
          date: {
            gte: today,
          },
        },
        include: {
          ticketTypes: true,
          _count: {
            select: { seats: true },
          },
        },
        orderBy: { date: 'asc' },
        take: limit,
      });

      logger.info('Upcoming events fetched', { count: events.length });
      return events.map((e) => this.toPublicEvent(e));
    } catch (error) {
      logger.error('Error fetching upcoming events', { error });
      throw new Error('Failed to fetch upcoming events');
    }
  }

  /**
   * Get events by category
   */
  async getEventsByCategory(category: string, limit: number = 20): Promise<PublicEvent[]> {
    try {
      const events = await this.prisma.event.findMany({
        where: {
          category: {
            contains: category,
            mode: 'insensitive',
          },
        },
        include: {
          ticketTypes: true,
          _count: {
            select: { seats: true },
          },
        },
        orderBy: { date: 'asc' },
        take: limit,
      });

      logger.info('Events fetched by category', { category, count: events.length });
      return events.map((e) => this.toPublicEvent(e));
    } catch (error) {
      logger.error('Error fetching events by category', { category, error });
      throw new Error('Failed to fetch events by category');
    }
  }

  /**
   * Search events by title or artist
   */
  async searchEvents(query: string, limit: number = 20): Promise<PublicEvent[]> {
    try {
      const events = await this.prisma.event.findMany({
        where: {
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { artist: { contains: query, mode: 'insensitive' } },
          ],
        },
        include: {
          ticketTypes: true,
          _count: {
            select: { seats: true },
          },
        },
        orderBy: { date: 'asc' },
        take: limit,
      });

      logger.info('Events searched', { query, count: events.length });
      return events.map((e) => this.toPublicEvent(e));
    } catch (error) {
      logger.error('Error searching events', { query, error });
      throw new Error('Failed to search events');
    }
  }

  /**
   * Get total events count
   */
  async getTotalEventsCount(): Promise<number> {
    try {
      const count = await this.prisma.event.count();
      return count;
    } catch (error) {
      logger.error('Error getting events count', { error });
      throw new Error('Failed to get events count');
    }
  }
}

// Export singleton instance
export const eventService = new EventService(prisma);

