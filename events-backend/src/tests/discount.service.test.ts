import { discountService } from '../services/discount.service';
import { loyaltyPointsService } from '../services/loyaltyPoints.service';

// Mock the loyaltyPointsService
jest.mock('../services/loyaltyPoints.service', () => ({
  loyaltyPointsService: {
    getTotalPoints: jest.fn(),
  },
}));

describe('DiscountService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getAvailableDiscounts', () => {
    it('should return all discounts with availability status for user with 0 points', async () => {
      // Mock user with 0 points
      (loyaltyPointsService.getTotalPoints as jest.Mock).mockResolvedValue(0);

      const discounts = await discountService.getAvailableDiscounts(1);

      expect(discounts).toHaveLength(6);
      expect(discounts[0]).toMatchObject({
        code: 'RED5',
        discount: 5,
        requiredPoints: 150,
        isAvailable: false,
        pointsNeeded: 150,
      });
      expect(discounts[1]).toMatchObject({
        code: 'RED10',
        discount: 10,
        requiredPoints: 400,
        isAvailable: false,
        pointsNeeded: 400,
      });
    });

    it('should return all discounts as available for user with 2500+ points', async () => {
      // Mock user with 2600 points (enough for all discounts)
      (loyaltyPointsService.getTotalPoints as jest.Mock).mockResolvedValue(2600);

      const discounts = await discountService.getAvailableDiscounts(1);

      expect(discounts).toHaveLength(6);
      discounts.forEach((discount) => {
        expect(discount.isAvailable).toBe(true);
      });
    });

    it('should return only RED5 as available for user with 150 points', async () => {
      // Mock user with 150 points (exactly enough for RED5)
      (loyaltyPointsService.getTotalPoints as jest.Mock).mockResolvedValue(150);

      const discounts = await discountService.getAvailableDiscounts(1);

      // Only RED5 should be available
      expect(discounts[0].isAvailable).toBe(true); // RED5 (150 points)
      expect(discounts[1].isAvailable).toBe(false); // RED10 (400 points)
      expect(discounts[2].isAvailable).toBe(false); // RED15 (700 points)
      expect(discounts[3].isAvailable).toBe(false); // RED20 (1100 points)
      expect(discounts[4].isAvailable).toBe(false); // RED25 (1600 points)
      expect(discounts[5].isAvailable).toBe(false); // RED30 (2500 points)
    });
  });

  describe('getUnlockedDiscounts', () => {
    it('should return only unlocked discounts', async () => {
      // Mock user with 150 points (only RED5 available)
      (loyaltyPointsService.getTotalPoints as jest.Mock).mockResolvedValue(150);

      const unlocked = await discountService.getUnlockedDiscounts(1);

      expect(unlocked).toHaveLength(1);
      expect(unlocked.map((d) => d.code)).toEqual(['RED5']);
    });
  });

  describe('validateDiscountCode', () => {
    it('should validate correct discount code for user with sufficient points', async () => {
      // Mock user with 400 points (enough for RED10)
      (loyaltyPointsService.getTotalPoints as jest.Mock).mockResolvedValue(400);

      const result = await discountService.validateDiscountCode(1, 'RED10');

      expect(result.valid).toBe(true);
      expect(result.discount).toBe(10);
    });

    it('should reject discount code if user has insufficient points', async () => {
      // Mock user with 10 points (not enough for RED15)
      (loyaltyPointsService.getTotalPoints as jest.Mock).mockResolvedValue(10);

      const result = await discountService.validateDiscountCode(1, 'RED15');

      expect(result.valid).toBe(false);
      expect(result.message).toContain('Cod indisponibil');
    });

    it('should reject invalid discount code', async () => {
      // Mock user with 100 points
      (loyaltyPointsService.getTotalPoints as jest.Mock).mockResolvedValue(100);

      const result = await discountService.validateDiscountCode(1, 'INVALID');

      expect(result.valid).toBe(false);
      expect(result.message).toBe('Cod de reducere invalid');
    });

    it('should be case insensitive', async () => {
      // Mock user with 400 points (enough for RED10)
      (loyaltyPointsService.getTotalPoints as jest.Mock).mockResolvedValue(400);

      const result = await discountService.validateDiscountCode(1, 'red10');

      expect(result.valid).toBe(true);
      expect(result.discount).toBe(10);
    });
  });

  describe('calculateDiscountedPrice', () => {
    it('should calculate discounted price correctly', () => {
      const price = discountService.calculateDiscountedPrice(100, 10);
      expect(price).toBe(90);
    });

    it('should handle 0% discount', () => {
      const price = discountService.calculateDiscountedPrice(100, 0);
      expect(price).toBe(100);
    });

    it('should handle 100% discount', () => {
      const price = discountService.calculateDiscountedPrice(100, 100);
      expect(price).toBe(0);
    });

    it('should throw error for invalid discount percentage', () => {
      expect(() => discountService.calculateDiscountedPrice(100, -10)).toThrow();
      expect(() => discountService.calculateDiscountedPrice(100, 150)).toThrow();
    });

    it('should round to 2 decimal places', () => {
      const price = discountService.calculateDiscountedPrice(99.99, 15);
      expect(price).toBe(84.99);
    });
  });

  describe('getBestDiscount', () => {
    it('should return the highest available discount', async () => {
      // Mock user with 1600 points (can access RED5, RED10, RED15, RED20, RED25)
      (loyaltyPointsService.getTotalPoints as jest.Mock).mockResolvedValue(1600);

      const best = await discountService.getBestDiscount(1);

      expect(best).not.toBeNull();
      expect(best?.code).toBe('RED25');
      expect(best?.discount).toBe(25);
    });

    it('should return RED5 for user with 150 points', async () => {
      // User with 150 points can only access RED5
      (loyaltyPointsService.getTotalPoints as jest.Mock).mockResolvedValue(150);

      const best = await discountService.getBestDiscount(1);

      // RED5 should be available (requires 150 points)
      expect(best).not.toBeNull();
      expect(best?.code).toBe('RED5');
    });
  });
});

