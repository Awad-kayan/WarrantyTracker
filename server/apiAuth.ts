import { Request, Response, NextFunction } from 'express';
import { storage } from './storage';
import crypto from 'crypto';
import { ApiKey } from '@shared/schema';

export interface ApiAuthRequest extends Request {
  apiKey?: ApiKey;
  apiUserId?: string;
}

// Generate a new API key
export function generateApiKey(): { key: string; keyHash: string; keyPrefix: string } {
  const key = `nsea_${crypto.randomBytes(32).toString('hex')}`;
  const keyHash = crypto.createHash('sha256').update(key).digest('hex');
  const keyPrefix = key.substring(0, 12); // First 12 characters for identification
  
  return { key, keyHash, keyPrefix };
}

// Middleware to authenticate API requests
export function apiAuthentication(requiredPermission?: string) {
  return async (req: ApiAuthRequest, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ 
          error: 'Unauthorized', 
          message: 'API key required. Use Authorization: Bearer <your-api-key>' 
        });
      }

      const apiKey = authHeader.substring(7); // Remove 'Bearer ' prefix
      
      if (!apiKey.startsWith('nsea_')) {
        return res.status(401).json({ 
          error: 'Unauthorized', 
          message: 'Invalid API key format' 
        });
      }

      // Hash the provided key to compare with stored hash
      const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex');
      
      // Find the API key in the database
      const storedApiKey = await storage.getApiKeyByHash(keyHash);
      
      if (!storedApiKey) {
        return res.status(401).json({ 
          error: 'Unauthorized', 
          message: 'Invalid API key' 
        });
      }

      if (!storedApiKey.isActive) {
        return res.status(401).json({ 
          error: 'Unauthorized', 
          message: 'API key has been deactivated' 
        });
      }

      // Check expiration
      if (storedApiKey.expiresAt && new Date() > new Date(storedApiKey.expiresAt)) {
        return res.status(401).json({ 
          error: 'Unauthorized', 
          message: 'API key has expired' 
        });
      }

      // Check permissions
      if (requiredPermission) {
        const permissions = storedApiKey.permissions as string[];
        if (!permissions.includes(requiredPermission)) {
          return res.status(403).json({ 
            error: 'Forbidden', 
            message: `Insufficient permissions. Required: ${requiredPermission}` 
          });
        }
      }

      // Update last used timestamp
      await storage.updateApiKeyLastUsed(storedApiKey.id);

      // Attach API key info to request
      req.apiKey = storedApiKey;
      req.apiUserId = storedApiKey.userId;

      next();
    } catch (error) {
      console.error('API Authentication error:', error);
      res.status(500).json({ 
        error: 'Internal Server Error', 
        message: 'Authentication failed' 
      });
    }
  };
}

// Helper function to check if request has specific permission
export function hasPermission(req: ApiAuthRequest, permission: string): boolean {
  if (!req.apiKey) return false;
  const permissions = req.apiKey.permissions as string[];
  return permissions.includes(permission);
}