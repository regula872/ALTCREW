import { Request, Response, NextFunction } from 'express';

export class ShoeValidator {
  static validateAddShoe(req: Request, res: Response, next: NextFunction): void {
    const { brand, model, nickname, wearThresholdKm } = req.body;

    if (!brand || !model) {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_SHOE_FIELDS', message: 'Brand and model are required.' },
      });
      return;
    }

    const effectiveNickname = nickname ? String(nickname).trim() : `${String(brand).trim()} ${String(model).trim()}`;
    const threshold = wearThresholdKm !== undefined ? parseFloat(wearThresholdKm) : 700;
    if (isNaN(threshold) || threshold < 50 || threshold > 2000) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_THRESHOLD', message: 'Wear threshold must be between 50km and 2000km.' },
      });
      return;
    }

    req.body.brand = String(brand).trim();
    req.body.model = String(model).trim();
    req.body.nickname = effectiveNickname;
    req.body.wearThresholdKm = threshold;

    next();
  }

  static validateLogRun(req: Request, res: Response, next: NextFunction): void {
    const { date, distance, unit } = req.body;

    if (!date || distance === undefined || !unit) {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_RUN_FIELDS', message: 'Date, distance, and unit (KM or Miles) are required.' },
      });
      return;
    }

    const dist = parseFloat(distance);
    if (isNaN(dist) || dist <= 0 || dist > 200) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_DISTANCE', message: 'Distance must be a positive number up to 200.' },
      });
      return;
    }

    if (!['KM', 'Miles'].includes(unit)) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_UNIT', message: "Unit must be either 'KM' or 'Miles'." },
      });
      return;
    }

    req.body.distance = dist;
    next();
  }
}
