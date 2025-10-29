import { Router } from 'express';
import {
  getTotalPoints,
  getPointsHistory,
  getPointsSummary,
  getUserTier,
} from '../controllers/loyaltyPoints.controller';
import { authenticate } from '../middleware/auth';
import { requireAuthenticated } from '../middleware/authorize';

const router = Router();

// All loyalty points routes require authentication
router.use(authenticate);
router.use(requireAuthenticated);

/**
 * @route   GET /api/loyalty-points/total
 * @desc    Get total loyalty points
 * @access  Private
 */
router.get('/total', getTotalPoints);

/**
 * @route   GET /api/loyalty-points/history
 * @desc    Get loyalty points history
 * @access  Private
 */
router.get('/history', getPointsHistory);

/**
 * @route   GET /api/loyalty-points/summary
 * @desc    Get complete loyalty points summary
 * @access  Private
 */
router.get('/summary', getPointsSummary);

/**
 * @route   GET /api/loyalty-points/tier
 * @desc    Get user's loyalty tier with benefits
 * @access  Private
 */
router.get('/tier', getUserTier);

export default router;

