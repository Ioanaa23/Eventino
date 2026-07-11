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
import { generateSeatsForLocation } from '../utils/seatMapTemplates';
export class EventService {
  private prisma: PrismaClient;

  constructor(prismaClient: PrismaClient = prisma) {
    this.prisma = prismaClient;
  }
  private removeDiacritics(str: string): string {
    return str
      .normalize('NFD') 
      .replace(/[\u0300-\u036f]/g, '') 
      .toLowerCase();
  }
  private matchesSearch(text: string, searchTerm: string): boolean {
    const normalizedText = this.removeDiacritics(text);
    const normalizedSearch = this.removeDiacritics(searchTerm);
    return normalizedText.includes(normalizedSearch);
  }
  private buildTicketTypesFromSeats(seats: Array<{ section?: string | null; price?: number | null }>) {
    const sections = new Map<string, { price: number; availableQuantity: number }>();

    seats.forEach((seat) => {
      const name = seat.section || 'Standard';
      const current = sections.get(name);

      if (current) {
        current.availableQuantity++;
      } else {
        sections.set(name, {
          price: seat.price ?? 0,
          availableQuantity: 1,
        });
      }
    });

    return Array.from(sections.entries()).map(([name, data]) => ({
      name,
      price: data.price,
      availableQuantity: data.availableQuantity,
    }));
  }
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
    if (event.ticketTypes) {
      publicEvent.ticketTypes = event.ticketTypes.map((tt) => ({
        id: tt.id,
        name: tt.name,
        price: tt.price,
        availableQuantity: tt.availableQuantity,
      }));
    }
    if (event._count?.seats) {
      publicEvent.availableSeats = event._count.seats;
    }

    return publicEvent;
  }
  async createEvent(data: CreateEventRequest): Promise<PublicEvent> {
    try {
      logger.info('Creating new event', { title: data.title, category: data.category });
      const generatedSeats = data.hasSeatMap ? generateSeatsForLocation(data.location) : [];
      const ticketTypes = data.hasSeatMap
        ? this.buildTicketTypesFromSeats(generatedSeats)
        : data.ticketTypes;

      const event = await this.prisma.$transaction(async (tx) => {
        const createdEvent = await tx.event.create({
          data: {
            title: data.title,
            artist: data.artist,
            category: data.category,
            date: new Date(data.date),
            location: data.location,
            startTime: data.startTime,
            organizer: data.organizer || 'Nespecificat',
            guests: data.guests || null,
            description: data.description,
            imageUrl: data.imageUrl || null,
            hasSeatMap: data.hasSeatMap || false,
            loyaltyPoints: data.loyaltyPoints || 0,
            ticketTypes: ticketTypes
              ? {
                  create: ticketTypes.map((tt) => ({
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

        if (data.hasSeatMap) {
          await tx.seat.createMany({
            data: generatedSeats.map((seat) => ({
              eventId: createdEvent.id,
              label: seat.label,
              x: seat.x,
              y: seat.y,
              price: seat.price ?? null,
              section: seat.section ?? null,
              isReserved: false,
            })),
            skipDuplicates: true,
          });
        }

        return createdEvent;
      });

      logger.info('Event created successfully', { eventId: event.id });
      return this.toPublicEvent(event);
    } catch (error) {
      logger.error('Error creating event', { error });
      throw new Error('Failed to create event');
    }
  }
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
      const where: any = {};
      if (dateFrom || dateTo) {
        where.date = {};
        if (dateFrom) {
          
          const fromDate = new Date(dateFrom);
          fromDate.setHours(0, 0, 0, 0);
          where.date.gte = fromDate;
          logger.info('📅 Date filter - FROM:', { 
            raw: dateFrom, 
            parsed: fromDate.toISOString() 
          });
        }
        if (dateTo) {
          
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
      if (category) {
        events = events.filter((e) => this.matchesSearch(e.category, category));
      }

      if (location) {
        events = events.filter((e) => this.matchesSearch(e.location, location));
      }

      if (artist) {
        events = events.filter((e) => this.matchesSearch(e.artist, artist));
      }
      const total = events.length;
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
  async updateEvent(id: number, data: UpdateEventRequest): Promise<PublicEvent | null> {
    try {
      logger.info('Updating event', { eventId: id });
      const existingEvent = await this.prisma.event.findUnique({ where: { id } });
      if (!existingEvent) {
        logger.warn('Event not found for update', { eventId: id });
        return null;
      }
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

      const updatedEvent = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.event.update({
          where: { id },
          data: updateData,
          include: {
            ticketTypes: true,
            _count: {
              select: { seats: true },
            },
          },
        });

        if (updated.hasSeatMap && updated._count.seats === 0) {
          const seats = generateSeatsForLocation(updated.location);
          await tx.seat.createMany({
            data: seats.map((seat) => ({
              eventId: updated.id,
              label: seat.label,
              x: seat.x,
              y: seat.y,
              price: seat.price ?? null,
              section: seat.section ?? null,
              isReserved: false,
            })),
            skipDuplicates: true,
          });

          const ticketTypesFromSeats = this.buildTicketTypesFromSeats(seats);
          const existingTicketTypes = await tx.ticketType.findMany({
            where: { eventId: updated.id },
            select: { name: true },
          });
          const existingNames = new Set(existingTicketTypes.map((ticketType) => ticketType.name));
          const missingTicketTypes = ticketTypesFromSeats.filter(
            (ticketType) => !existingNames.has(ticketType.name)
          );

          if (missingTicketTypes.length > 0) {
            await tx.ticketType.createMany({
              data: missingTicketTypes.map((ticketType) => ({
                eventId: updated.id,
                ...ticketType,
              })),
            });
          }
        }

        return tx.event.findUniqueOrThrow({
          where: { id },
          include: {
            ticketTypes: true,
            _count: {
              select: { seats: true },
            },
          },
        });
      });

      logger.info('Event updated successfully', { eventId: id });
      return this.toPublicEvent(updatedEvent);
    } catch (error) {
      logger.error('Error updating event', { eventId: id, error });
      throw new Error('Failed to update event');
    }
  }
  async deleteEvent(id: number): Promise<boolean> {
    try {
      logger.info('Deleting event', { eventId: id });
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
  async eventExists(id: number): Promise<boolean> {
    try {
      const count = await this.prisma.event.count({ where: { id } });
      return count > 0;
    } catch (error) {
      logger.error('Error checking event existence', { eventId: id, error });
      throw new Error('Failed to check event existence');
    }
  }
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
export const eventService = new EventService(prisma);
