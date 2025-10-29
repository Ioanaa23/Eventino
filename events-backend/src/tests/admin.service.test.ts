import { AdminService } from '../services/admin.service';
import { PrismaClient } from '@prisma/client';

// Mock Prisma Client
const mockPrisma = {
  user: {
    count: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
  },
  event: {
    count: jest.fn(),
    groupBy: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
  ticketReservation: {
    count: jest.fn(),
    aggregate: jest.fn(),
    findMany: jest.fn(),
  },
  paidReservation: {
    count: jest.fn(),
    aggregate: jest.fn(),
    findMany: jest.fn(),
  },
  ticketType: {
    findMany: jest.fn(),
  },
  seat: {
    count: jest.fn(),
  },
} as unknown as PrismaClient;

describe('AdminService', () => {
  let adminService: AdminService;

  beforeEach(() => {
    jest.clearAllMocks();
    // Create a new instance with mocked prisma
    adminService = new AdminService();
    // Replace the internal prisma instance
    (adminService as any).prisma = mockPrisma;
  });

  describe('getUserStats', () => {
    it('should return user statistics', async () => {
      (mockPrisma.user.count as jest.Mock)
        .mockResolvedValueOnce(100) // totalUsers
        .mockResolvedValueOnce(15)  // newUsersThisMonth
        .mockResolvedValueOnce(45)  // activeUsers
        .mockResolvedValueOnce(5);  // adminCount

      const result = await adminService.getUserStats();

      expect(result).toEqual({
        totalUsers: 100,
        newUsersThisMonth: 15,
        activeUsers: 45,
        adminCount: 5,
        regularUsers: 95,
      });
      expect(mockPrisma.user.count).toHaveBeenCalledTimes(4);
    });

    it('should handle zero users', async () => {
      (mockPrisma.user.count as jest.Mock)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0);

      const result = await adminService.getUserStats();

      expect(result).toEqual({
        totalUsers: 0,
        newUsersThisMonth: 0,
        activeUsers: 0,
        adminCount: 0,
        regularUsers: 0,
      });
    });
  });

  describe('getEventStats', () => {
    it('should return event statistics', async () => {
      (mockPrisma.event.count as jest.Mock)
        .mockResolvedValueOnce(50)  // totalEvents
        .mockResolvedValueOnce(30)  // upcomingEvents
        .mockResolvedValueOnce(20); // pastEvents

      (mockPrisma.event.groupBy as jest.Mock).mockResolvedValue([
        { category: 'Concert', _count: { category: 25 } },
        { category: 'Festival', _count: { category: 15 } },
      ]);

      (mockPrisma.event.findMany as jest.Mock).mockResolvedValue([
        {
          id: 1,
          title: 'Event 1',
          artist: 'Artist 1',
          _count: { ticketReservations: 10, paidReservations: 20 },
        },
        {
          id: 2,
          title: 'Event 2',
          artist: 'Artist 2',
          _count: { ticketReservations: 5, paidReservations: 15 },
        },
      ]);

      const result = await adminService.getEventStats();

      expect(result.totalEvents).toBe(50);
      expect(result.upcomingEvents).toBe(30);
      expect(result.pastEvents).toBe(20);
      expect(result.eventsByCategory).toHaveLength(2);
      expect(result.popularEvents).toHaveLength(2);
      expect(result.popularEvents[0].totalReservations).toBe(30);
    });
  });

  describe('getReservationStats', () => {
    it('should return reservation and revenue statistics', async () => {
      (mockPrisma.ticketReservation.count as jest.Mock).mockResolvedValue(50);
      (mockPrisma.paidReservation.count as jest.Mock).mockResolvedValue(100);

      (mockPrisma.paidReservation.aggregate as jest.Mock)
        .mockResolvedValueOnce({
          _sum: { amount: 10000 },
          _avg: { amount: 100 },
          _count: 100,
        })
        .mockResolvedValueOnce({
          _sum: { amount: 3000 },
          _count: 30,
        });

      (mockPrisma.paidReservation.findMany as jest.Mock).mockResolvedValue([
        { amount: 100, createdAt: new Date('2025-10-20') },
        { amount: 150, createdAt: new Date('2025-10-21') },
      ]);

      const result = await adminService.getReservationStats();

      expect(result.totalReservations).toBe(150);
      expect(result.unpaidReservations).toBe(50);
      expect(result.paidReservations).toBe(100);
      expect(result.totalRevenue).toBe(10000);
      expect(result.averageReservationValue).toBe(100);
      expect(result.monthlyRevenue).toBe(3000);
      expect(result.dailyRevenue).toBeInstanceOf(Array);
    });

    it('should handle no revenue data', async () => {
      (mockPrisma.ticketReservation.count as jest.Mock).mockResolvedValue(0);
      (mockPrisma.paidReservation.count as jest.Mock).mockResolvedValue(0);

      (mockPrisma.paidReservation.aggregate as jest.Mock)
        .mockResolvedValueOnce({
          _sum: { amount: null },
          _avg: { amount: null },
          _count: 0,
        })
        .mockResolvedValueOnce({
          _sum: { amount: null },
          _count: 0,
        });

      (mockPrisma.paidReservation.findMany as jest.Mock).mockResolvedValue([]);

      const result = await adminService.getReservationStats();

      expect(result.totalRevenue).toBe(0);
      expect(result.averageReservationValue).toBe(0);
      expect(result.monthlyRevenue).toBe(0);
    });
  });

  describe('getDashboardStats', () => {
    it('should return combined dashboard statistics', async () => {
      // Mock all necessary calls for getUserStats
      (mockPrisma.user.count as jest.Mock)
        .mockResolvedValueOnce(100)
        .mockResolvedValueOnce(15)
        .mockResolvedValueOnce(45)
        .mockResolvedValueOnce(5);

      // Mock for getEventStats
      (mockPrisma.event.count as jest.Mock)
        .mockResolvedValueOnce(50)
        .mockResolvedValueOnce(30)
        .mockResolvedValueOnce(20);

      (mockPrisma.event.groupBy as jest.Mock).mockResolvedValue([]);
      (mockPrisma.event.findMany as jest.Mock).mockResolvedValue([]);

      // Mock for getReservationStats
      (mockPrisma.ticketReservation.count as jest.Mock).mockResolvedValue(50);
      (mockPrisma.paidReservation.count as jest.Mock).mockResolvedValue(100);
      (mockPrisma.paidReservation.aggregate as jest.Mock)
        .mockResolvedValueOnce({
          _sum: { amount: 10000 },
          _avg: { amount: 100 },
          _count: 100,
        })
        .mockResolvedValueOnce({
          _sum: { amount: 3000 },
          _count: 30,
        });
      (mockPrisma.paidReservation.findMany as jest.Mock).mockResolvedValue([]);

      const result = await adminService.getDashboardStats();

      expect(result).toHaveProperty('users');
      expect(result).toHaveProperty('events');
      expect(result).toHaveProperty('reservations');
      expect(result).toHaveProperty('generatedAt');
      expect(result.users.totalUsers).toBe(100);
      expect(result.events.totalEvents).toBe(50);
      expect(result.reservations.totalReservations).toBe(150);
    });
  });

  describe('getAllUsers', () => {
    it('should return paginated users list', async () => {
      const mockUsers = [
        {
          id: 1,
          email: 'user1@example.com',
          roles: ['USER'],
          createdAt: new Date(),
          _count: { ticketReservations: 2, paidReservations: 3, wishlistItems: 1 },
        },
        {
          id: 2,
          email: 'admin@example.com',
          roles: ['ADMIN'],
          createdAt: new Date(),
          _count: { ticketReservations: 0, paidReservations: 0, wishlistItems: 0 },
        },
      ];

      (mockPrisma.user.findMany as jest.Mock).mockResolvedValue(mockUsers);
      (mockPrisma.user.count as jest.Mock).mockResolvedValue(25);

      const result = await adminService.getAllUsers(1, 50);

      expect(result.users).toHaveLength(2);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.totalCount).toBe(25);
      expect(result.pagination.totalPages).toBe(1);
      expect(result.users[0].reservationCount).toBe(5);
    });

    it('should handle pagination correctly', async () => {
      (mockPrisma.user.findMany as jest.Mock).mockResolvedValue([]);
      (mockPrisma.user.count as jest.Mock).mockResolvedValue(100);

      const result = await adminService.getAllUsers(2, 20);

      expect(result.pagination.page).toBe(2);
      expect(result.pagination.limit).toBe(20);
      expect(result.pagination.totalPages).toBe(5);
    });
  });

  describe('deleteUser', () => {
    it('should delete a user successfully', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        password: 'hashed',
        roles: ['USER'],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (mockPrisma.user.delete as jest.Mock).mockResolvedValue(mockUser);

      const result = await adminService.deleteUser(1);

      expect(result.message).toBe('User deleted successfully');
      expect(result.userId).toBe(1);
      expect(mockPrisma.user.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('should throw error if user not found', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(adminService.deleteUser(999)).rejects.toThrow('User not found');
    });
  });

  describe('updateUserRole', () => {
    it('should update user roles successfully', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        password: 'hashed',
        roles: ['USER'],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedUser = {
        id: 1,
        email: 'test@example.com',
        roles: ['USER', 'ADMIN'],
      };

      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (mockPrisma.user.update as jest.Mock).mockResolvedValue(updatedUser);

      const result = await adminService.updateUserRole(1, ['USER', 'ADMIN']);

      expect(result.roles).toContain('ADMIN');
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { roles: ['USER', 'ADMIN'] },
        select: { id: true, email: true, roles: true },
      });
    });

    it('should throw error if user not found', async () => {
      (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(adminService.updateUserRole(999, ['ADMIN'])).rejects.toThrow('User not found');
    });
  });

  describe('getEventReport', () => {
    it('should return detailed event report', async () => {
      const mockEvent = {
        id: 1,
        title: 'Test Event',
        artist: 'Test Artist',
        date: new Date(),
        location: 'Test Location',
        ticketTypes: [
          { id: 1, name: 'VIP', price: 100, availableQuantity: 50 },
        ],
        _count: {
          ticketReservations: 10,
          paidReservations: 20,
          seats: 100,
        },
      };

      (mockPrisma.event.findUnique as jest.Mock).mockResolvedValue(mockEvent);
      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { amount: 2000 },
        _count: 20,
      });
      (mockPrisma.seat.count as jest.Mock).mockResolvedValue(60);

      const result = await adminService.getEventReport(1);

      expect(result.event.title).toBe('Test Event');
      expect(result.ticketTypes).toHaveLength(1);
      expect(result.stats.totalSeats).toBe(100);
      expect(result.stats.occupiedSeats).toBe(60);
      expect(result.stats.availableSeats).toBe(40);
      expect(result.stats.totalRevenue).toBe(2000);
    });

    it('should throw error if event not found', async () => {
      (mockPrisma.event.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(adminService.getEventReport(999)).rejects.toThrow('Event not found');
    });
  });
});





