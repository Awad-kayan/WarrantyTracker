import compression from "compression";
import { Request, Response } from "express";

// Advanced compression middleware with performance optimizations
export const compressionMiddleware = compression({
  level: 6, // Balanced compression level
  threshold: 1024, // Only compress files larger than 1KB
  filter: (req: Request, res: Response) => {
    // Don't compress responses with the no-transform directive
    if (req.headers['cache-control'] && req.headers['cache-control'].includes('no-transform')) {
      return false;
    }
    
    // Compress all other responses
    return compression.filter(req, res);
  }
});