import { Request, Response, NextFunction } from 'express';
import { ValidationError as ExpressValidationError } from 'express-validator';

/**
 * Custom error classes for different types of errors
 */
export class AuthenticationError extends Error {
  constructor(message: string = 'Authentication required') {
    super(message);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends Error {
  constructor(message: string = 'Insufficient permissions') {
    super(message);
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string = 'Resource not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class CustomValidationError extends Error {
  public details: any[];
  
  constructor(message: string = 'Validation failed', details: any[] = []) {
    super(message);
    this.name = 'CustomValidationError';
    this.details = details;
  }
}

/**
 * Global error handler middleware
 * Handles different types of errors and returns appropriate HTTP responses
 */
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error('Error occurred:', {
    name: err.name,
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  // Handle validation errors (400)
  if (err instanceof CustomValidationError || err.name === 'CustomValidationError' || err.name === 'ValidationError') {
    res.status(400).json({
      error: 'Validation failed',
      message: err.message,
      details: (err as any).details || [],
    });
    return;
  }

  // Handle authentication errors (401)
  if (err instanceof AuthenticationError || err.name === 'AuthenticationError') {
    res.status(401).json({
      error: 'Authentication required',
      message: 'Please log in to access this resource',
    });
    return;
  }

  // Handle authorization errors (403)
  if (err instanceof AuthorizationError || err.name === 'AuthorizationError') {
    res.status(403).json({
      error: 'Insufficient permissions',
      message: 'You do not have permission to perform this action',
    });
    return;
  }

  // Handle not found errors (404)
  if (err instanceof NotFoundError || err.name === 'NotFoundError') {
    res.status(404).json({
      error: 'Resource not found',
      message: err.message,
    });
    return;
  }

  // Handle database constraint violations
  if (err.name === 'QueryFailedError' || (err as any).code) {
    const dbError = err as any;
    
    // Handle unique constraint violations
    if (dbError.code === '23505') {
      res.status(400).json({
        error: 'Duplicate entry',
        message: 'A record with this information already exists',
      });
      return;
    }
    
    // Handle foreign key constraint violations
    if (dbError.code === '23503') {
      res.status(400).json({
        error: 'Invalid reference',
        message: 'Referenced resource does not exist',
      });
      return;
    }
    
    // Handle not null constraint violations
    if (dbError.code === '23502') {
      res.status(400).json({
        error: 'Missing required field',
        message: 'Required information is missing',
      });
      return;
    }
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    res.status(401).json({
      error: 'Invalid token',
      message: 'The provided authentication token is invalid',
    });
    return;
  }

  if (err.name === 'TokenExpiredError') {
    res.status(401).json({
      error: 'Token expired',
      message: 'Your session has expired. Please log in again',
    });
    return;
  }

  // Handle syntax errors in JSON
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      error: 'Invalid JSON',
      message: 'Request body contains invalid JSON',
    });
    return;
  }

  // Default to 500 for unexpected errors
  res.status(500).json({
    error: 'Internal server error',
    message: 'An unexpected error occurred. Please try again later',
    ...(process.env.NODE_ENV === 'development' && {
      details: {
        name: err.name,
        message: err.message,
        stack: err.stack,
      },
    }),
  });
};

/**
 * 404 handler for unmatched routes
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    error: 'Route not found',
    message: `The requested endpoint ${req.method} ${req.path} does not exist`,
  });
};