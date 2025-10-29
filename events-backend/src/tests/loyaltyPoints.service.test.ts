import { LoyaltyPointsService } from '../services/loyaltyPoints.service';
import { PrismaClient } from '@prisma/client';

// Mock Prisma Client
const mockPrisma = {
  ticketReservation: {
    aggregate: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
  },
  paidReservation: {
    aggregate: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
  },
} as unknown as PrismaClient;

describe('LoyaltyPointsService', () => {
  let loyaltyPointsService: LoyaltyPointsService;

  beforeEach(() => {
    jest.clearAllMocks();
    loyaltyPointsService = new LoyaltyPointsService(mockPrisma);
  });

  describe('getTotalPoints', () => {
    it('should calculate total points from both reservations and paid reservations', async () => {
      const userId = 1;

      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 50 },
      });

      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 150 },
      });

      const result = await loyaltyPointsService.getTotalPoints(userId);

      expect(result).toBe(200);
    });

    it('should handle null values from aggregation', async () => {
      const userId = 1;

      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: null },
      });

      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: null },
      });

      const result = await loyaltyPointsService.getTotalPoints(userId);

      expect(result).toBe(0);
    });

    it('should handle mixed null and valid values', async () => {
      const userId = 1;

      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 75 },
      });

      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: null },
      });

      const result = await loyaltyPointsService.getTotalPoints(userId);

      expect(result).toBe(75);
    });
  });

  describe('getPaidReservationsPoints', () => {
    it('should return points from paid reservations', async () => {
      const userId = 1;

      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 200 },
      });

      const result = await loyaltyPointsService.getPaidReservationsPoints(userId);

      expect(result).toBe(200);
    });

    it('should return 0 if no paid reservations', async () => {
      const userId = 1;

      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: null },
      });

      const result = await loyaltyPointsService.getPaidReservationsPoints(userId);

      expect(result).toBe(0);
    });
  });

  describe('getUnpaidReservationsPoints', () => {
    it('should return points from unpaid reservations', async () => {
      const userId = 1;

      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 100 },
      });

      const result = await loyaltyPointsService.getUnpaidReservationsPoints(userId);

      expect(result).toBe(100);
    });

    it('should return 0 if no unpaid reservations', async () => {
      const userId = 1;

      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: null },
      });

      const result = await loyaltyPointsService.getUnpaidReservationsPoints(userId);

      expect(result).toBe(0);
    });
  });

  describe('getPointsHistory', () => {
    it('should return combined history from both reservation types', async () => {
      const userId = 1;
      const mockReservations = [
        {
          id: 1,
          loyaltyPointsGranted: 50,
          createdAt: new Date('2025-10-20'),
          event: { title: 'Concert A', date: new Date('2025-11-01') },
        },
      ];
      const mockPaidReservations = [
        {
          id: 2,
          loyaltyPointsGranted: 100,
          createdAt: new Date('2025-10-22'),
          event: { title: 'Concert B', date: new Date('2025-11-05') },
        },
      ];

      (mockPrisma.ticketReservation.findMany as jest.Mock).mockResolvedValue(mockReservations);
      (mockPrisma.paidReservation.findMany as jest.Mock).mockResolvedValue(mockPaidReservations);

      const result = await loyaltyPointsService.getPointsHistory(userId);

      expect(result).toHaveLength(2);
      expect(result[0].type).toBe('paid_reservation');
      expect(result[1].type).toBe('reservation');
      expect(result[0].points).toBe(100);
      expect(result[1].points).toBe(50);
    });

    it('should return empty array if no history', async () => {
      const userId = 1;

      (mockPrisma.ticketReservation.findMany as jest.Mock).mockResolvedValue([]);
      (mockPrisma.paidReservation.findMany as jest.Mock).mockResolvedValue([]);

      const result = await loyaltyPointsService.getPointsHistory(userId);

      expect(result).toEqual([]);
    });

    it('should sort history by creation date descending', async () => {
      const userId = 1;
      const mockReservations = [
        {
          id: 1,
          loyaltyPointsGranted: 50,
          createdAt: new Date('2025-10-25'),
          event: { title: 'Concert C', date: new Date('2025-11-10') },
        },
      ];
      const mockPaidReservations = [
        {
          id: 2,
          loyaltyPointsGranted: 100,
          createdAt: new Date('2025-10-20'),
          event: { title: 'Concert D', date: new Date('2025-11-15') },
        },
      ];

      (mockPrisma.ticketReservation.findMany as jest.Mock).mockResolvedValue(mockReservations);
      (mockPrisma.paidReservation.findMany as jest.Mock).mockResolvedValue(mockPaidReservations);

      const result = await loyaltyPointsService.getPointsHistory(userId);

      expect(result[0].createdAt.getTime()).toBeGreaterThan(result[1].createdAt.getTime());
    });
  });

  describe('getPointsSummary', () => {
    it('should return complete summary with all data', async () => {
      const userId = 1;

      // Mock aggregations
      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 50 },
      });
      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 150 },
      });

      // Mock counts
      (mockPrisma.ticketReservation.count as jest.Mock).mockResolvedValue(3);
      (mockPrisma.paidReservation.count as jest.Mock).mockResolvedValue(5);

      // Mock history
      (mockPrisma.ticketReservation.findMany as jest.Mock).mockResolvedValue([]);
      (mockPrisma.paidReservation.findMany as jest.Mock).mockResolvedValue([]);

      const result = await loyaltyPointsService.getPointsSummary(userId);

      expect(result.totalPoints).toBe(200);
      expect(result.pointsFromReservations).toBe(50);
      expect(result.pointsFromPaidReservations).toBe(150);
      expect(result.totalReservations).toBe(3);
      expect(result.totalPaidReservations).toBe(5);
      expect(result.history).toEqual([]);
    });
  });

  describe('getUserTier', () => {
    it('should return PLATINUM for 1000+ points', async () => {
      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 1000 },
      });
      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 0 },
      });

      const tier = await loyaltyPointsService.getUserTier(1);
      expect(tier).toBe('PLATINUM');
    });

    it('should return GOLD for 500-999 points', async () => {
      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 500 },
      });
      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 0 },
      });

      const tier = await loyaltyPointsService.getUserTier(1);
      expect(tier).toBe('GOLD');
    });

    it('should return SILVER for 250-499 points', async () => {
      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 250 },
      });
      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 0 },
      });

      const tier = await loyaltyPointsService.getUserTier(1);
      expect(tier).toBe('SILVER');
    });

    it('should return BRONZE for 100-249 points', async () => {
      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 100 },
      });
      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 0 },
      });

      const tier = await loyaltyPointsService.getUserTier(1);
      expect(tier).toBe('BRONZE');
    });

    it('should return STANDARD for <100 points', async () => {
      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 50 },
      });
      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 0 },
      });

      const tier = await loyaltyPointsService.getUserTier(1);
      expect(tier).toBe('STANDARD');
    });
  });

  describe('getPointsToNextTier', () => {
    it('should return 0 for PLATINUM tier (max tier)', async () => {
      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 1000 },
      });
      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 0 },
      });

      const points = await loyaltyPointsService.getPointsToNextTier(1);
      expect(points).toBe(0);
    });

    it('should return correct points for GOLD tier', async () => {
      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 600 },
      });
      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 0 },
      });

      const points = await loyaltyPointsService.getPointsToNextTier(1);
      expect(points).toBe(400);
    });

    it('should return correct points for SILVER tier', async () => {
      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 300 },
      });
      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 0 },
      });

      const points = await loyaltyPointsService.getPointsToNextTier(1);
      expect(points).toBe(200);
    });

    it('should return correct points for BRONZE tier', async () => {
      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 150 },
      });
      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 0 },
      });

      const points = await loyaltyPointsService.getPointsToNextTier(1);
      expect(points).toBe(100);
    });

    it('should return correct points for STANDARD tier', async () => {
      (mockPrisma.ticketReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 50 },
      });
      (mockPrisma.paidReservation.aggregate as jest.Mock).mockResolvedValue({
        _sum: { loyaltyPointsGranted: 0 },
      });

      const points = await loyaltyPointsService.getPointsToNextTier(1);
      expect(points).toBe(50);
    });
  });

  describe('getTierBenefits', () => {
    it('should return benefits for PLATINUM tier', () => {
      const benefits = loyaltyPointsService.getTierBenefits('PLATINUM');
      expect(benefits).toContain('Early access to all events');
      expect(benefits).toContain('20% discount on all tickets');
    });

    it('should return benefits for GOLD tier', () => {
      const benefits = loyaltyPointsService.getTierBenefits('GOLD');
      expect(benefits).toContain('15% discount on all tickets');
    });

    it('should return benefits for SILVER tier', () => {
      const benefits = loyaltyPointsService.getTierBenefits('SILVER');
      expect(benefits).toContain('10% discount on all tickets');
    });

    it('should return benefits for BRONZE tier', () => {
      const benefits = loyaltyPointsService.getTierBenefits('BRONZE');
      expect(benefits).toContain('5% discount on all tickets');
    });

    it('should return benefits for STANDARD tier', () => {
      const benefits = loyaltyPointsService.getTierBenefits('STANDARD');
      expect(benefits).toContain('Earn points on every purchase');
    });

    it('should return STANDARD benefits for unknown tier', () => {
      const benefits = loyaltyPointsService.getTierBenefits('UNKNOWN');
      expect(benefits).toContain('Earn points on every purchase');
    });
  });
});

