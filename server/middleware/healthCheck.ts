import { Request, Response } from 'express';
import { db } from '../db';
import { logger } from '../utils/logger';

interface HealthStatus {
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  checks: {
    database: HealthCheckResult;
    memory: HealthCheckResult;
    uptime: HealthCheckResult;
  };
  version: string;
  uptime: number;
}

interface HealthCheckResult {
  status: 'pass' | 'fail' | 'warn';
  message: string;
  duration?: number;
  details?: any;
}

class HealthChecker {
  private startTime = Date.now();

  async checkDatabase(): Promise<HealthCheckResult> {
    const start = Date.now();
    try {
      // Simple database connectivity check
      await db.execute('SELECT 1');
      const duration = Date.now() - start;
      
      return {
        status: duration < 100 ? 'pass' : 'warn',
        message: duration < 100 ? 'Database connected' : 'Database slow response',
        duration,
      };
    } catch (error) {
      return {
        status: 'fail',
        message: 'Database connection failed',
        duration: Date.now() - start,
        details: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  checkMemory(): HealthCheckResult {
    const memUsage = process.memoryUsage();
    const heapUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
    const heapTotalMB = Math.round(memUsage.heapTotal / 1024 / 1024);
    const usage = heapUsedMB / heapTotalMB;

    return {
      status: usage < 0.8 ? 'pass' : usage < 0.9 ? 'warn' : 'fail',
      message: `Memory usage: ${heapUsedMB}MB / ${heapTotalMB}MB (${Math.round(usage * 100)}%)`,
      details: {
        heapUsed: heapUsedMB,
        heapTotal: heapTotalMB,
        external: Math.round(memUsage.external / 1024 / 1024),
        rss: Math.round(memUsage.rss / 1024 / 1024),
      },
    };
  }

  checkUptime(): HealthCheckResult {
    const uptime = Date.now() - this.startTime;
    const uptimeSeconds = Math.round(uptime / 1000);
    
    return {
      status: 'pass',
      message: `Server uptime: ${uptimeSeconds}s`,
      details: {
        uptime: uptimeSeconds,
        startTime: new Date(this.startTime).toISOString(),
      },
    };
  }

  async getHealthStatus(): Promise<HealthStatus> {
    const checks = {
      database: await this.checkDatabase(),
      memory: this.checkMemory(),
      uptime: this.checkUptime(),
    };

    // Determine overall status
    let status: HealthStatus['status'] = 'healthy';
    const hasFailures = Object.values(checks).some(check => check.status === 'fail');
    const hasWarnings = Object.values(checks).some(check => check.status === 'warn');

    if (hasFailures) {
      status = 'unhealthy';
    } else if (hasWarnings) {
      status = 'degraded';
    }

    return {
      status,
      timestamp: new Date().toISOString(),
      checks,
      version: process.env.npm_package_version || '1.0.0',
      uptime: Math.round((Date.now() - this.startTime) / 1000),
    };
  }
}

const healthChecker = new HealthChecker();

export async function healthCheck(req: Request, res: Response) {
  try {
    const health = await healthChecker.getHealthStatus();
    
    const statusCode = health.status === 'healthy' ? 200 : 
                      health.status === 'degraded' ? 200 : 503;
    
    res.status(statusCode).json(health);
    
    // Log health check results
    if (health.status !== 'healthy') {
      logger.warn('Health check failed', {
        status: health.status,
        checks: health.checks,
      });
    }
  } catch (error) {
    logger.error('Health check error', { error });
    res.status(500).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Health check failed',
    });
  }
}

// Readiness check (for load balancers)
export async function readinessCheck(req: Request, res: Response) {
  try {
    const dbCheck = await healthChecker.checkDatabase();
    
    if (dbCheck.status === 'fail') {
      return res.status(503).json({
        status: 'not_ready',
        message: 'Database not available',
      });
    }
    
    res.status(200).json({
      status: 'ready',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'not_ready',
      error: 'Readiness check failed',
    });
  }
}

// Liveness check (for orchestrators)
export function livenessCheck(req: Request, res: Response) {
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
  });
}