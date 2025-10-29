import { Request, Response } from 'express';
import { wishlistService } from '../services/wishlist.service';
import logger from '../config/logger';

/**
 * Add event to wishlist
 * @route POST /api/wishlist
 */
export const addToWishlist = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const { eventId } = req.body;

    const wishlistItem = await wishlistService.addToWishlist(userId, eventId);

    res.status(201).json({
      success: true,
      message: 'Event added to wishlist',
      data: wishlistItem,
    });
    return;
  } catch (error: any) {
    logger.error('Error in addToWishlist controller:', error);
    
    if (error.message === 'Event not found') {
      res.status(404).json({
        success: false,
        message: error.message,
      });
      return;
    }
    
    if (error.message === 'Event already in wishlist') {
      res.status(409).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: 'Failed to add to wishlist',
      error: error.message,
    });
    return;
  }
};

/**
 * Remove event from wishlist
 * @route DELETE /api/wishlist/:eventId
 */
export const removeFromWishlist = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const eventId = parseInt(req.params.eventId);
    if (isNaN(eventId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid event ID',
      });
      return;
    }

    await wishlistService.removeFromWishlist(userId, eventId);

    res.status(200).json({
      success: true,
      message: 'Event removed from wishlist',
    });
    return;
  } catch (error: any) {
    logger.error('Error in removeFromWishlist controller:', error);
    
    if (error.message === 'Wishlist item not found') {
      res.status(404).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: 'Failed to remove from wishlist',
      error: error.message,
    });
    return;
  }
};

/**
 * Get user's wishlist
 * @route GET /api/wishlist
 */
export const getUserWishlist = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const wishlist = await wishlistService.getUserWishlist(userId);

    res.status(200).json({
      success: true,
      message: 'Wishlist retrieved successfully',
      data: wishlist,
    });
    return;
  } catch (error: any) {
    logger.error('Error in getUserWishlist controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get wishlist',
      error: error.message,
    });
    return;
  }
};

/**
 * Check if event is in wishlist
 * @route GET /api/wishlist/check/:eventId
 */
export const checkWishlistStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const eventId = parseInt(req.params.eventId);
    if (isNaN(eventId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid event ID',
      });
      return;
    }

    const exists = await wishlistService.checkIfExists(userId, eventId);

    res.status(200).json({
      success: true,
      data: { inWishlist: exists },
    });
    return;
  } catch (error: any) {
    logger.error('Error in checkWishlistStatus controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check wishlist status',
      error: error.message,
    });
    return;
  }
};

/**
 * Clear entire wishlist
 * @route DELETE /api/wishlist
 */
export const clearWishlist = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const count = await wishlistService.clearWishlist(userId);

    res.status(200).json({
      success: true,
      message: `Cleared ${count} items from wishlist`,
      data: { itemsDeleted: count },
    });
    return;
  } catch (error: any) {
    logger.error('Error in clearWishlist controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear wishlist',
      error: error.message,
    });
    return;
  }
};

/**
 * Get wishlist count
 * @route GET /api/wishlist/count
 */
export const getWishlistCount = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const count = await wishlistService.getWishlistCount(userId);

    res.status(200).json({
      success: true,
      data: { count },
    });
    return;
  } catch (error: any) {
    logger.error('Error in getWishlistCount controller:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get wishlist count',
      error: error.message,
    });
    return;
  }
};

