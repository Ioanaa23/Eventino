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
const validateDiscountSchema = Joi.object({
  code: Joi.string().required().messages({
    'any.required': 'Discount code is required',
    'string.empty': 'Discount code cannot be empty',
  }),
});
router.use(authenticate);
router.use(requireAuthenticated);
router.get('/', getAllDiscounts);
router.get('/available', getUnlockedDiscounts);
router.get('/best', getBestDiscount);
router.post('/validate', validate(validateDiscountSchema), validateDiscount);

export default router;
