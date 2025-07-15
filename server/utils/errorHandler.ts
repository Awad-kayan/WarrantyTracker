import { Response } from 'express';
import { z } from 'zod';
import { logger } from './logger';

export interface ErrorContext {
  userId?: string;
  action?: string;
  requestId?: string;
  ip?: string;
  userAgent?: string;
}

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public field?: string,
    public code?: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(field: string, message: string) {
    super(400, message, field, 'VALIDATION_ERROR');
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, originalError?: Error) {
    super(500, message, undefined, 'DATABASE_ERROR');
    if (originalError) {
      this.stack = originalError.stack;
    }
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(401, message, undefined, 'AUTH_ERROR');
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(403, message, undefined, 'AUTHORIZATION_ERROR');
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(404, `${resource} not found`, undefined, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message: string, field?: string) {
    super(409, message, field, 'CONFLICT');
  }
}

export function handleError(error: any, res: Response, context?: ErrorContext): void {
  const requestId = context?.requestId || `req_${Date.now()}`;
  
  // Log the error
  logger.error('Request failed', {
    error: error.message,
    stack: error.stack,
    statusCode: error.statusCode,
    field: error.field,
    code: error.code,
    ...context,
    requestId,
  });

  // Handle known error types
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      field: error.field,
      code: error.code,
      requestId,
    });
  }

  // Handle Zod validation errors
  if (error instanceof z.ZodError) {
    const errorMessages = error.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message,
    }));
    
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errorMessages,
      code: 'VALIDATION_ERROR',
      requestId,
    });
  }

  // Handle database-specific errors
  if (error instanceof Error) {
    // PostgreSQL unique constraint violations
    if (error.message.includes('duplicate key value violates unique constraint')) {
      const field = extractFieldFromError(error.message);
      return res.status(409).json({
        success: false,
        message: `A record with this ${field} already exists`,
        field,
        code: 'DUPLICATE_ENTRY',
        requestId,
      });
    }

    // PostgreSQL foreign key constraint violations
    if (error.message.includes('violates foreign key constraint')) {
      const field = extractFieldFromError(error.message);
      return res.status(400).json({
        success: false,
        message: `Invalid ${field} provided`,
        field,
        code: 'INVALID_REFERENCE',
        requestId,
      });
    }

    // PostgreSQL not null constraint violations
    if (error.message.includes('violates not-null constraint')) {
      const field = extractFieldFromError(error.message);
      return res.status(400).json({
        success: false,
        message: `${field} is required`,
        field,
        code: 'REQUIRED_FIELD',
        requestId,
      });
    }

    // Database connection errors
    if (error.message.includes('connection') || error.message.includes('ECONNREFUSED')) {
      return res.status(503).json({
        success: false,
        message: 'Database temporarily unavailable. Please try again later.',
        code: 'DATABASE_UNAVAILABLE',
        requestId,
      });
    }

    // Query timeout errors
    if (error.message.includes('timeout') || error.message.includes('cancelled')) {
      return res.status(504).json({
        success: false,
        message: 'Request timeout. Please try again.',
        code: 'TIMEOUT',
        requestId,
      });
    }
  }

  // Handle unexpected errors
  logger.error('Unexpected error', {
    error: error.message,
    stack: error.stack,
    ...context,
    requestId,
  });

  return res.status(500).json({
    success: false,
    message: 'An unexpected error occurred. Please try again or contact support.',
    code: 'INTERNAL_ERROR',
    requestId,
  });
}

function extractFieldFromError(message: string): string {
  // Try to extract field name from PostgreSQL error messages
  const patterns = [
    /column "([^"]+)"/,
    /constraint "([^"]+)"/,
    /key \(([^)]+)\)/,
  ];

  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return 'field';
}

// Async error handler wrapper
export function asyncHandler(fn: Function) {
  return (req: any, res: Response, next: Function) => {
    Promise.resolve(fn(req, res, next)).catch((error) => {
      const context: ErrorContext = {
        userId: req.user?.id,
        action: `${req.method} ${req.path}`,
        requestId: req.id,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
      };
      handleError(error, res, context);
    });
  };
}