import crypto from 'crypto';
import { storage } from '../storage';
import { logger } from '../utils/logger';

interface TwoFactorToken {
  userId: string;
  token: string;
  expiresAt: Date;
  verified: boolean;
  method: 'email' | 'sms' | 'app';
}

class TwoFactorAuthService {
  private tokens: Map<string, TwoFactorToken> = new Map();
  private readonly TOKEN_EXPIRY = 10 * 60 * 1000; // 10 minutes
  private readonly MAX_ATTEMPTS = 3;
  private readonly LOCKOUT_DURATION = 30 * 60 * 1000; // 30 minutes

  // Generate a 6-digit verification code
  generateToken(): string {
    return crypto.randomInt(100000, 999999).toString();
  }

  // Generate a secure backup code
  generateBackupCode(): string {
    return crypto.randomBytes(8).toString('hex').toUpperCase();
  }

  // Store token for verification
  async storeToken(userId: string, method: 'email' | 'sms' | 'app' = 'email'): Promise<string> {
    const token = this.generateToken();
    const tokenId = `${userId}-${Date.now()}`;
    
    const tokenData: TwoFactorToken = {
      userId,
      token,
      expiresAt: new Date(Date.now() + this.TOKEN_EXPIRY),
      verified: false,
      method,
    };

    this.tokens.set(tokenId, tokenData);
    
    // Clean up expired tokens
    this.cleanupExpiredTokens();
    
    logger.info('2FA token generated', { userId, method, tokenId });
    return token;
  }

  // Verify token
  async verifyToken(userId: string, providedToken: string): Promise<boolean> {
    const userTokens = Array.from(this.tokens.entries())
      .filter(([_, token]) => token.userId === userId && !token.verified)
      .sort(([a], [b]) => b.localeCompare(a)); // Most recent first

    if (userTokens.length === 0) {
      logger.warn('No valid 2FA token found for user', { userId });
      return false;
    }

    const [tokenId, tokenData] = userTokens[0];

    // Check if token is expired
    if (tokenData.expiresAt < new Date()) {
      this.tokens.delete(tokenId);
      logger.warn('2FA token expired', { userId, tokenId });
      return false;
    }

    // Verify token
    if (tokenData.token === providedToken) {
      tokenData.verified = true;
      this.tokens.set(tokenId, tokenData);
      
      // Clean up all other tokens for this user
      this.cleanupUserTokens(userId);
      
      logger.info('2FA token verified successfully', { userId, tokenId });
      return true;
    }

    logger.warn('Invalid 2FA token provided', { userId, tokenId });
    return false;
  }

  // Generate backup codes for user
  async generateBackupCodes(userId: string): Promise<string[]> {
    const codes = Array.from({ length: 10 }, () => this.generateBackupCode());
    
    // Store backup codes in database (hashed)
    const hashedCodes = codes.map(code => crypto.createHash('sha256').update(code).digest('hex'));
    
    try {
      await storage.updateUser(userId, {
        backupCodes: hashedCodes,
        twoFactorEnabled: true,
      });
      
      logger.info('Backup codes generated for user', { userId, count: codes.length });
      return codes;
    } catch (error) {
      logger.error('Failed to store backup codes', { userId, error });
      throw new Error('Failed to generate backup codes');
    }
  }

  // Verify backup code
  async verifyBackupCode(userId: string, providedCode: string): Promise<boolean> {
    try {
      const user = await storage.getUser(userId);
      if (!user || !user.backupCodes || !user.twoFactorEnabled) {
        return false;
      }

      const hashedCode = crypto.createHash('sha256').update(providedCode.toUpperCase()).digest('hex');
      const codeIndex = user.backupCodes.indexOf(hashedCode);

      if (codeIndex === -1) {
        logger.warn('Invalid backup code provided', { userId });
        return false;
      }

      // Remove used backup code
      const updatedCodes = user.backupCodes.filter((_, index) => index !== codeIndex);
      await storage.updateUser(userId, { backupCodes: updatedCodes });

      logger.info('Backup code verified and consumed', { userId, remainingCodes: updatedCodes.length });
      return true;
    } catch (error) {
      logger.error('Failed to verify backup code', { userId, error });
      return false;
    }
  }

  // Enable 2FA for user
  async enableTwoFactor(userId: string): Promise<void> {
    try {
      await storage.updateUser(userId, { twoFactorEnabled: true });
      logger.info('2FA enabled for user', { userId });
    } catch (error) {
      logger.error('Failed to enable 2FA', { userId, error });
      throw new Error('Failed to enable 2FA');
    }
  }

  // Disable 2FA for user
  async disableTwoFactor(userId: string): Promise<void> {
    try {
      await storage.updateUser(userId, { 
        twoFactorEnabled: false,
        backupCodes: null,
      });
      
      // Clean up any pending tokens
      this.cleanupUserTokens(userId);
      
      logger.info('2FA disabled for user', { userId });
    } catch (error) {
      logger.error('Failed to disable 2FA', { userId, error });
      throw new Error('Failed to disable 2FA');
    }
  }

  // Check if user has 2FA enabled
  async isTwoFactorEnabled(userId: string): Promise<boolean> {
    try {
      const user = await storage.getUser(userId);
      return user?.twoFactorEnabled === true;
    } catch (error) {
      logger.error('Failed to check 2FA status', { userId, error });
      return false;
    }
  }

  // Clean up expired tokens
  private cleanupExpiredTokens(): void {
    const now = new Date();
    const expiredTokens = Array.from(this.tokens.entries())
      .filter(([_, token]) => token.expiresAt < now)
      .map(([tokenId]) => tokenId);

    expiredTokens.forEach(tokenId => this.tokens.delete(tokenId));
    
    if (expiredTokens.length > 0) {
      logger.debug('Cleaned up expired 2FA tokens', { count: expiredTokens.length });
    }
  }

  // Clean up all tokens for a specific user
  private cleanupUserTokens(userId: string): void {
    const userTokens = Array.from(this.tokens.entries())
      .filter(([_, token]) => token.userId === userId)
      .map(([tokenId]) => tokenId);

    userTokens.forEach(tokenId => this.tokens.delete(tokenId));
    
    if (userTokens.length > 0) {
      logger.debug('Cleaned up user 2FA tokens', { userId, count: userTokens.length });
    }
  }

  // Get token statistics
  getTokenStats(): { total: number; expired: number; verified: number } {
    const now = new Date();
    const allTokens = Array.from(this.tokens.values());
    
    return {
      total: allTokens.length,
      expired: allTokens.filter(token => token.expiresAt < now).length,
      verified: allTokens.filter(token => token.verified).length,
    };
  }
}

export const twoFactorAuth = new TwoFactorAuthService();