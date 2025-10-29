import { PrismaClient } from '@prisma/client';
import prisma from '../config/database';
import logger from '../config/logger';
import { loyaltyPointsService } from './loyaltyPoints.service';
export interface DiscountCode {
  code: string;
  discount: number; 
  requiredPoints: number;
  description: string;
}
export interface AvailableDiscount extends DiscountCode {
  isAvailable: boolean;
  pointsNeeded?: number; 
}
export class DiscountService {
  private prisma: PrismaClient;
  private discountCodes: DiscountCode[] = [
    { code: 'RED5', discount: 5, requiredPoints: 150, description: 'Reducere 5% - necesită 150 puncte' },
    { code: 'RED10', discount: 10, requiredPoints: 400, description: 'Reducere 10% - necesită 400 puncte' },
    { code: 'RED15', discount: 15, requiredPoints: 700, description: 'Reducere 15% - necesită 700 puncte' },
    { code: 'RED20', discount: 20, requiredPoints: 1100, description: 'Reducere 20% - necesită 1100 puncte' },
    { code: 'RED25', discount: 25, requiredPoints: 1600, description: 'Reducere 25% - necesită 1600 puncte' },
    { code: 'RED30', discount: 30, requiredPoints: 2500, description: 'Reducere 30% - necesită 2500 puncte' },
  ];

  constructor(prismaClient: PrismaClient = prisma) {
    this.prisma = prismaClient;
  }
  async getAvailableDiscounts(userId: number): Promise<AvailableDiscount[]> {
    try {
      const totalPoints = await loyaltyPointsService.getTotalPoints(userId);

      const discounts = this.discountCodes.map((code) => {
        const isAvailable = totalPoints >= code.requiredPoints;
        const pointsNeeded = isAvailable ? 0 : code.requiredPoints - totalPoints;

        return {
          ...code,
          isAvailable,
          pointsNeeded: isAvailable ? undefined : pointsNeeded,
        };
      });

      logger.info(`Retrieved ${discounts.length} discount codes for user ${userId}`, {
        totalPoints,
        availableCount: discounts.filter((d) => d.isAvailable).length,
      });

      return discounts;
    } catch (error) {
      logger.error('Error getting available discounts:', error);
      throw new Error('Failed to get available discounts');
    }
  }
  async getUnlockedDiscounts(userId: number): Promise<DiscountCode[]> {
    try {
      const allDiscounts = await this.getAvailableDiscounts(userId);
      const unlocked = allDiscounts
        .filter((d) => d.isAvailable)
        .map(({ code, discount, requiredPoints, description }) => ({
          code,
          discount,
          requiredPoints,
          description,
        }));

      logger.info(`User ${userId} has ${unlocked.length} unlocked discount codes`);
      return unlocked;
    } catch (error) {
      logger.error('Error getting unlocked discounts:', error);
      throw new Error('Failed to get unlocked discounts');
    }
  }
  async validateDiscountCode(userId: number, code: string): Promise<{
    valid: boolean;
    discount?: number;
    message?: string;
  }> {
    try {
      const discountCode = this.discountCodes.find(
        (d) => d.code.toLowerCase() === code.toLowerCase()
      );

      if (!discountCode) {
        return {
          valid: false,
          message: 'Cod de reducere invalid',
        };
      }

      const totalPoints = await loyaltyPointsService.getTotalPoints(userId);

      if (totalPoints < discountCode.requiredPoints) {
        return {
          valid: false,
          message: `Cod indisponibil. Necesită ${discountCode.requiredPoints} puncte (ai ${totalPoints} puncte)`,
        };
      }

      logger.info(`Discount code validated successfully`, {
        userId,
        code: discountCode.code,
        discount: discountCode.discount,
      });

      return {
        valid: true,
        discount: discountCode.discount,
        message: `Reducere ${discountCode.discount}% aplicată cu succes!`,
      };
    } catch (error) {
      logger.error('Error validating discount code:', error);
      throw new Error('Failed to validate discount code');
    }
  }
  calculateDiscountedPrice(originalPrice: number, discountPercentage: number): number {
    if (discountPercentage < 0 || discountPercentage > 100) {
      throw new Error('Invalid discount percentage');
    }

    const discountAmount = (originalPrice * discountPercentage) / 100;
    const finalPrice = originalPrice - discountAmount;

    return Math.max(0, Math.round(finalPrice * 100) / 100); 
  }
  async getBestDiscount(userId: number): Promise<DiscountCode | null> {
    try {
      const unlocked = await this.getUnlockedDiscounts(userId);
      
      if (unlocked.length === 0) {
        return null;
      }
      const best = unlocked.reduce((prev, current) => 
        current.discount > prev.discount ? current : prev
      );

      logger.info(`Best discount for user ${userId}: ${best.code} (${best.discount}%)`);
      return best;
    } catch (error) {
      logger.error('Error getting best discount:', error);
      throw new Error('Failed to get best discount');
    }
  }
}
export const discountService = new DiscountService();
