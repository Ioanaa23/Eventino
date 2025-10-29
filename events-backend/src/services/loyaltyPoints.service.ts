import { PrismaClient } from '@prisma/client';
import prisma from '../config/database';
import logger from '../config/logger';

/**
 * Loyalty points history entry
 */
export interface LoyaltyPointsHistory {
  id: number;
  eventTitle: string;
  eventDate: Date;
  points: number;
  createdAt: Date;
  type: 'reservation' | 'paid_reservation';
}

/**
 * Loyalty points summary
 */
export interface LoyaltyPointsSummary {
  totalPoints: number;
  pointsFromReservations: number;
  pointsFromPaidReservations: number;
  totalReservations: number;
  totalPaidReservations: number;
  history: LoyaltyPointsHistory[];
}

/**
 * LoyaltyPointsService - Handles loyalty points tracking and calculations
 */
export class LoyaltyPointsService {
  private prisma: PrismaClient;

  constructor(prismaClient: PrismaClient = prisma) {
    this.prisma = prismaClient;
  }

  /**
   * Calculate total loyalty points for a user
   * Points are only counted from PAID reservations, not unpaid ones
   * @param userId - User ID
   * @returns Total loyalty points
   */
  async getTotalPoints(userId: number): Promise<number> {
    try {
      // Get points ONLY from paid reservations
      // Unpaid reservations don't grant actual loyalty points
      const paidReservationsPoints = await this.prisma.paidReservation.aggregate({
        where: { userId },
        _sum: {
          loyaltyPointsGranted: true,
        },
      });

      const total = paidReservationsPoints._sum.loyaltyPointsGranted || 0;

      logger.info(`User ${userId} has ${total} loyalty points (from paid reservations only)`);
      return total;
    } catch (error) {
      logger.error('Error calculating total points:', error);
      throw new Error('Failed to calculate loyalty points');
    }
  }

  /**
   * Get loyalty points from paid reservations only
   * @param userId - User ID
   * @returns Points from paid reservations
   */
  async getPaidReservationsPoints(userId: number): Promise<number> {
    try {
      const result = await this.prisma.paidReservation.aggregate({
        where: { userId },
        _sum: {
          loyaltyPointsGranted: true,
        },
      });

      return result._sum.loyaltyPointsGranted || 0;
    } catch (error) {
      logger.error('Error getting paid reservations points:', error);
      throw new Error('Failed to get paid reservations points');
    }
  }

  /**
   * Get loyalty points from unpaid reservations only
   * @param userId - User ID
   * @returns Points from unpaid reservations
   */
  async getUnpaidReservationsPoints(userId: number): Promise<number> {
    try {
      const result = await this.prisma.ticketReservation.aggregate({
        where: { userId },
        _sum: {
          loyaltyPointsGranted: true,
        },
      });

      return result._sum.loyaltyPointsGranted || 0;
    } catch (error) {
      logger.error('Error getting unpaid reservations points:', error);
      throw new Error('Failed to get unpaid reservations points');
    }
  }

