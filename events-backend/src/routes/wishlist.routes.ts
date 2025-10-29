import { Router } from 'express';
import Joi from 'joi';
import {
  addToWishlist,
  removeFromWishlist,
  getUserWishlist,
  checkWishlistStatus,
  clearWishlist,
  getWishlistCount,
} from '../controllers/wishlist.controller';
import { authenticate } from '../middleware/auth';
import { requireAuthenticated } from '../middleware/authorize';
import { validate } from '../middleware/validator';

const router = Router();

// Validation schemas
const addToWishlistSchema = Joi.object({
  eventId: Joi.number().integer().positive().required(),
});

// All wishlist routes require authentication
router.use(authenticate);
router.use(requireAuthenticated);

/**
 * @route   POST /api/wishlist
 * @desc    Add event to wishlist
 * @access  Private
 */
router.post('/', validate(addToWishlistSchema), addToWishlist);

/**
 * @route   GET /api/wishlist
 * @desc    Get user's wishlist
 * @access  Private
 */
router.get('/', getUserWishlist);

/**
 * @route   GET /api/wishlist/count
 * @desc    Get wishlist item count
 * @access  Private
 */
router.get('/count', getWishlistCount);

/**
 * @route   GET /api/wishlist/check/:eventId
 * @desc    Check if event is in wishlist
 * @access  Private
 */
router.get('/check/:eventId', checkWishlistStatus);

/**
 * @route   DELETE /api/wishlist/:eventId
 * @desc    Remove event from wishlist
 * @access  Private
 */
router.delete('/:eventId', removeFromWishlist);

/**
 * @route   DELETE /api/wishlist
 * @desc    Clear entire wishlist
 * @access  Private
 */
router.delete('/', clearWishlist);

export default router;

