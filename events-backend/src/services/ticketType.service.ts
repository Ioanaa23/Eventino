import { PrismaClient, TicketType } from '@prisma/client';
import { 
  CreateTicketTypeRequest, 
  UpdateTicketTypeRequest, 
  PublicTicketType 
} from '../types';
import logger from '../config/logger';
export class TicketTypeService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }
  async createTicketType(
    eventId: number,
    data: CreateTicketTypeRequest
  ): Promise<TicketType> {
    try {
      
      const event = await this.prisma.event.findUnique({
        where: { id: eventId },
      });

      if (!event) {
        throw new Error(`Event with ID ${eventId} not found`);
      }

      const ticketType = await this.prisma.ticketType.create({
        data: {
          eventId,
          name: data.name,
          price: data.price,
          availableQuantity: data.availableQuantity,
        },
      });

      logger.info(`Ticket type created: ${ticketType.id} for event ${eventId}`);
      return ticketType;
    } catch (error) {
      logger.error('Error creating ticket type:', error);
      throw error;
    }
  }
  async getTicketTypeById(id: number): Promise<TicketType | null> {
    try {
      return await this.prisma.ticketType.findUnique({
        where: { id },
      });
    } catch (error) {
      logger.error(`Error fetching ticket type ${id}:`, error);
      throw error;
    }
  }
  async getTicketTypesByEventId(eventId: number): Promise<TicketType[]> {
    try {
      return await this.prisma.ticketType.findMany({
        where: { eventId },
        orderBy: { price: 'asc' }, 
      });
    } catch (error) {
      logger.error(`Error fetching ticket types for event ${eventId}:`, error);
      throw error;
    }
  }
  async updateTicketType(
    id: number,
    data: UpdateTicketTypeRequest
  ): Promise<TicketType> {
    try {
      
      const existing = await this.getTicketTypeById(id);
      if (!existing) {
        throw new Error(`Ticket type with ID ${id} not found`);
      }

      const ticketType = await this.prisma.ticketType.update({
        where: { id },
        data: {
          ...(data.name && { name: data.name }),
          ...(data.price !== undefined && { price: data.price }),
          ...(data.availableQuantity !== undefined && { 
            availableQuantity: data.availableQuantity 
          }),
        },
      });

      logger.info(`Ticket type updated: ${id}`);
      return ticketType;
    } catch (error) {
      logger.error(`Error updating ticket type ${id}:`, error);
      throw error;
    }
  }
  async deleteTicketType(id: number): Promise<TicketType> {
    try {
      
      const existing = await this.getTicketTypeById(id);
      if (!existing) {
        throw new Error(`Ticket type with ID ${id} not found`);
      }

      const ticketType = await this.prisma.ticketType.delete({
        where: { id },
      });

      logger.info(`Ticket type deleted: ${id}`);
      return ticketType;
    } catch (error) {
      logger.error(`Error deleting ticket type ${id}:`, error);
      throw error;
    }
  }
  async ticketTypeExists(id: number): Promise<boolean> {
    try {
      const count = await this.prisma.ticketType.count({
        where: { id },
      });
      return count > 0;
    } catch (error) {
      logger.error(`Error checking ticket type existence ${id}:`, error);
      throw error;
    }
  }
  async decreaseAvailableQuantity(
    id: number,
    quantity: number
  ): Promise<TicketType> {
    try {
      const ticketType = await this.getTicketTypeById(id);
      if (!ticketType) {
        throw new Error(`Ticket type with ID ${id} not found`);
      }

      if (ticketType.availableQuantity < quantity) {
        throw new Error(
          `Not enough tickets available. Requested: ${quantity}, Available: ${ticketType.availableQuantity}`
        );
      }

      return await this.prisma.ticketType.update({
        where: { id },
        data: {
          availableQuantity: {
            decrement: quantity,
          },
        },
      });
    } catch (error) {
      logger.error(`Error decreasing quantity for ticket type ${id}:`, error);
      throw error;
    }
  }
  async increaseAvailableQuantity(
    id: number,
    quantity: number
  ): Promise<TicketType> {
    try {
      const ticketType = await this.getTicketTypeById(id);
      if (!ticketType) {
        throw new Error(`Ticket type with ID ${id} not found`);
      }

      return await this.prisma.ticketType.update({
        where: { id },
        data: {
          availableQuantity: {
            increment: quantity,
          },
        },
      });
    } catch (error) {
      logger.error(`Error increasing quantity for ticket type ${id}:`, error);
      throw error;
    }
  }
  toPublicTicketType(ticketType: TicketType): PublicTicketType {
    return {
      id: ticketType.id,
      name: ticketType.name,
      price: ticketType.price,
      availableQuantity: ticketType.availableQuantity,
    };
  }
  toPublicTicketTypes(ticketTypes: TicketType[]): PublicTicketType[] {
    return ticketTypes.map((tt) => this.toPublicTicketType(tt));
  }
}
import prisma from '../config/database';
export const ticketTypeService = new TicketTypeService(prisma);
