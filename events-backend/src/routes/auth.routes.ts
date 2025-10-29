import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { validate } from '../middleware/validator';
import { loginSchema, registerSchema } from '../utils/validators';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    await authController.register(req, res);
  })
);
router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    await authController.login(req, res);
  })
);
router.get(
  '/user-id',
  authenticate,
  asyncHandler(async (req, res) => {
    await authController.getUserId(req, res);
  })
);
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    await authController.getCurrentUserProfile(req, res);
  })
);
router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    await authController.refreshToken(req, res);
  })
);
router.post(
  '/logout',
  authenticate,
  asyncHandler(async (req, res) => {
    await authController.logout(req, res);
  })
);

export default router;
