import { Router } from 'express';
import {
  getDashboardStats,
  getUserStats,
  getEventStats,
  getReservationStats,
  getAllUsers,
  createUser,
  deleteUser,
  updateUserRole,
  getEventReport,
} from '../controllers/admin.controller';
import { authenticate } from '../middleware/auth';
import { requireAdmin } from '../middleware/authorize';

const router = Router();
router.use(authenticate);
router.use(requireAdmin);
router.get('/stats/dashboard', getDashboardStats);
router.get('/stats/users', getUserStats);
router.get('/stats/events', getEventStats);
router.get('/stats/reservations', getReservationStats);
router.get('/users', getAllUsers);
router.post('/users', createUser);
router.delete('/users/:userId', deleteUser);
router.put('/users/:userId/role', updateUserRole);
router.get('/events/:eventId/report', getEventReport);

export default router;
