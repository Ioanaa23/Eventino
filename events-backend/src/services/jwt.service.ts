import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { CustomUserDetails, JwtPayload } from '../types';
import logger from '../config/logger';

/**
 * JwtService - Handles JWT token generation and verification
 */
export class JwtService {
  private secret: string;
  private expiresIn: string;

  constructor() {
    this.secret = config.jwt.secret;
    this.expiresIn = config.jwt.expiresIn;
  }

  /**
   * Generate a JWT token
   * @param userDetails - User details to encode in the token
   * @returns JWT token string
   */
  generateToken(userDetails: CustomUserDetails): string {
    try {
      const payload: JwtPayload = {
        id: userDetails.userId,
        userId: userDetails.userId,
        email: userDetails.email,
        roles: userDetails.roles,
      };

      const token = jwt.sign(payload, this.secret, {
        expiresIn: this.expiresIn,
      } as jwt.SignOptions);

      logger.info(`JWT token generated for user: ${userDetails.userId}`);
      return token;
    } catch (error) {
      logger.error('Error generating JWT token:', error);
      throw new Error('Failed to generate token');
    }
  }

  /**
   * Verify and decode a JWT token
   * @param token - JWT token string
   * @returns Decoded JWT payload
   * @throws Error if token is invalid or expired
   */
  verifyToken(token: string): JwtPayload {
    try {
      const decoded = jwt.verify(token, this.secret) as JwtPayload;
      logger.info(`JWT token verified for user: ${decoded.userId}`);
      return decoded;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        logger.warn('JWT token expired');
        throw new Error('Token expired');
      } else if (error instanceof jwt.JsonWebTokenError) {
        logger.warn('Invalid JWT token');
        throw new Error('Invalid token');
      } else {
        logger.error('Error verifying JWT token:', error);
        throw new Error('Token verification failed');
      }
    }
  }

  /**
   * Decode a JWT token without verifying (useful for debugging)
   * @param token - JWT token string
   * @returns Decoded payload or null if invalid
   */
  decodeToken(token: string): JwtPayload | null {
    try {
      const decoded = jwt.decode(token) as JwtPayload;
      return decoded;
    } catch (error) {
      logger.error('Error decoding JWT token:', error);
      return null;
    }
  }

  /**
   * Check if a token is expired
   * @param token - JWT token string
   * @returns True if token is expired
   */
  isTokenExpired(token: string): boolean {
    try {
      const decoded = this.decodeToken(token);
      if (!decoded || !decoded.exp) {
        return true;
      }

      const currentTime = Math.floor(Date.now() / 1000);
      return decoded.exp < currentTime;
    } catch (error) {
      logger.error('Error checking token expiration:', error);
      return true;
    }
  }

  /**
   * Extract token from Authorization header
   * @param authHeader - Authorization header value (e.g., "Bearer token123")
   * @returns Extracted token or null
   */
  extractTokenFromHeader(authHeader: string | undefined): string | null {
    if (!authHeader) {
      return null;
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      logger.warn('Invalid authorization header format');
      return null;
    }

    return parts[1];
  }

  /**
   * Generate a refresh token (longer expiration)
   * @param userDetails - User details to encode
   * @returns Refresh token string
   */
  generateRefreshToken(userDetails: CustomUserDetails): string {
    try {
      const payload: JwtPayload = {
        id: userDetails.userId,
        userId: userDetails.userId,
        email: userDetails.email,
        roles: userDetails.roles,
      };

      const token = jwt.sign(payload, this.secret, {
        expiresIn: '7d', // Refresh token valid for 7 days
      });

      logger.info(`Refresh token generated for user: ${userDetails.userId}`);
      return token;
    } catch (error) {
      logger.error('Error generating refresh token:', error);
      throw new Error('Failed to generate refresh token');
    }
  }

  /**
   * Get token expiration time
   * @param token - JWT token string
   * @returns Expiration date or null
   */
  getTokenExpiration(token: string): Date | null {
    try {
      const decoded = this.decodeToken(token);
      if (!decoded || !decoded.exp) {
        return null;
      }

      return new Date(decoded.exp * 1000);
    } catch (error) {
      logger.error('Error getting token expiration:', error);
      return null;
    }
  }

  /**
   * Get time until token expires (in seconds)
   * @param token - JWT token string
   * @returns Seconds until expiration, or 0 if expired/invalid
   */
  getTimeUntilExpiration(token: string): number {
    try {
      const decoded = this.decodeToken(token);
      if (!decoded || !decoded.exp) {
        return 0;
      }

      const currentTime = Math.floor(Date.now() / 1000);
      const timeLeft = decoded.exp - currentTime;
      return Math.max(0, timeLeft);
    } catch (error) {
      logger.error('Error calculating time until expiration:', error);
      return 0;
    }
  }
}

// Export singleton instance
export const jwtService = new JwtService();

