import { Request, Response, NextFunction } from 'express';

export interface ApiError extends Error {
  status?: number;
  details?: string;
}

// Standardized error response
export const errorHandler = (err: ApiError, req: Request, res: Response, next: NextFunction) => {
  const status = err.status || 500;
  const message = err.message || 'Internal server error';
  const details = err.details || (err instanceof Error ? err.message : 'Unknown error');

  console.error(`[${status}] ${message}:`, details);

  res.status(status).json({
    error: message,
    details: process.env.NODE_ENV === 'development' ? details : undefined,
    timestamp: new Date().toISOString(),
  });
};

// Async error wrapper
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Custom error class
export class AppError extends Error implements ApiError {
  status: number;
  details?: string;

  constructor(message: string, status: number = 500, details?: string) {
    super(message);
    this.status = status;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}
