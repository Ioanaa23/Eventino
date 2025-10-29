import { Request, Response } from 'express';
import { discountService } from '../services/discount.service';
import logger from '../config/logger';
export const getAllDiscounts = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const discounts = await discountService.getAvailableDiscounts(userId);

    res.status(200).json({
      success: true,
      data: discounts,
    });
    return;
  } catch (error: any) {
    logger.error('Error in getAllDiscounts controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get discounts',
      error: error.message,
    });
    return;
  }
};
export const getUnlockedDiscounts = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const discounts = await discountService.getUnlockedDiscounts(userId);

    res.status(200).json({
      success: true,
      data: discounts,
    });
    return;
  } catch (error: any) {
    logger.error('Error in getUnlockedDiscounts controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get unlocked discounts',
      error: error.message,
    });
    return;
  }
};
export const validateDiscount = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const { code } = req.body;

    if (!code) {
      res.status(400).json({
        success: false,
        message: 'Discount code is required',
      });
      return;
    }

    const validation = await discountService.validateDiscountCode(userId, code);

    res.status(validation.valid ? 200 : 400).json({
      success: validation.valid,
      message: validation.message,
      data: validation.valid ? { discount: validation.discount } : undefined,
    });
    return;
  } catch (error: any) {
    logger.error('Error in validateDiscount controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate discount code',
      error: error.message,
    });
    return;
  }
};
export const getBestDiscount = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const bestDiscount = await discountService.getBestDiscount(userId);

    res.status(200).json({
      success: true,
      data: bestDiscount,
    });
    return;
  } catch (error: any) {
    logger.error('Error in getBestDiscount controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get best discount',
      error: error.message,
    });
    return;
  }
};
