import { Request, Response, NextFunction } from 'express';
import { CheckInWaiverService } from './checkin-waivers.service';
import { AuthenticatedRequest } from '../../middlewares/auth.middleware';
import { AuthService } from '../auth/auth.service';
import { EventService } from '../events/event.service';
import { WaiverCertificateService } from './waiver-certificate.service';

export class CheckInWaiverController {
  /**
   * POST /api/v1/waivers/pre-booking-sign
   * Pre-booking mandatory electronic signature sealing with SHA-256 wording fingerprint
   */
  static async signPreBookingWaiver(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const record = await CheckInWaiverService.signPreBookingWaiver(req.body, user);
      res.status(201).json({
        success: true,
        data: { waiverRecord: record },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/waivers/sign
   * Sealing digital signature with SHA-256 digest (Page 09b & 13)
   */
  static async signWaiver(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const record = await CheckInWaiverService.signWaiver(req.body, user);
      res.status(201).json({
        success: true,
        data: { waiverRecord: record },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/waivers/records/:ticketId
   * Retrieve immutable signed waiver audit trail (Page 13)
   */
  static async getWaiverRecord(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { ticketId } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const record = await CheckInWaiverService.getWaiverRecord(ticketId);
      if (record.userId !== user.id) {
        const event = await EventService.getEventById(record.eventId);
        await EventService.assertEventAuthorized(event, user);
      }
      res.status(200).json({
        success: true,
        data: { waiverRecord: record },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/waivers/records/:ticketId/certificate
   * Generates a tamper-proof printable legal waiver certificate
   */
  static async getWaiverCertificate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { ticketId } = req.params;
      const record = await CheckInWaiverService.getWaiverRecord(ticketId);
      if (!record) {
        res.status(404).send('<h2>Smart Waiver Record Not Found</h2><p>No valid electronic signature found for this pass ID.</p>');
        return;
      }
      const html = WaiverCertificateService.generateCertificateHtml(record);
      res.setHeader('Content-Type', 'text/html');
      res.status(200).send(html);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/waivers/events/:eventId/stats
   * Organiser view of event safety compliance (Page 24)
   */
  static async getEventWaiverStats(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eventId } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const event = await EventService.getEventById(eventId);
      await EventService.assertEventAuthorized(event, user);
      const stats = await CheckInWaiverService.getEventWaiverStats(eventId);
      res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/checkin/verify
   * Live gate scan check-in (Page 12 & 23)
   */
  static async performGateCheckIn(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const scannerUser = await AuthService.getUserProfile(req.user!.sub, req.user);
      const result = await CheckInWaiverService.performGateCheckIn(req.body, scannerUser);
      res.status(result.status === 'unauthorized' ? 403 : 200).json({
        success: result.success,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/checkin/sync-queue
   * Idempotent batch offline sync (Page 12)
   */
  static async syncOfflineQueue(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const scannerUser = await AuthService.getUserProfile(req.user!.sub, req.user);
      const result = await CheckInWaiverService.syncOfflineQueue(req.body.queue, scannerUser);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}
