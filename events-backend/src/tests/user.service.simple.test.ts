import { UserService } from '../services/user.service';
import { Role } from '@prisma/client';

describe('UserService - Basic Tests', () => {
  let userService: UserService;

  beforeEach(() => {
    // Create service with a mock Prisma client
    const mockPrisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
      },
    } as any;

    userService = new UserService(mockPrisma);
  });

  describe('hashPassword', () => {
    it('should hash a password successfully', async () => {
      const password = 'Test123!';
      const hash = await userService.hashPassword(password);

      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(20);
      expect(hash).toMatch(/^\$2[aby]\$/); // bcrypt hash format
    });

    it('should generate different hashes for the same password (bcrypt salt)', async () => {
      const password = 'Test123!';
      const hash1 = await userService.hashPassword(password);
      const hash2 = await userService.hashPassword(password);

      expect(hash1).not.toBe(hash2);
    });

    it('should handle different passwords', async () => {
      const password1 = 'Test123!';
      const password2 = 'Different456!';
      const hash1 = await userService.hashPassword(password1);
      const hash2 = await userService.hashPassword(password2);

      expect(hash1).not.toBe(hash2);
    });
  });

  describe('verifyPassword', () => {
    it('should verify correct password', async () => {
      const password = 'Test123!';
      const hash = await userService.hashPassword(password);
      const isValid = await userService.verifyPassword(password, hash);

      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const password = 'Test123!';
      const wrongPassword = 'Wrong123!';
      const hash = await userService.hashPassword(password);
      const isValid = await userService.verifyPassword(wrongPassword, hash);

      expect(isValid).toBe(false);
    });

    it('should reject empty password', async () => {
      const password = 'Test123!';
      const hash = await userService.hashPassword(password);
      const isValid = await userService.verifyPassword('', hash);

      expect(isValid).toBe(false);
    });

    it('should handle invalid hash gracefully', async () => {
      const password = 'Test123!';
      const invalidHash = 'not-a-valid-hash';
      const isValid = await userService.verifyPassword(password, invalidHash);

      expect(isValid).toBe(false);
    });
  });

  describe('toPublicUser', () => {
    it('should convert User to PublicUser (remove password)', () => {
      const user = {
        id: 1,
        email: 'test@example.com',
        password: 'hashed_password_should_be_removed',
        roles: [Role.USER],
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      const publicUser = userService.toPublicUser(user);

      expect(publicUser).toBeDefined();
      expect(publicUser.id).toBe(user.id);
      expect(publicUser.email).toBe(user.email);
      expect(publicUser.roles).toEqual(user.roles);
      expect(publicUser.createdAt).toEqual(user.createdAt);
      expect(publicUser.updatedAt).toEqual(user.updatedAt);
      expect((publicUser as any).password).toBeUndefined();
    });

    it('should handle ADMIN role', () => {
      const adminUser = {
        id: 2,
        email: 'admin@example.com',
        password: 'hashed_password',
        roles: [Role.ADMIN],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const publicUser = userService.toPublicUser(adminUser);

      expect(publicUser.roles).toContain(Role.ADMIN);
      expect((publicUser as any).password).toBeUndefined();
    });

    it('should handle multiple roles', () => {
      const multiRoleUser = {
        id: 3,
        email: 'multirole@example.com',
        password: 'hashed_password',
        roles: [Role.USER, Role.ADMIN],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const publicUser = userService.toPublicUser(multiRoleUser);

      expect(publicUser.roles).toHaveLength(2);
      expect(publicUser.roles).toContain(Role.USER);
      expect(publicUser.roles).toContain(Role.ADMIN);
    });
  });

  describe('Password security', () => {
    it('should create bcrypt hash with proper rounds', async () => {
      const password = 'Test123!';
      const hash = await userService.hashPassword(password);

      // Bcrypt hash format: $2a$10$... (10 rounds)
      expect(hash).toMatch(/^\$2[aby]\$\d{2}\$/);
    });

    it('should handle special characters in password', async () => {
      const password = 'T€$t!@#$%^&*()123';
      const hash = await userService.hashPassword(password);
      const isValid = await userService.verifyPassword(password, hash);

      expect(isValid).toBe(true);
    });

    it('should handle long passwords', async () => {
      const longPassword = 'A1b2C3d4E5f6'.repeat(10); // 120 chars
      const hash = await userService.hashPassword(longPassword);
      const isValid = await userService.verifyPassword(longPassword, hash);

      expect(isValid).toBe(true);
    });
  });
});

