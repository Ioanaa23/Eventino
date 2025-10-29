import { Request, Response } from 'express';
import { loyaltyPointsService } from '../services/loyaltyPoints.service';
import logger from '../config/logger';
export const getTotalPoints = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const totalPoints = await loyaltyPointsService.getTotalPoints(userId);

    res.status(200).json({
      success: true,
      data: { totalPoints },
    });
    return;
  } catch (error: any) {
    logger.error('Error in getTotalPoints controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get total points',
      error: error.message,
    });
    return;
  }
};
export const getPointsHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const history = await loyaltyPointsService.getPointsHistory(userId);

    res.status(200).json({
      success: true,
      message: 'Loyalty points history retrieved successfully',
      data: history,
    });
    return;
  } catch (error: any) {
    logger.error('Error in getPointsHistory controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get points history',
      error: error.message,
    });
    return;
  }
};
export const getPointsSummary = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const summary = await loyaltyPointsService.getPointsSummary(userId);

    res.status(200).json({
      success: true,
      message: 'Loyalty points summary retrieved successfully',
      data: summary,
    });
    return;
  } catch (error: any) {
    logger.error('Error in getPointsSummary controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get points summary',
      error: error.message,
    });
    return;
  }
};
export const getUserTier = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const tier = await loyaltyPointsService.getUserTier(userId);
    const totalPoints = await loyaltyPointsService.getTotalPoints(userId);
    const pointsToNextTier = await loyaltyPointsService.getPointsToNextTier(userId);
    const benefits = loyaltyPointsService.getTierBenefits(tier);

    res.status(200).json({
      success: true,
      data: {
        tier,
        totalPoints,
        pointsToNextTier,
        benefits,
      },
    });
    return;
  } catch (error: any) {
    logger.error('Error in getUserTier controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user tier',
      error: error.message,
    });
    return;
  }
};
