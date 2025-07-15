import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  message?: string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

interface RateLimitStore {
  [key: string]: {
    requests: number;
    windowStart: number;
    resetTime: number;
  };
}

class RateLimiter {
  private store: RateLimitStore = {};
  private config: RateLimitConfig;

  constructor(config: RateLimitConfig) {
    this.config = {
      message: 'Too many requests, please try again later.',
      skipSuccessfulRequests: false,
      skipFailedRequests: false,
      ...config,
    };
  }

  private cleanup(): void {
    const now = Date.now();
    Object.keys(this.store).forEach(key => {
      if (this.store[key].resetTime < now) {
        delete this.store[key];
      }
    });
  }

  private getKey(req: Request): string {
    // Use IP address as the key, but could be extended to use user ID or API key
    return req.ip || req.connection.remoteAddress || 'unknown';
  }

  middleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      const key = this.getKey(req);
      const now = Date.now();

      // Clean up old entries periodically
      if (Math.random() < 0.1) {
        this.cleanup();
      }

      // Get or create rate limit entry
      let entry = this.store[key];
      if (!entry || entry.resetTime < now) {
        entry = {
          requests: 0,
          windowStart: now,
          resetTime: now + this.config.windowMs,
        };
        this.store[key] = entry;
      }

      // Check if limit exceeded
      if (entry.requests >= this.config.maxRequests) {
        logger.warn('Rate limit exceeded', {
          ip: key,
          requests: entry.requests,
          maxRequests: this.config.maxRequests,
          resetTime: entry.resetTime,
        });

        return res.status(429).json({
          success: false,
          message: this.config.message,
          code: 'RATE_LIMIT_EXCEEDED',
          resetTime: entry.resetTime,
          retryAfter: Math.ceil((entry.resetTime - now) / 1000),
        });
      }

      // Increment request count
      entry.requests++;

      // Add headers
      res.set({
        'X-RateLimit-Limit': this.config.maxRequests.toString(),
        'X-RateLimit-Remaining': (this.config.maxRequests - entry.requests).toString(),
        'X-RateLimit-Reset': new Date(entry.resetTime).toISOString(),
      });

      next();
    };
  }
}

// Pre-configured rate limiters
export const generalRateLimit = new RateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 1000, // Increased limit for development
  message: 'Too many requests from this IP, please try again later.',
});

export const apiRateLimit = new RateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 60,
  message: 'API rate limit exceeded, please try again later.',
});

export const loginRateLimit = new RateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5,
  message: 'Too many login attempts, please try again later.',
});

export const uploadRateLimit = new RateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 10,
  message: 'Too many file uploads, please try again later.',
});

export const createRateLimit = (config: RateLimitConfig) => new RateLimiter(config);