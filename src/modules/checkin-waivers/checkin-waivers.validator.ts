import { Request, Response, NextFunction } from 'express';

export class CheckInWaiverValidator {
  static validatePreBookingSignWaiver(req: Request, res: Response, next: NextFunction): void {
    const { eventId, version, signatureSvg, exactWording } = req.body;

    if (!eventId || !version) {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_WAIVER_FIELDS', message: 'eventId and version are mandatory for pre-booking waiver signing.' },
      });
      return;
    }

    if (!signatureSvg || typeof signatureSvg !== 'string' || signatureSvg.trim().length < 5) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_SIGNATURE', message: 'A valid electronic signature is required before payment.' },
      });
      return;
    }

    if (!exactWording || typeof exactWording !== 'string' || exactWording.trim().length === 0) {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_EXACT_WORDING', message: 'The exact wording agreed to must be provided for cryptographic fingerprinting.' },
      });
      return;
    }

    next();
  }

  static validateSignWaiver(req: Request, res: Response, next: NextFunction): void {
    const { waiverId, eventId, ticketId, version, signatureSvg } = req.body;

    if (!waiverId || !eventId || !ticketId || !version) {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_WAIVER_FIELDS', message: 'waiverId, eventId, ticketId, and version are required.' },
      });
      return;
    }

    if (!signatureSvg || typeof signatureSvg !== 'string' || signatureSvg.trim().length < 5) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_SIGNATURE', message: 'A valid vector signature path is required.' },
      });
      return;
    }

    next();
  }

  static validateCheckIn(req: Request, res: Response, next: NextFunction): void {
    const { ticketId, eventId } = req.body;

    if (!ticketId || !eventId) {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_CHECKIN_FIELDS', message: 'Both ticketId and eventId are required.' },
      });
      return;
    }

    next();
  }

  static validateSyncQueue(req: Request, res: Response, next: NextFunction): void {
    const { queue } = req.body;

    if (!Array.isArray(queue)) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_QUEUE', message: 'Queue must be an array of offline check-in items.' },
      });
      return;
    }

    next();
  }
}
