import { PrismaClient, Wishlist } from '@prisma/client';
import prisma from '../config/database';
import logger from '../config/logger';
export interface WishlistItemWithEvent {
  id: number;
  userId: number;
  eventId: number;
  createdAt: Date;
  event: {
    id: number;
    title: string;
    artist: string;
    category: string;
    date: Date;
    location: string;
    imageUrl: string | null;
    description: string;
  };
}
export class WishlistService {
  private prisma: PrismaClient;

  constructor(prismaClient: PrismaClient = prisma) {
    this.prisma = prismaClient;
  }
  async addToWishlist(userId: number, eventId: number): Promise<Wishlist> {
    try {
      
      const event = await this.prisma.event.findUnique({
        where: { id: eventId },
      });

      if (!event) {
        throw new Error('Event not found');
      }
      const existing = await this.checkIfExists(userId, eventId);
      if (existing) {
        throw new Error('Event already in wishlist');
      }
      const wishlistItem = await this.prisma.wishlist.create({
        data: {
          userId,
          eventId,
        },
      });

      logger.info(`Event ${eventId} added to wishlist for user ${userId}`);
      return wishlistItem;
    } catch (error) {
      logger.error('Error adding to wishlist:', error);
      throw error;
    }
  }
  async removeFromWishlist(userId: number, eventId: number): Promise<boolean> {
    try {
      
      const item = await this.prisma.wishlist.findFirst({
        where: {
          userId,
          eventId,
        },
      });

      if (!item) {
        throw new Error('Wishlist item not found');
      }
      await this.prisma.wishlist.delete({
        where: { id: item.id },
      });

      logger.info(`Event ${eventId} removed from wishlist for user ${userId}`);
      return true;
    } catch (error) {
      logger.error('Error removing from wishlist:', error);
      throw error;
    }
  }
  async getUserWishlist(userId: number): Promise<WishlistItemWithEvent[]> {
    try {
      const wishlistItems = await this.prisma.wishlist.findMany({
        where: { userId },
        include: {
          event: {
            select: {
              id: true,
              title: true,
              artist: true,
              category: true,
              date: true,
              location: true,
              imageUrl: true,
              description: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      logger.info(`Retrieved ${wishlistItems.length} wishlist items for user ${userId}`);
      return wishlistItems;
    } catch (error) {
      logger.error('Error getting user wishlist:', error);
      throw new Error('Failed to get wishlist');
    }
  }
  async checkIfExists(userId: number, eventId: number): Promise<boolean> {
    try {
      const item = await this.prisma.wishlist.findFirst({
        where: {
          userId,
          eventId,
        },
      });

      return item !== null;
    } catch (error) {
      logger.error('Error checking wishlist existence:', error);
      return false;
    }
  }
  async getWishlistItemById(id: number): Promise<Wishlist | null> {
    try {
      const item = await this.prisma.wishlist.findUnique({
        where: { id },
      });

      return item;
    } catch (error) {
      logger.error('Error getting wishlist item by ID:', error);
      throw new Error('Failed to get wishlist item');
    }
  }
  async clearWishlist(userId: number): Promise<number> {
    try {
      const result = await this.prisma.wishlist.deleteMany({
        where: { userId },
      });

      logger.info(`Cleared ${result.count} items from wishlist for user ${userId}`);
      return result.count;
    } catch (error) {
      logger.error('Error clearing wishlist:', error);
      throw new Error('Failed to clear wishlist');
    }
  }
  async getWishlistCount(userId: number): Promise<number> {
    try {
      const count = await this.prisma.wishlist.count({
        where: { userId },
      });

      return count;
    } catch (error) {
      logger.error('Error getting wishlist count:', error);
      throw new Error('Failed to get wishlist count');
    }
  }
  async getUsersInterestedInEvent(eventId: number): Promise<number[]> {
    try {
      const items = await this.prisma.wishlist.findMany({
        where: { eventId },
        select: { userId: true },
      });

      const userIds = items.map((item) => item.userId);
      logger.info(`Found ${userIds.length} users interested in event ${eventId}`);
      return userIds;
    } catch (error) {
      logger.error('Error getting interested users:', error);
      throw new Error('Failed to get interested users');
    }
  }
}
export const wishlistService = new WishlistService();
