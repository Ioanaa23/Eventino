import { Router } from 'express';
import Joi from 'joi';
import {
  getAllDiscounts,
  getUnlockedDiscounts,
  validateDiscount,
  getBestDiscount,
} from '../controllers/discount.controller';
import { authenticate } from '../middleware/auth';
import { requireAuthenticated } from '../middleware/authorize';
import { validate } from '../middleware/validator';

const router = Router();

// Validation schemas
const validateDiscountSchema = Joi.object({
  code: Joi.string().required().messages({
    'any.required': 'Discount code is required',
    'string.empty': 'Discount code cannot be empty',
  }),
});

// All discount routes require authentication
router.use(authenticate);
router.use(requireAuthenticated);

/**
 * @route   GET /api/discounts
 * @desc    Get all discount codes with availability status
 * @access  Private
 */
router.get('/', getAllDiscounts);

/**
 * @route   GET /api/discounts/available
 * @desc    Get only unlocked (available) discount codes
 * @access  Private
 */
router.get('/available', getUnlockedDiscounts);

/**
 * @route   GET /api/discounts/best
 * @desc    Get best available discount for user
 * @access  Private
 */
router.get('/best', getBestDiscount);

/**
 * @route   POST /api/discounts/validate
 * @desc    Validate a discount code
 * @access  Private
 */
router.post('/validate', validate(validateDiscountSchema), validateDiscount);

export default router;

