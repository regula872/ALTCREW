import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { ENV } from '../config/env.config';
import { AppError } from '../utils/errors';

export interface StandardErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    statusCode: number;
    requestId: string;
    timestamp: string;
    details?: any;
    stack?: string;
  };
}

/**
 * Production-Grade Global Express Error Middleware
 * Safely traps all errors, normalizes thrown payloads, prevents process crashes,
 * and maintains strict security boundaries (hides internal stack traces in production).
 */
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void => {
  // 1. Correlation Request ID
  const requestId =
    (req.headers['x-request-id'] as string) ||
    `req_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  // 2. Normalize Status Code and Error Code
  let statusCode = 500;
  let errorCode = 'INTERNAL_SERVER_ERROR';
  let message = 'An unexpected internal error occurred on the server.';
  let details: any = undefined;

  // Handle AppError and customized error objects
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    errorCode = err.code;
    message = err.message;
    details = err.details;
  } else if (err && typeof err === 'object') {
    if (typeof err.statusCode === 'number') {
      statusCode = err.statusCode;
    } else if (typeof err.status === 'number') {
      statusCode = err.status;
    }

    if (typeof err.code === 'string') {
      errorCode = err.code;
    }

    if (typeof err.message === 'string' && err.message.length > 0) {
      message = err.message;
    }

    if (err.details) {
      details = err.details;
    }
  }

  // Handle Express Body Parser JSON Syntax Errors
  if (err instanceof SyntaxError && 'body' in err && statusCode === 400) {
    errorCode = 'INVALID_JSON_PAYLOAD';
    message = 'Malformed JSON syntax in request body.';
  }

  // Handle JWT Verification Errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    errorCode = 'INVALID_AUTH_TOKEN';
    message = 'Authentication token signature is invalid.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    errorCode = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired. Please refresh your session.';
  }

  // 3. Structured Logging
  const isOperational = statusCode < 500;
  const logPrefix = isOperational ? '[WARN]' : '[ERROR]';
  const timestamp = new Date().toISOString();

  if (isOperational) {
    console.warn(
      `${logPrefix} [${timestamp}] [${requestId}] [${req.method} ${req.originalUrl || req.url}] HTTP ${statusCode} (${errorCode}): ${message}`
    );
  } else {
    console.error(
      `${logPrefix} [${timestamp}] [${requestId}] [${req.method} ${req.originalUrl || req.url}] HTTP ${statusCode} (${errorCode}): ${message}`,
      err.stack || err
    );
  }

  // 4. Construct Secure Client Response
  const responsePayload: StandardErrorResponse = {
    success: false,
    error: {
      code: errorCode,
      message,
      statusCode,
      requestId,
      timestamp,
      ...(details ? { details } : {}),
      // In development mode, provide error stack trace for debugging
      ...(ENV.NODE_ENV === 'development' && err.stack ? { stack: err.stack } : {}),
    },
  };

  // Attach correlation ID header to response
  res.setHeader('X-Request-Id', requestId);
  res.status(statusCode).json(responsePayload);
};
