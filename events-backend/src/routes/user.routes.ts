import { Router } from 'express';
import Joi from 'joi';
import {
  getUserProfile,
  updateUserEmail,
  changePassword,
  getReservationHistory,
  deleteUserAccount,
} from '../controllers/user.controller';
import { authenticate } from '../middleware/auth';
import { requireAuthenticated } from '../middleware/authorize';
import { validate } from '../middleware/validator';

const router = Router();

// Validation schemas
const updateEmailSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Invalid email format',
    'any.required': 'Email is required',
  }),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().min(6).required().messages({
    'string.min': 'Current password must be at least 6 characters',
    'any.required': 'Current password is required',
  }),
  newPassword: Joi.string()
    .min(6)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .required()
    .messages({
      'string.min': 'New password must be at least 6 characters',
      'string.pattern.base':
        'New password must contain at least one uppercase letter, one lowercase letter, and one number',
      'any.required': 'New password is required',
    }),
});

const deleteAccountSchema = Joi.object({
  password: Joi.string().required().messages({
    'any.required': 'Password is required to delete account',
  }),
});

// All user routes require authentication
router.use(authenticate);
router.use(requireAuthenticated);

/**
 * @route   GET /api/users/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/profile', getUserProfile);

/**
 * @route   PUT /api/users/email
 * @desc    Update user email
 * @access  Private
 */
router.put('/email', validate(updateEmailSchema), updateUserEmail);

/**
 * @route   PUT /api/users/password
 * @desc    Change user password
 * @access  Private
 */
router.put('/password', validate(changePasswordSchema), changePassword);

/**
 * @route   GET /api/users/reservations/history
 * @desc    Get complete reservation history (paid and unpaid)
 * @access  Private
 */
router.get('/reservations/history', getReservationHistory);

/**
 * @route   DELETE /api/users/account
 * @desc    Delete user account
 * @access  Private
 */
router.delete('/account', validate(deleteAccountSchema), deleteUserAccount);

export default router;

