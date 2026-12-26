import { Request, Response, NextFunction } from 'express';

export class CommunityValidator {
  static validateCreateCommunity(req: Request, res: Response, next: NextFunction): void {
    const { name, handle, description } = req.body;

    if (!name || !String(name).trim()) {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_FIELDS', message: 'Community name is required.' },
      });
      return;
    }

    const rawName = String(name).trim();
    let cleanHandle = handle 
      ? String(handle).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '')
      : rawName.toLowerCase().replace(/[^a-z0-9_-]/g, '-');

    if (cleanHandle.length < 3) {
      cleanHandle = `${cleanHandle}_crew`.replace(/[^a-z0-9_-]/g, '').slice(0, 30);
    }
    if (cleanHandle.length > 30) {
      cleanHandle = cleanHandle.slice(0, 30);
    }

    req.body.name = rawName;
    req.body.handle = cleanHandle;
    req.body.description = description && String(description).trim() 
      ? String(description).trim() 
      : `Community athletic sessions and sports with ${rawName}. All paces welcome.`;
    next();
  }

  static validateUpdateCommunity(req: Request, res: Response, next: NextFunction): void {
    const { name, handle, description } = req.body || {};

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (!trimmed) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_NAME', message: 'Community name cannot be empty.' },
        });
        return;
      }
      req.body.name = trimmed;
    }

    if (handle !== undefined) {
      let cleanHandle = String(handle).trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
      if (cleanHandle.length < 2) {
        cleanHandle = `${cleanHandle}_crew`.replace(/[^a-z0-9_.-]/g, '').slice(0, 30);
      }
      req.body.handle = cleanHandle.slice(0, 30);
    }

    if (description !== undefined) {
      req.body.description = String(description).trim();
    }

    next();
  }

  static validateAddStaff(req: Request, res: Response, next: NextFunction): void {
    const { name, email, pinCode, role } = req.body;

    if (!name || !email || !pinCode || !role) {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_STAFF_FIELDS', message: 'Name, email, pinCode, and role are required.' },
      });
      return;
    }

    const cleanPin = String(pinCode).trim();
    if (!/^\d{4,6}$/.test(cleanPin)) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_PIN_FORMAT', message: 'Scanner PIN must be a 4 to 6 digit numeric code.' },
      });
      return;
    }

    if (!['lead', 'scanner', 'support'].includes(role)) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_ROLE', message: "Role must be 'lead', 'scanner', or 'support'." },
      });
      return;
    }

    req.body.pinCode = cleanPin;
    next();
  }

  static validateVerifyPin(req: Request, res: Response, next: NextFunction): void {
    const { pinCode } = req.body;

    if (!pinCode || !/^\d{4,6}$/.test(String(pinCode).trim())) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_PIN', message: 'Scanner PIN must be a 4 to 6 digit code.' },
      });
      return;
    }

    req.body.pinCode = String(pinCode).trim();
    next();
  }
}
