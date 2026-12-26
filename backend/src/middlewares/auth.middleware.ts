import fs from 'fs';
import path from 'path';
import { Request, Response, NextFunction } from 'express';
import { JwtUtil, DecodedToken } from '../utils/jwt.util';
import { ENV } from '../config/env.config';

export interface AuthenticatedRequest extends Request {
  user?: DecodedToken;
  rawToken?: string;
}

// In-memory token revocation registry (rehydrated from PostgreSQL or local data/revoked_tokens.json)
export const revokedTokens = new Set<string>();

export const isTokenRevoked = (token: string): boolean => {
  if (revokedTokens.has(token)) {
    return true;
  }
  try {
    const filePath = path.join(ENV.STORAGE.DATA_DIR, 'revoked_tokens.json');
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          const val = typeof item === 'string' ? item : item?.token || item?.id;
          if (typeof val === 'string' && val) {
            revokedTokens.add(val);
          }
        }
      }
      return revokedTokens.has(token);
    }
  } catch {
    // Ignore file read errors and trust active registry
  }
  return false;
};

const extractBearerToken = (authHeader?: string): string | null => {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = authHeader.trim().match(/^bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  return token || null;
};

export const requireAuth = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  try {
    const token = extractBearerToken(req.headers.authorization);

    if (!token) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Missing or malformed Authorization header. Expected Bearer token.',
        },
      });
      return;
    }

    if (isTokenRevoked(token)) {
      res.status(401).json({
        success: false,
        error: {
          code: 'TOKEN_REVOKED',
          message: 'The session has been revoked. Please sign in again.',
        },
      });
      return;
    }

    const decoded = JwtUtil.verifyAccessToken(token);
    req.user = decoded;
    req.rawToken = token;
    next();
  } catch (error: any) {
    const isExpired = error.name === 'TokenExpiredError';
    res.status(401).json({
      success: false,
      error: {
        code: isExpired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
        message: isExpired
          ? 'Access token has expired. Please refresh your session.'
          : 'Failed to authenticate token.',
      },
    });
  }
};

export const optionalAuth = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void => {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (token && !isTokenRevoked(token)) {
      const decoded = JwtUtil.verifyAccessToken(token);
      req.user = decoded;
      req.rawToken = token;
    }
  } catch {
    // Ignore invalid/expired tokens in optionalAuth
  }
  next();
};