  /**
   * Get complete loyalty points history
   * @param userId - User ID
   * @returns Loyalty points history with event details
   */
  async getPointsHistory(userId: number): Promise<LoyaltyPointsHistory[]> {
    try {
      // Get unpaid reservations history
      const reservations = await this.prisma.ticketReservation.findMany({
        where: {
          userId,
          loyaltyPointsGranted: { gt: 0 },
        },
        include: {
          event: {
            select: {
              title: true,
              date: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      // Get paid reservations history
      const paidReservations = await this.prisma.paidReservation.findMany({
        where: {
          userId,
          loyaltyPointsGranted: { gt: 0 },
        },
        include: {
          event: {
            select: {
              title: true,
              date: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      // Combine and format history
      const history: LoyaltyPointsHistory[] = [
        ...reservations.map((r) => ({
          id: r.id,
          eventTitle: r.event.title,
          eventDate: r.event.date,
          points: r.loyaltyPointsGranted,
          createdAt: r.createdAt,
          type: 'reservation' as const,
        })),
        ...paidReservations.map((pr) => ({
          id: pr.id,
          eventTitle: pr.event.title,
          eventDate: pr.event.date,
          points: pr.loyaltyPointsGranted,
          createdAt: pr.createdAt,
          type: 'paid_reservation' as const,
        })),
      ];

      // Sort by creation date (most recent first)
      history.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      logger.info(`Retrieved ${history.length} loyalty points history entries for user ${userId}`);
      return history;
    } catch (error) {
      logger.error('Error getting points history:', error);
      throw new Error('Failed to get loyalty points history');
    }
  }

  /**
   * Get complete loyalty points summary
   * @param userId - User ID
   * @returns Complete summary with total points, breakdown, and history
   */
  async getPointsSummary(userId: number): Promise<LoyaltyPointsSummary> {
    try {
      const [totalPoints, pointsFromReservations, pointsFromPaidReservations, history] =
        await Promise.all([
          this.getTotalPoints(userId),
          this.getUnpaidReservationsPoints(userId),
          this.getPaidReservationsPoints(userId),
          this.getPointsHistory(userId),
        ]);

      // Count total reservations
      const totalReservations = await this.prisma.ticketReservation.count({
        where: { userId },
      });

      const totalPaidReservations = await this.prisma.paidReservation.count({
        where: { userId },
      });

      const summary: LoyaltyPointsSummary = {
        totalPoints,
        pointsFromReservations,
        pointsFromPaidReservations,
        totalReservations,
        totalPaidReservations,
        history,
      };

      logger.info(`Generated loyalty points summary for user ${userId}`);
      return summary;
    } catch (error) {
      logger.error('Error getting points summary:', error);
      throw new Error('Failed to get loyalty points summary');
    }
  }

  /**
   * Calculate user's loyalty tier based on total points
   * @param userId - User ID
   * @returns Loyalty tier name
   */
  async getUserTier(userId: number): Promise<string> {
    try {
      const totalPoints = await this.getTotalPoints(userId);

      if (totalPoints >= 1000) {
        return 'PLATINUM';
      } else if (totalPoints >= 500) {
        return 'GOLD';
      } else if (totalPoints >= 250) {
        return 'SILVER';
      } else if (totalPoints >= 100) {
        return 'BRONZE';
      } else {
        return 'STANDARD';
      }
    } catch (error) {
      logger.error('Error getting user tier:', error);
      throw new Error('Failed to get user tier');
    }
  }

  /**
   * Get points needed for next tier
   * @param userId - User ID
   * @returns Points needed for next tier, or 0 if at max tier
   */
  async getPointsToNextTier(userId: number): Promise<number> {
    try {
      const totalPoints = await this.getTotalPoints(userId);

      if (totalPoints >= 1000) {
        return 0; // Already at max tier
      } else if (totalPoints >= 500) {
        return 1000 - totalPoints;
      } else if (totalPoints >= 250) {
        return 500 - totalPoints;
      } else if (totalPoints >= 100) {
        return 250 - totalPoints;
      } else {
        return 100 - totalPoints;
      }
    } catch (error) {
      logger.error('Error calculating points to next tier:', error);
      throw new Error('Failed to calculate points to next tier');
    }
  }

  /**
   * Get tier benefits description
   * @param tier - Tier name
   * @returns Array of benefits for the tier
   */
  getTierBenefits(tier: string): string[] {
    const benefits: Record<string, string[]> = {
      PLATINUM: [
        'Early access to all events',
        'Priority seating selection',
        '20% discount on all tickets',
        'Free seat upgrades when available',
        'VIP customer support',
        'Exclusive event invitations',
      ],
      GOLD: [
        'Early access to popular events',
        'Priority seating selection',
        '15% discount on all tickets',
        'Priority customer support',
      ],
      SILVER: [
        'Early access to selected events',
        '10% discount on all tickets',
        'Priority customer support',
      ],
      BRONZE: [
        '5% discount on all tickets',
        'Access to loyalty member events',
      ],
      STANDARD: ['Earn points on every purchase', 'Access to special promotions'],
    };

    return benefits[tier] || benefits.STANDARD;
  }
}

// Export singleton instance
export const loyaltyPointsService = new LoyaltyPointsService();

