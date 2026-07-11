import { Router } from 'express';
import {
  basicHealthCheck,
  detailedHealthCheck,
  readinessCheck,
  livenessCheck,
} from '../controllers/health.controller';

const router = Router();
router.get('/', basicHealthCheck);
router.get('/detailed', detailedHealthCheck);
router.get('/ready', readinessCheck);
router.get('/live', livenessCheck);

export default router;






