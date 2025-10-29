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
const addToWishlistSchema = Joi.object({
  eventId: Joi.number().integer().positive().required(),
});
router.use(authenticate);
router.use(requireAuthenticated);
router.post('/', validate(addToWishlistSchema), addToWishlist);
router.get('/', getUserWishlist);
router.get('/count', getWishlistCount);
router.get('/check/:eventId', checkWishlistStatus);
router.delete('/:eventId', removeFromWishlist);
router.delete('/', clearWishlist);

export default router;
