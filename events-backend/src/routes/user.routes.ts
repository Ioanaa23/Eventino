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
router.use(authenticate);
router.use(requireAuthenticated);
router.get('/profile', getUserProfile);
router.put('/email', validate(updateEmailSchema), updateUserEmail);
router.put('/password', validate(changePasswordSchema), changePassword);
router.get('/reservations/history', getReservationHistory);
router.delete('/account', validate(deleteAccountSchema), deleteUserAccount);

export default router;
