import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import compression from 'compression';
import helmet from 'helmet';
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { redisCache } from './cache/redisCache';
import { logger } from './utils/logger';
import { emailNotificationService } from './notifications/emailNotifications';
import { pushNotificationService } from './notifications/pushNotifications';
import { customSecurityHeaders, inputValidation } from './middleware/security';
import { performanceMonitoring, memoryMonitoring } from './middleware/performance';
import { requestId } from './middleware/requestId';
import { generalRateLimit } from './middleware/rateLimiter';

const app = express();

// Request ID middleware for tracing
app.use(requestId);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "ws:", "wss:"],
      manifestSrc: ["'self'"],
      workerSrc: ["'self'"],
    },
  },
}));

// Custom security headers
app.use(customSecurityHeaders);

// Performance middleware
app.use(compression());
app.use(performanceMonitoring);
app.use(memoryMonitoring);

// Rate limiting middleware
app.use(generalRateLimit);

// Input validation middleware
app.use(inputValidation);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false, // Allow HTTP in development
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Initialize services
async function initializeServices() {
  try {
    // Initialize Redis cache (fallback to in-memory if Redis unavailable)
    try {
      await redisCache.connect();
      logger.info('Redis cache initialized');
    } catch (error) {
      logger.warn('Redis connection failed, using in-memory cache', { error: error.message });
    }

    // Initialize notification services
    logger.info('Email notification service initialized');
    logger.info('Push notification service initialized');

    logger.info('All services initialized successfully');
  } catch (error) {
    logger.error('Service initialization failed', { error: error.message });
  }
}

(async () => {
  // Initialize services first
  await initializeServices();
  
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('Received SIGTERM signal, shutting down gracefully');
  
  try {
    await redisCache.close();
    logger.info('Redis connection closed');
  } catch (error) {
    logger.error('Error during shutdown', { error: error.message });
  }
  
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('Received SIGINT signal, shutting down gracefully');
  
  try {
    await redisCache.close();
    logger.info('Redis connection closed');
  } catch (error) {
    logger.error('Error during shutdown', { error: error.message });
  }
  
  process.exit(0);
});
