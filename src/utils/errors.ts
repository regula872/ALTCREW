/**
 * Production-Grade Typed Error Hierarchy
 * Distinguishes operational (expected runtime) errors from programmer errors.
 */

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;
  public readonly details?: any;

  constructor(
    message: string,
    statusCode: number = 500,
    code: string = 'INTERNAL_SERVER_ERROR',
    details?: any,
    isOperational: boolean = true
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  constructor(message: string = 'Bad request payload or invalid parameters.', code: string = 'BAD_REQUEST', details?: any) {
    super(message, 400, code, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Authentication required to access this resource.', code: string = 'UNAUTHORIZED', details?: any) {
    super(message, 401, code, details);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'You do not have permission to perform this action.', code: string = 'FORBIDDEN', details?: any) {
    super(message, 403, code, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'The requested resource was not found.', code: string = 'RESOURCE_NOT_FOUND', details?: any) {
    super(message, 404, code, details);
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'Resource conflict or duplicate record detected.', code: string = 'CONFLICT', details?: any) {
    super(message, 409, code, details);
  }
}

export class ValidationError extends AppError {
  constructor(message: string = 'Validation failed for one or more fields.', details?: any) {
    super(message, 422, 'VALIDATION_ERROR', details);
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests. Please slow down and try again later.') {
    super(message, 429, 'RATE_LIMIT_EXCEEDED');
  }
}

export class InternalServerError extends AppError {
  constructor(message: string = 'An unexpected internal error occurred on the server.', code: string = 'INTERNAL_SERVER_ERROR') {
    super(message, 500, code, undefined, false);
  }
}
