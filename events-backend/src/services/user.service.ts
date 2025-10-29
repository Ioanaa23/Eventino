import { PrismaClient, User, Role } from '@prisma/client';
import bcrypt from 'bcrypt';
import prisma from '../config/database';
import logger from '../config/logger';
type PublicUser = {
  id: number;
  email: string;
  roles: Role[];
  createdAt: Date;
  updatedAt: Date;
};
export class UserService {
  private prisma: PrismaClient;
  private saltRounds: number = 10;

  constructor(prismaClient: PrismaClient = prisma) {
    this.prisma = prismaClient;
  }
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
  async createUser(
    email: string,
    password: string,
    roles: Role[] = [Role.USER]
  ): Promise<PublicUser> {
    try {
      
      const existingUser = await this.findByEmail(email);
      if (existingUser) {
        throw new Error('User with this email already exists');
      }
      const hashedPassword = await this.hashPassword(password);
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
  async updateEmail(id: number, email: string): Promise<PublicUser> {
    try {
      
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
  async updatePassword(
    id: number,
    currentPassword: string,
    newPassword: string
  ): Promise<boolean> {
    try {
      
      const user = await this.findById(id);
      if (!user) {
        throw new Error('User not found');
      }
      const isValid = await this.verifyPassword(currentPassword, user.password);
      if (!isValid) {
        throw new Error('Current password is incorrect');
      }
      const hashedPassword = await this.hashPassword(newPassword);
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
  async emailExists(email: string): Promise<boolean> {
    try {
      const user = await this.findByEmail(email);
      return user !== null;
    } catch (error) {
      logger.error('Error checking email existence:', error);
      return false;
    }
  }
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
export const userService = new UserService();
