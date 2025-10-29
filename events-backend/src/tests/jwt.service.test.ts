import { JwtService } from '../services/jwt.service';
import { Role } from '@prisma/client';
import { CustomUserDetails } from '../types';

describe('JwtService', () => {
  let jwtService: JwtService;
  const mockUserDetails: CustomUserDetails = {
    id: 1,
    userId: 1,
    email: 'test@example.com',
    roles: [Role.USER],
  };

  beforeEach(() => {
    jwtService = new JwtService();
  });

  describe('generateToken', () => {
    it('should generate a valid JWT token', () => {
      const token = jwtService.generateToken(mockUserDetails);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should generate different tokens for different users', () => {
      const user1 = { id: 1, userId: 1, email: 'user1@example.com', roles: [Role.USER] };
      const user2 = { id: 2, userId: 2, email: 'user2@example.com', roles: [Role.USER] };

      const token1 = jwtService.generateToken(user1);
      const token2 = jwtService.generateToken(user2);

      expect(token1).not.toBe(token2);
    });

    it('should include user details in token payload', () => {
      const token = jwtService.generateToken(mockUserDetails);
      const decoded = jwtService.decodeToken(token);

      expect(decoded).toBeDefined();
      expect(decoded?.userId).toBe(mockUserDetails.userId);
      expect(decoded?.email).toBe(mockUserDetails.email);
      expect(decoded?.roles).toEqual(mockUserDetails.roles);
    });
  });

  describe('verifyToken', () => {
    it('should verify a valid token', () => {
      const token = jwtService.generateToken(mockUserDetails);
      const decoded = jwtService.verifyToken(token);

      expect(decoded).toBeDefined();
      expect(decoded.userId).toBe(mockUserDetails.userId);
      expect(decoded.email).toBe(mockUserDetails.email);
    });

    it('should throw error for invalid token', () => {
      const invalidToken = 'invalid.token.here';

      expect(() => jwtService.verifyToken(invalidToken)).toThrow('Invalid token');
    });

    it('should throw error for malformed token', () => {
      const malformedToken = 'not-a-jwt-token';

      expect(() => jwtService.verifyToken(malformedToken)).toThrow();
    });
  });

  describe('decodeToken', () => {
    it('should decode token without verification', () => {
      const token = jwtService.generateToken(mockUserDetails);
      const decoded = jwtService.decodeToken(token);

      expect(decoded).toBeDefined();
      expect(decoded?.userId).toBe(mockUserDetails.userId);
      expect(decoded?.email).toBe(mockUserDetails.email);
    });

    it('should return null for invalid token', () => {
      const invalidToken = 'invalid.token';
      const decoded = jwtService.decodeToken(invalidToken);

      expect(decoded).toBeNull();
    });

    it('should include iat and exp fields', () => {
      const token = jwtService.generateToken(mockUserDetails);
      const decoded = jwtService.decodeToken(token);

      expect(decoded?.iat).toBeDefined();
      expect(decoded?.exp).toBeDefined();
      expect(typeof decoded?.iat).toBe('number');
      expect(typeof decoded?.exp).toBe('number');
    });
  });

  describe('extractTokenFromHeader', () => {
    it('should extract token from valid Bearer header', () => {
      const token = 'some.jwt.token';
      const authHeader = `Bearer ${token}`;

      const extracted = jwtService.extractTokenFromHeader(authHeader);

      expect(extracted).toBe(token);
    });

    it('should return null for undefined header', () => {
      const extracted = jwtService.extractTokenFromHeader(undefined);

      expect(extracted).toBeNull();
    });

    it('should return null for invalid format (no Bearer)', () => {
      const authHeader = 'some.jwt.token';

      const extracted = jwtService.extractTokenFromHeader(authHeader);

      expect(extracted).toBeNull();
    });

    it('should return null for invalid format (wrong prefix)', () => {
      const authHeader = 'Basic some.jwt.token';

      const extracted = jwtService.extractTokenFromHeader(authHeader);

      expect(extracted).toBeNull();
    });
  });

  describe('isTokenExpired', () => {
    it('should return false for fresh token', () => {
      const token = jwtService.generateToken(mockUserDetails);
      const isExpired = jwtService.isTokenExpired(token);

      expect(isExpired).toBe(false);
    });

    it('should return true for invalid token', () => {
      const invalidToken = 'invalid.token';
      const isExpired = jwtService.isTokenExpired(invalidToken);

      expect(isExpired).toBe(true);
    });
  });

  describe('getTokenExpiration', () => {
    it('should return expiration date for valid token', () => {
      const token = jwtService.generateToken(mockUserDetails);
      const expiration = jwtService.getTokenExpiration(token);

      expect(expiration).toBeInstanceOf(Date);
      expect(expiration!.getTime()).toBeGreaterThan(Date.now());
    });

    it('should return null for invalid token', () => {
      const invalidToken = 'invalid.token';
      const expiration = jwtService.getTokenExpiration(invalidToken);

      expect(expiration).toBeNull();
    });
  });

  describe('getTimeUntilExpiration', () => {
    it('should return positive number for fresh token', () => {
      const token = jwtService.generateToken(mockUserDetails);
      const timeLeft = jwtService.getTimeUntilExpiration(token);

      expect(timeLeft).toBeGreaterThan(0);
      // Should be approximately 24 hours (86400 seconds) minus a few seconds for execution
      expect(timeLeft).toBeLessThanOrEqual(86400);
      expect(timeLeft).toBeGreaterThan(86000);
    });

    it('should return 0 for invalid token', () => {
      const invalidToken = 'invalid.token';
      const timeLeft = jwtService.getTimeUntilExpiration(invalidToken);

      expect(timeLeft).toBe(0);
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a refresh token', () => {
      const refreshToken = jwtService.generateRefreshToken(mockUserDetails);

      expect(refreshToken).toBeDefined();
      expect(typeof refreshToken).toBe('string');
    });

    it('should generate different refresh token than access token', () => {
      const accessToken = jwtService.generateToken(mockUserDetails);
      const refreshToken = jwtService.generateRefreshToken(mockUserDetails);

      expect(accessToken).not.toBe(refreshToken);
    });

    it('should contain same user details', () => {
      const refreshToken = jwtService.generateRefreshToken(mockUserDetails);
      const decoded = jwtService.decodeToken(refreshToken);

      expect(decoded?.userId).toBe(mockUserDetails.userId);
      expect(decoded?.email).toBe(mockUserDetails.email);
      expect(decoded?.roles).toEqual(mockUserDetails.roles);
    });
  });

  describe('Token roles handling', () => {
    it('should handle ADMIN role', () => {
      const adminUser: CustomUserDetails = {
        id: 2,
        userId: 2,
        email: 'admin@example.com',
        roles: [Role.ADMIN],
      };

      const token = jwtService.generateToken(adminUser);
      const decoded = jwtService.verifyToken(token);

      expect(decoded.roles).toContain(Role.ADMIN);
    });

    it('should handle multiple roles', () => {
      const multiRoleUser: CustomUserDetails = {
        id: 3,
        userId: 3,
        email: 'multirole@example.com',
        roles: [Role.USER, Role.ADMIN],
      };

      const token = jwtService.generateToken(multiRoleUser);
      const decoded = jwtService.verifyToken(token);

      expect(decoded.roles).toHaveLength(2);
      expect(decoded.roles).toContain(Role.USER);
      expect(decoded.roles).toContain(Role.ADMIN);
    });
  });
});

