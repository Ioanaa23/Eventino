import { WishlistService } from '../services/wishlist.service';
import { PrismaClient } from '@prisma/client';

// Mock Prisma Client
const mockPrisma = {
  wishlist: {
    create: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    delete: jest.fn(),
    deleteMany: jest.fn(),
    count: jest.fn(),
  },
  event: {
    findUnique: jest.fn(),
  },
} as unknown as PrismaClient;

describe('WishlistService', () => {
  let wishlistService: WishlistService;

  beforeEach(() => {
    jest.clearAllMocks();
    wishlistService = new WishlistService(mockPrisma);
  });

  describe('addToWishlist', () => {
    it('should add event to wishlist successfully', async () => {
      const userId = 1;
      const eventId = 10;
      const mockEvent = { id: eventId, title: 'Test Event' };
      const mockWishlistItem = { id: 1, userId, eventId, createdAt: new Date() };

      (mockPrisma.event.findUnique as jest.Mock).mockResolvedValue(mockEvent);
      (mockPrisma.wishlist.findFirst as jest.Mock).mockResolvedValue(null);
      (mockPrisma.wishlist.create as jest.Mock).mockResolvedValue(mockWishlistItem);

      const result = await wishlistService.addToWishlist(userId, eventId);

      expect(result).toEqual(mockWishlistItem);
      expect(mockPrisma.event.findUnique).toHaveBeenCalledWith({ where: { id: eventId } });
      expect(mockPrisma.wishlist.create).toHaveBeenCalledWith({
        data: { userId, eventId },
      });
    });

    it('should throw error if event does not exist', async () => {
      const userId = 1;
      const eventId = 999;

      (mockPrisma.event.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(wishlistService.addToWishlist(userId, eventId)).rejects.toThrow(
        'Event not found'
      );
    });

    it('should throw error if event already in wishlist', async () => {
      const userId = 1;
      const eventId = 10;
      const mockEvent = { id: eventId, title: 'Test Event' };
      const existingItem = { id: 1, userId, eventId, createdAt: new Date() };

      (mockPrisma.event.findUnique as jest.Mock).mockResolvedValue(mockEvent);
      (mockPrisma.wishlist.findFirst as jest.Mock).mockResolvedValue(existingItem);

      await expect(wishlistService.addToWishlist(userId, eventId)).rejects.toThrow(
        'Event already in wishlist'
      );
    });
  });

  describe('removeFromWishlist', () => {
    it('should remove event from wishlist successfully', async () => {
      const userId = 1;
      const eventId = 10;
      const mockItem = { id: 1, userId, eventId, createdAt: new Date() };

      (mockPrisma.wishlist.findFirst as jest.Mock).mockResolvedValue(mockItem);
      (mockPrisma.wishlist.delete as jest.Mock).mockResolvedValue(mockItem);

      const result = await wishlistService.removeFromWishlist(userId, eventId);

      expect(result).toBe(true);
      expect(mockPrisma.wishlist.delete).toHaveBeenCalledWith({ where: { id: mockItem.id } });
    });

    it('should throw error if wishlist item not found', async () => {
      const userId = 1;
      const eventId = 999;

      (mockPrisma.wishlist.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(wishlistService.removeFromWishlist(userId, eventId)).rejects.toThrow(
        'Wishlist item not found'
      );
    });
  });

  describe('getUserWishlist', () => {
    it('should return user wishlist with event details', async () => {
      const userId = 1;
      const mockWishlist = [
        {
          id: 1,
          userId,
          eventId: 10,
          createdAt: new Date(),
          event: {
            id: 10,
            title: 'Concert',
            artist: 'Artist',
            category: 'Music',
            date: new Date(),
            location: 'Stadium',
            imageUrl: 'image.jpg',
            description: 'Description',
          },
        },
      ];

      (mockPrisma.wishlist.findMany as jest.Mock).mockResolvedValue(mockWishlist);

      const result = await wishlistService.getUserWishlist(userId);

      expect(result).toEqual(mockWishlist);
      expect(mockPrisma.wishlist.findMany).toHaveBeenCalledWith({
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
    });

    it('should return empty array if no wishlist items', async () => {
      const userId = 1;

      (mockPrisma.wishlist.findMany as jest.Mock).mockResolvedValue([]);

      const result = await wishlistService.getUserWishlist(userId);

      expect(result).toEqual([]);
    });
  });

  describe('checkIfExists', () => {
    it('should return true if event is in wishlist', async () => {
      const userId = 1;
      const eventId = 10;
      const mockItem = { id: 1, userId, eventId, createdAt: new Date() };

      (mockPrisma.wishlist.findFirst as jest.Mock).mockResolvedValue(mockItem);

      const result = await wishlistService.checkIfExists(userId, eventId);

      expect(result).toBe(true);
    });

    it('should return false if event is not in wishlist', async () => {
      const userId = 1;
      const eventId = 999;

      (mockPrisma.wishlist.findFirst as jest.Mock).mockResolvedValue(null);

      const result = await wishlistService.checkIfExists(userId, eventId);

      expect(result).toBe(false);
    });
  });

  describe('clearWishlist', () => {
    it('should clear all wishlist items for user', async () => {
      const userId = 1;
      const mockResult = { count: 5 };

      (mockPrisma.wishlist.deleteMany as jest.Mock).mockResolvedValue(mockResult);

      const result = await wishlistService.clearWishlist(userId);

      expect(result).toBe(5);
      expect(mockPrisma.wishlist.deleteMany).toHaveBeenCalledWith({ where: { userId } });
    });

    it('should return 0 if no items to delete', async () => {
      const userId = 1;
      const mockResult = { count: 0 };

      (mockPrisma.wishlist.deleteMany as jest.Mock).mockResolvedValue(mockResult);

      const result = await wishlistService.clearWishlist(userId);

      expect(result).toBe(0);
    });
  });

  describe('getWishlistCount', () => {
    it('should return wishlist count', async () => {
      const userId = 1;

      (mockPrisma.wishlist.count as jest.Mock).mockResolvedValue(3);

      const result = await wishlistService.getWishlistCount(userId);

      expect(result).toBe(3);
      expect(mockPrisma.wishlist.count).toHaveBeenCalledWith({ where: { userId } });
    });

    it('should return 0 if wishlist is empty', async () => {
      const userId = 1;

      (mockPrisma.wishlist.count as jest.Mock).mockResolvedValue(0);

      const result = await wishlistService.getWishlistCount(userId);

      expect(result).toBe(0);
    });
  });

  describe('getUsersInterestedInEvent', () => {
    it('should return array of user IDs interested in event', async () => {
      const eventId = 10;
      const mockItems = [{ userId: 1 }, { userId: 2 }, { userId: 3 }];

      (mockPrisma.wishlist.findMany as jest.Mock).mockResolvedValue(mockItems);

      const result = await wishlistService.getUsersInterestedInEvent(eventId);

      expect(result).toEqual([1, 2, 3]);
      expect(mockPrisma.wishlist.findMany).toHaveBeenCalledWith({
        where: { eventId },
        select: { userId: true },
      });
    });

    it('should return empty array if no users interested', async () => {
      const eventId = 999;

      (mockPrisma.wishlist.findMany as jest.Mock).mockResolvedValue([]);

      const result = await wishlistService.getUsersInterestedInEvent(eventId);

      expect(result).toEqual([]);
    });
  });
});

