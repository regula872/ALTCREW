import { Request, Response, NextFunction } from 'express';

export class EventValidator {
  /**
   * Sanitizes input string to prevent stored or reflected XSS attacks.
   */
  static sanitizeString(input: string): string {
    return input
      .trim()
      .replace(/[<>]/g, '') // Strip angle brackets
      .slice(0, 1000); // Prevent buffer exploits
  }

  /**
   * Validates query parameters for event discovery and search filters.
   */
  static validateFilterQuery(req: Request, res: Response, next: NextFunction): void {
    const { search, maxDistanceKm, userLat, userLng } = req.query;

    if (search && typeof search === 'string') {
      req.query.search = EventValidator.sanitizeString(search);
    }

    if (maxDistanceKm) {
      const parsedDist = parseFloat(maxDistanceKm as string);
      if (isNaN(parsedDist) || parsedDist <= 0 || parsedDist > 200) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_DISTANCE', message: 'maxDistanceKm must be between 1 and 200.' },
        });
        return;
      }
    }

    if (userLat !== undefined || userLng !== undefined) {
      const lat = parseFloat(userLat as string);
      const lng = parseFloat(userLng as string);
      if (isNaN(lat) || lat < -90 || lat > 90 || isNaN(lng) || lng < -180 || lng > 180) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_COORDINATES', message: 'Latitude must be -90..90 and Longitude -180..180.' },
        });
        return;
      }
    }

    next();
  }

  /**
   * Validates event chat message creation.
   */
  static validateChatMessage(req: Request, res: Response, next: NextFunction): void {
    const { text } = req.body;

    if (!text || typeof text !== 'string') {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_MESSAGE', message: 'Message text is required.' },
      });
      return;
    }

    const clean = EventValidator.sanitizeString(text);
    if (clean.length < 1 || clean.length > 500) {
      res.status(400).json({
        success: false,
        error: { code: 'MESSAGE_LENGTH_VIOLATION', message: 'Chat message must be between 1 and 500 characters.' },
      });
      return;
    }

    req.body.text = clean;
    next();
  }

  /**
   * Validates event creation by organisers.
   */
  static validateCreateEvent(req: Request, res: Response, next: NextFunction): void {
    const { title, activity, date, meetingPoint, locationCity, coordinates } = req.body;

    if (!title || !String(title).trim()) {
      res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_REQUIRED_FIELDS',
          message: 'Event title is required.',
        },
      });
      return;
    }

    if (!activity) {
      req.body.activity = 'Running';
    }

    if (!date) {
      req.body.date = new Date().toISOString().split('T')[0];
    }

    if (!meetingPoint || !String(meetingPoint).trim()) {
      req.body.meetingPoint = '';
    }

    if (!locationCity || !String(locationCity).trim()) {
      req.body.locationCity = '';
    }

    let lat = coordinates && typeof coordinates.latitude === 'number'
      ? coordinates.latitude
      : parseFloat(coordinates?.latitude);
    let lng = coordinates && typeof coordinates.longitude === 'number'
      ? coordinates.longitude
      : parseFloat(coordinates?.longitude);

    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      lat = 0;
      lng = 0;
    }

    req.body.coordinates = { latitude: lat, longitude: lng };
    req.body.title = EventValidator.sanitizeString(req.body.title);
    req.body.meetingPoint = EventValidator.sanitizeString(req.body.meetingPoint);
    req.body.locationCity = EventValidator.sanitizeString(req.body.locationCity);

    next();
  }
}
