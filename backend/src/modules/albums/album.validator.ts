import { Request, Response, NextFunction } from 'express';

export class AlbumValidator {
  static validateUploadBatch(req: Request, res: Response, next: NextFunction): void {
    const { uris } = req.body;

    if (!Array.isArray(uris) || uris.length === 0) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_URIS', message: 'An array of photo URIs is required.' },
      });
      return;
    }

    if (uris.length > 25) {
      res.status(400).json({
        success: false,
        error: { code: 'QUOTA_EXCEEDED', message: 'Maximum 25 photos allowed per upload batch.' },
      });
      return;
    }

    // Sanitize and validate each URI
    const sanitizedUris = uris
      .filter(u => typeof u === 'string' && u.trim().length > 0)
      .map(u => u.trim());

    if (sanitizedUris.length === 0) {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_IMAGE_URLS', message: 'All URIs in the batch must be non-empty strings.' },
      });
      return;
    }

    req.body.uris = sanitizedUris;
    next();
  }
}
