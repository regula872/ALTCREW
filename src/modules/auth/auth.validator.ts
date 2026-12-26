import { Request, Response, NextFunction } from 'express';

const BLOCKED_DUMMY_PHONES = new Set(['1234567890', '0123456789', '9876543210', '6789012345']);

export class AuthValidator {
  /**
   * Sanitizes and validates Indian (+91) 10-digit mobile numbers.
   * Returns normalized E.164 format (`+91XXXXXXXXXX`) or null if invalid.
   */
  static parseIndianPhone(raw: string): string | null {
    const digitsOnly = String(raw || '').replace(/\D/g, '');
    let local10 = digitsOnly;
    if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
      local10 = digitsOnly.slice(2);
    } else if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
      local10 = digitsOnly.slice(1);
    }

    if (
      local10.length !== 10 ||
      !/^[6-9]\d{9}$/.test(local10) ||
      /^(\d)\1{9}$/.test(local10) ||
      BLOCKED_DUMMY_PHONES.has(local10)
    ) {
      return null;
    }

    return `+91${local10}`;
  }

  /**
   * Sanitizes and normalizes phone numbers (removes spaces, dashes, parentheses).
   */
  static normalizePhone(raw: string): string {
    return raw.replace(/[^0-9+]/g, '');
  }

  /**
   * Normalizes email addresses (lowercased, trimmed).
   */
  static normalizeEmail(raw: string): string {
    return raw.trim().toLowerCase();
  }

  /**
   * Middleware to validate OTP request payload.
   */
  static validateRequestOtp(req: Request, res: Response, next: NextFunction): void {
    const { contact, type } = req.body;

    if (!contact || typeof contact !== 'string') {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_INPUT', message: 'A contact string (phone or email) is required.' },
      });
      return;
    }

    if (!type || !['phone', 'email'].includes(type)) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_INPUT', message: "Type must be either 'phone' or 'email'." },
      });
      return;
    }

    if (type === 'phone') {
      const e164Phone = AuthValidator.parseIndianPhone(contact);
      if (!e164Phone) {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_PHONE',
            message: 'Please provide a valid 10-digit Indian mobile number (+91) starting with 6, 7, 8, or 9.',
          },
        });
        return;
      }
      req.body.contact = e164Phone;
    } else {
      const cleanEmail = AuthValidator.normalizeEmail(contact);
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(cleanEmail)) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_EMAIL', message: 'Please provide a valid email address.' },
        });
        return;
      }
      req.body.contact = cleanEmail;
    }

    next();
  }

  /**
   * Middleware to validate OTP verification payload.
   */
  static validateVerifyOtp(req: Request, res: Response, next: NextFunction): void {
    const { contact, type, otp } = req.body;

    if (!contact || !type || !otp) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_INPUT', message: 'Contact, type, and otp are all required.' },
      });
      return;
    }

    const cleanOtp = String(otp).trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_OTP_FORMAT', message: 'OTP must be a 6-digit numeric code.' },
      });
      return;
    }

    if (type === 'phone') {
      const e164Phone = AuthValidator.parseIndianPhone(contact);
      if (!e164Phone) {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_PHONE',
            message: 'Please provide a valid 10-digit Indian mobile number (+91) starting with 6, 7, 8, or 9.',
          },
        });
        return;
      }
      req.body.contact = e164Phone;
    } else {
      req.body.contact = AuthValidator.normalizeEmail(contact);
    }
    req.body.otp = cleanOtp;

    next();
  }

  /**
   * Middleware to validate refresh token payload.
   */
  static validateRefreshToken(req: Request, res: Response, next: NextFunction): void {
    const { refreshToken } = req.body;
    if (!refreshToken || typeof refreshToken !== 'string') {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_INPUT', message: 'A valid refreshToken string is required.' },
      });
      return;
    }
    next();
  }
}
