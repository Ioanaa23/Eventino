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
router.use(authenticate);
router.use(requireAuthenticated);
router.get('/total', getTotalPoints);
router.get('/history', getPointsHistory);
router.get('/summary', getPointsSummary);
router.get('/tier', getUserTier);

export default router;
