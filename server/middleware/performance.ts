import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";

// Performance monitoring middleware
export const performanceMonitoring = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    // Log slow requests
    if (duration > 5000) { // 5 seconds threshold
      logger.warn(`Slow request detected: ${req.method} ${req.path} - ${duration}ms`);
    }
    
    // Log request metrics
    logger.info(`${req.method} ${req.path} ${res.statusCode} - ${duration}ms`);
  });
  
  next();
};

// Memory usage monitoring
export const memoryMonitoring = (req: Request, res: Response, next: NextFunction) => {
  const memUsage = process.memoryUsage();
  
  // Log memory warnings
  if (memUsage.heapUsed > 500 * 1024 * 1024) { // 500MB threshold
    logger.warn(`High memory usage detected: ${Math.round(memUsage.heapUsed / 1024 / 1024)}MB`);
  }
  
  next();
};

// Response caching middleware
export const responseCache = (duration: number = 300) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }
    
    // Set cache headers
    res.setHeader('Cache-Control', `public, max-age=${duration}`);
    res.setHeader('ETag', `"${Date.now()}"`);
    
    next();
  };
};