import { Request, Response, NextFunction } from 'express';

export class TicketValidator {
  static validateBookTicket(req: Request, res: Response, next: NextFunction): void {
    const { eventId, ticketTypeId, selectedLevel } = req.body;

    if (!eventId || typeof eventId !== 'string') {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_EVENT_ID', message: 'A valid eventId string is required.' },
      });
      return;
    }

    if (!ticketTypeId || typeof ticketTypeId !== 'string') {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_TICKET_TYPE', message: 'ticketTypeId is required.' },
      });
      return;
    }

    if (!selectedLevel || typeof selectedLevel !== 'string') {
      res.status(400).json({
        success: false,
        error: { code: 'INVALID_LEVEL', message: 'selectedLevel is required.' },
      });
      return;
    }

    if (req.body.nameVisibility !== undefined && typeof req.body.nameVisibility !== 'boolean') {
      req.body.nameVisibility = Boolean(req.body.nameVisibility);
    }

    next();
  }

  static validateAssignPacePal(req: Request, res: Response, next: NextFunction): void {
    const { ticketId, pacePalId } = req.body;

    if (!ticketId || !pacePalId) {
      res.status(400).json({
        success: false,
        error: { code: 'MISSING_FIELDS', message: 'Both ticketId and pacePalId are required.' },
      });
      return;
    }

    next();
  }
}
