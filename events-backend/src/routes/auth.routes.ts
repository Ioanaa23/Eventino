import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { validate } from '../middleware/validator';
import { loginSchema, registerSchema } from '../utils/validators';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    await authController.register(req, res);
  })
);

/**
 * @route   POST /api/auth/login
 * @desc    Login user and return JWT token
 * @access  Public
 */
router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    await authController.login(req, res);
  })
);

/**
 * @route   GET /api/auth/user-id
 * @desc    Get current user ID from JWT token
 * @access  Private (requires authentication)
 */
router.get(
  '/user-id',
  authenticate,
  asyncHandler(async (req, res) => {
    await authController.getUserId(req, res);
  })
);

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private (requires authentication)
 */
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    await authController.getCurrentUserProfile(req, res);
  })
);

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh JWT token using refresh token
 * @access  Public
 */
router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    await authController.refreshToken(req, res);
  })
);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (mainly client-side token removal)
 * @access  Private (requires authentication)
 */
router.post(
  '/logout',
  authenticate,
  asyncHandler(async (req, res) => {
    await authController.logout(req, res);
  })
);

export default router;







