import { PrismaClient, User, Role } from '@prisma/client';
import bcrypt from 'bcrypt';
import prisma from '../config/database';
import logger from '../config/logger';

// PublicUser type compatible with Prisma
type PublicUser = {
  id: number;
  email: string;
  roles: Role[];
  createdAt: Date;
  updatedAt: Date;
};

/**
 * UserService - Handles all user-related database operations
 */
export class UserService {
  private prisma: PrismaClient;
  private saltRounds: number = 10;

  constructor(prismaClient: PrismaClient = prisma) {
    this.prisma = prismaClient;
  }

  /**
   * Hash a password using bcrypt
   * @param password - Plain text password
   * @returns Hashed password
   */
  async hashPassword(password: string): Promise<string> {
    try {
      const hash = await bcrypt.hash(password, this.saltRounds);
      logger.info('Password hashed successfully');
      return hash;
    } catch (error) {
      logger.error('Error hashing password:', error);
      throw new Error('Failed to hash password');
    }
  }

  /**
   * Verify a password against a hash
   * @param password - Plain text password
   * @param hash - Hashed password
   * @returns True if password matches hash
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    try {
      const isValid = await bcrypt.compare(password, hash);
      logger.info(`Password verification: ${isValid ? 'success' : 'failed'}`);
      return isValid;
    } catch (error) {
      logger.error('Error verifying password:', error);
      return false;
    }
  }

  /**
   * Create a new user
   * @param email - User email
   * @param password - Plain text password (will be hashed)
   * @param roles - User roles (default: [USER])
   * @returns Created user (without password)
   */
  async createUser(
    email: string,
    password: string,
    roles: Role[] = [Role.USER]
  ): Promise<PublicUser> {
    try {
      // Check if user already exists
      const existingUser = await this.findByEmail(email);
      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // Hash password
      const hashedPassword = await this.hashPassword(password);

      // Create user
      const user = await this.prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          roles,
        },
        select: {
          id: true,
          email: true,
          roles: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      logger.info(`User created successfully: ${email}`);
      return user;
    } catch (error) {
      logger.error('Error creating user:', error);
      throw error;
    }
  }

  /**
   * Find user by email
   * @param email - User email
   * @returns User or null if not found
   */
  async findByEmail(email: string): Promise<User | null> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { email },
      });
      return user;
    } catch (error) {
      logger.error('Error finding user by email:', error);
      throw new Error('Failed to find user');
    }
  }

  /**
   * Find user by ID
   * @param id - User ID
   * @returns User or null if not found
   */
  async findById(id: number): Promise<User | null> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id },
      });
      return user;
    } catch (error) {
      logger.error('Error finding user by ID:', error);
      throw new Error('Failed to find user');
    }
  }

  /**
   * Get public user data (without password)
   * @param id - User ID
   * @returns Public user data or null if not found
   */
  async getPublicUserById(id: number): Promise<PublicUser | null> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          email: true,
          roles: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      return user;
    } catch (error) {
      logger.error('Error getting public user data:', error);
      throw new Error('Failed to get user data');
    }
  }

  /**
   * Update user email
   * @param id - User ID
   * @param email - New email
   * @returns Updated user (without password)
   */
  async updateEmail(id: number, email: string): Promise<PublicUser> {
    try {
      // Check if email is already taken by another user
      const existingUser = await this.findByEmail(email);
      if (existingUser && existingUser.id !== id) {
        throw new Error('Email is already taken');
      }

      const user = await this.prisma.user.update({
        where: { id },
        data: { email },
        select: {
          id: true,
          email: true,
          roles: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      logger.info(`User email updated: ${id}`);
      return user;
    } catch (error) {
      logger.error('Error updating user email:', error);
      throw error;
    }
  }

  /**
   * Update user password
   * @param id - User ID
   * @param currentPassword - Current password (for verification)
   * @param newPassword - New password (plain text, will be hashed)
   * @returns True if password was updated
   */
  async updatePassword(
    id: number,
    currentPassword: string,
    newPassword: string
  ): Promise<boolean> {
    try {
      // Get user with password
      const user = await this.findById(id);
      if (!user) {
        throw new Error('User not found');
      }

      // Verify current password
      const isValid = await this.verifyPassword(currentPassword, user.password);
      if (!isValid) {
        throw new Error('Current password is incorrect');
      }

      // Hash new password
      const hashedPassword = await this.hashPassword(newPassword);

      // Update password
      await this.prisma.user.update({
        where: { id },
        data: { password: hashedPassword },
      });

      logger.info(`User password updated: ${id}`);
      return true;
    } catch (error) {
      logger.error('Error updating password:', error);
      throw error;
    }
  }

  /**
   * Update user roles (admin only)
   * @param id - User ID
   * @param roles - New roles
   * @returns Updated user (without password)
   */
  async updateRoles(id: number, roles: Role[]): Promise<PublicUser> {
    try {
      const user = await this.prisma.user.update({
        where: { id },
        data: { roles },
        select: {
          id: true,
          email: true,
          roles: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      logger.info(`User roles updated: ${id}`);
      return user;
    } catch (error) {
      logger.error('Error updating user roles:', error);
      throw error;
    }
  }

  /**
   * Delete a user
   * @param id - User ID
   * @returns True if user was deleted
   */
  async deleteUser(id: number): Promise<boolean> {
    try {
      await this.prisma.user.delete({
        where: { id },
      });

      logger.info(`User deleted: ${id}`);
      return true;
    } catch (error) {
      logger.error('Error deleting user:', error);
      throw error;
    }
  }

  /**
   * Check if email exists
   * @param email - Email to check
   * @returns True if email exists
   */
  async emailExists(email: string): Promise<boolean> {
    try {
      const user = await this.findByEmail(email);
      return user !== null;
    } catch (error) {
      logger.error('Error checking email existence:', error);
      return false;
    }
  }

  /**
   * Get all users (admin only)
   * @returns Array of public user data
   */
  async getAllUsers(): Promise<PublicUser[]> {
    try {
      const users = await this.prisma.user.findMany({
        select: {
          id: true,
          email: true,
          roles: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return users;
    } catch (error) {
      logger.error('Error getting all users:', error);
      throw new Error('Failed to get users');
    }
  }

  /**
   * Convert User to PublicUser (removes password)
   * @param user - User object with password
   * @returns PublicUser object without password
   */
  toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      email: user.email,
      roles: user.roles,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}

// Export singleton instance
export const userService = new UserService();

