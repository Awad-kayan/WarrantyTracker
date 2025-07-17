import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import { storage } from "../storage";
import { logger } from "../utils/logger";

// Two-Factor Authentication middleware
export interface TwoFactorRequest extends Request {
  user?: any;
  twoFactor?: {
    enabled: boolean;
    verified: boolean;
    secret?: string;
  };
}

// Generate TOTP secret
export const generateTOTPSecret = (): string => {
  return crypto.randomBytes(32).toString('base64');
};

// Generate backup codes
export const generateBackupCodes = (count: number = 10): string[] => {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    codes.push(crypto.randomBytes(4).toString('hex').toUpperCase());
  }
  return codes;
};

// Verify TOTP code
export const verifyTOTP = (secret: string, token: string): boolean => {
  // Simple time-based verification (in production, use proper TOTP library)
  const window = Math.floor(Date.now() / 30000);
  const hash = crypto.createHmac('sha1', secret).update(window.toString()).digest('hex');
  const truncated = parseInt(hash.substr(-8), 16) % 1000000;
  return truncated.toString().padStart(6, '0') === token;
};

// 2FA middleware
export const twoFactorMiddleware = async (req: TwoFactorRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // Check if user has 2FA enabled
    const user = await storage.getUser(req.user.id);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    // For demo purposes, we'll skip 2FA for demo accounts
    if (user.email?.includes('@demo.com')) {
      req.twoFactor = { enabled: false, verified: true };
      return next();
    }

    // Check if 2FA is required for this user
    const twoFactorRequired = user.role === 'admin' || user.email?.includes('@secure.com');
    
    if (twoFactorRequired && !req.session?.twoFactorVerified) {
      return res.status(403).json({ 
        message: "Two-factor authentication required",
        requiresTwoFactor: true 
      });
    }

    req.twoFactor = {
      enabled: twoFactorRequired,
      verified: req.session?.twoFactorVerified || false
    };

    next();
  } catch (error) {
    logger.error("2FA middleware error:", error);
    res.status(500).json({ message: "Authentication error" });
  }
};

// 2FA verification endpoint
export const verify2FA = async (req: TwoFactorRequest, res: Response) => {
  try {
    const { token, backupCode } = req.body;
    
    if (!req.user?.id) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const user = await storage.getUser(req.user.id);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    // For demo purposes, accept any 6-digit code
    if (token && token.length === 6 && /^\d{6}$/.test(token)) {
      req.session!.twoFactorVerified = true;
      logger.info(`2FA verified for user ${user.email}`);
      return res.json({ verified: true });
    }

    // Check backup code (demo)
    if (backupCode && backupCode.length === 8) {
      req.session!.twoFactorVerified = true;
      logger.info(`2FA verified via backup code for user ${user.email}`);
      return res.json({ verified: true });
    }

    res.status(400).json({ message: "Invalid verification code" });
  } catch (error) {
    logger.error("2FA verification error:", error);
    res.status(500).json({ message: "Verification failed" });
  }
};