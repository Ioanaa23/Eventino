import { Request, Response } from 'express';
import { userService } from '../services/user.service';
import { jwtService } from '../services/jwt.service';
import { AuthResponse, UserIdResponse } from '../types';
import logger from '../config/logger';
import { getCurrentUser } from '../middleware/auth';
export class AuthController {
  
  async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      logger.info(`Registration attempt for email: ${email}`);
      const existingUser = await userService.findByEmail(email);
      if (existingUser) {
        logger.warn(`Registration failed: Email already exists - ${email}`);
        res.status(409).json({
          success: false,
          message: 'A user with this email already exists',
        } as AuthResponse);
        return;
      }
      const newUser = await userService.createUser(email, password);
      const token = jwtService.generateToken({
        id: newUser.id,
        userId: newUser.id,
        email: newUser.email,
        roles: newUser.roles,
      });

      logger.info(`User registered successfully: ${newUser.id} (${email})`);

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: {
          user: newUser,
          token,
        },
      } as AuthResponse);
    } catch (error) {
      logger.error('Registration error:', error);
      res.status(500).json({
        success: false,
        message: 'An error occurred during registration. Please try again.',
      } as AuthResponse);
    }
  }
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      logger.info(`Login attempt for email: ${email}`);
      const user = await userService.findByEmail(email);
      if (!user) {
        logger.warn(`Login failed: User not found - ${email}`);
        res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        } as AuthResponse);
        return;
      }
      const isPasswordValid = await userService.verifyPassword(
        password,
        user.password
      );

      if (!isPasswordValid) {
        logger.warn(`Login failed: Invalid password - ${email}`);
        res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        } as AuthResponse);
        return;
      }
      const token = jwtService.generateToken({
        id: user.id,
        userId: user.id,
        email: user.email,
        roles: user.roles,
      });
      const publicUser = userService.toPublicUser(user);

      logger.info(`User logged in successfully: ${user.id} (${email})`);

      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
          user: publicUser,
          token,
        },
      } as AuthResponse);
    } catch (error) {
      logger.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'An error occurred during login. Please try again.',
      } as AuthResponse);
    }
  }
  async getUserId(req: Request, res: Response): Promise<void> {
    try {
      
      const user = getCurrentUser(req);

      logger.info(`User ID requested: ${user.userId}`);

      res.status(200).json({
        success: true,
        userId: user.userId,
      } as UserIdResponse);
    } catch (error) {
      logger.error('Get user ID error:', error);
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }
  }
  async getCurrentUserProfile(req: Request, res: Response): Promise<void> {
    try {
      const user = getCurrentUser(req);
      const userProfile = await userService.getPublicUserById(user.userId);

      if (!userProfile) {
        logger.warn(`User profile not found: ${user.userId}`);
        res.status(404).json({
          success: false,
          message: 'User not found',
        });
        return;
      }

      logger.info(`User profile retrieved: ${user.userId}`);

      res.status(200).json({
        success: true,
        data: userProfile,
      });
    } catch (error) {
      logger.error('Get current user profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve user profile',
      });
    }
  }
  async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        res.status(400).json({
          success: false,
          message: 'Refresh token is required',
        });
        return;
      }
      const decoded = jwtService.verifyToken(refreshToken);
      const user = await userService.findById(decoded.userId);
      if (!user) {
        logger.warn(`Token refresh failed: User not found - ${decoded.userId}`);
        res.status(401).json({
          success: false,
          message: 'User not found',
        });
        return;
      }
      const newToken = jwtService.generateToken({
        id: user.id,
        userId: user.id,
        email: user.email,
        roles: user.roles,
      });
      const newRefreshToken = jwtService.generateRefreshToken({
        id: user.id,
        userId: user.id,
        email: user.email,
        roles: user.roles,
      });

      logger.info(`Token refreshed for user: ${user.id}`);

      res.status(200).json({
        success: true,
        data: {
          token: newToken,
          refreshToken: newRefreshToken,
        },
      });
    } catch (error) {
      logger.error('Token refresh error:', error);
      res.status(401).json({
        success: false,
        message: 'Invalid or expired refresh token',
      });
    }
  }
  async logout(req: Request, res: Response): Promise<void> {
    try {
      const user = getCurrentUser(req);
      logger.info(`User logged out: ${user.userId}`);

      res.status(200).json({
        success: true,
        message: 'Logout successful',
      });
    } catch (error) {
      logger.error('Logout error:', error);
      res.status(500).json({
        success: false,
        message: 'Logout failed',
      });
    }
  }
}
export const authController = new AuthController();
