import jwt, { SignOptions, VerifyOptions } from 'jsonwebtoken';
import { ENV } from '../config/env.config';

export interface JwtUserPayload {
  sub: string; // User ID
  role: 'attendee' | 'organiser';
  contact: string; // Normalized phone or email
  contactType: 'phone' | 'email';
}

export interface DecodedToken extends JwtUserPayload {
  iat: number;
  exp: number;
  iss: string;
  aud: string;
}

export class JwtUtil {
  private static defaultSignOptions: SignOptions = {
    issuer: ENV.JWT.ISSUER,
    audience: ENV.JWT.AUDIENCE,
  };

  private static defaultVerifyOptions: VerifyOptions = {
    issuer: ENV.JWT.ISSUER,
    audience: ENV.JWT.AUDIENCE,
    algorithms: ['HS256'],
  };

  /**
   * Signs a short-lived access token.
   */
  static signAccessToken(payload: JwtUserPayload): string {
    return jwt.sign(payload, ENV.JWT.ACCESS_SECRET, {
      ...this.defaultSignOptions,
      expiresIn: ENV.JWT.ACCESS_EXPIRES_IN as any,
    });
  }

  /**
   * Signs a long-lived refresh token.
   */
  static signRefreshToken(payload: JwtUserPayload): string {
    return jwt.sign(payload, ENV.JWT.REFRESH_SECRET, {
      ...this.defaultSignOptions,
      expiresIn: ENV.JWT.REFRESH_EXPIRES_IN as any,
    });
  }

  /**
   * Verifies and decodes an access token.
   */
  static verifyAccessToken(token: string): DecodedToken {
    return jwt.verify(token, ENV.JWT.ACCESS_SECRET, this.defaultVerifyOptions) as DecodedToken;
  }

  /**
   * Verifies and decodes a refresh token.
   */
  static verifyRefreshToken(token: string): DecodedToken {
    return jwt.verify(token, ENV.JWT.REFRESH_SECRET, this.defaultVerifyOptions) as DecodedToken;
  }
}
