import { Request, Response, NextFunction } from 'express';
import { EventService } from './event.service';
import { AuthenticatedRequest } from '../../middlewares/auth.middleware';
import { AuthService } from '../auth/auth.service';
import { getLateRegistrationStatus } from '../../utils/ticket-qr.util';

const withRegistrationMeta = <T extends Record<string, any>>(event: T) => ({
  ...event,
  ...getLateRegistrationStatus(event),
});

export class EventController {
  /**
   * GET /api/v1/events
   * Discovery feed & spatial distance filtering (Pages 04 & 05)
   */
  static async getEvents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filters = {
        activity: req.query.activity as any,
        communityId: req.query.communityId as string,
        city: req.query.city as string,
        dateFilter: req.query.dateFilter as any,
        maxDistanceKm: req.query.maxDistanceKm ? parseFloat(req.query.maxDistanceKm as string) : undefined,
        level: req.query.level as string,
        search: req.query.search as string,
        userLat: req.query.userLat ? parseFloat(req.query.userLat as string) : undefined,
        userLng: req.query.userLng ? parseFloat(req.query.userLng as string) : undefined,
      };

      const events = await EventService.getEvents(filters);
      const enriched = events.map((e: any) => withRegistrationMeta(e));
      res.status(200).json({
        success: true,
        data: { events: enriched, count: enriched.length },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/events/:id
   * Single event details & waiver rules (Page 06)
   */
  static async getEventById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const event = await EventService.getEventById(id);
      res.status(200).json({
        success: true,
        data: { event: withRegistrationMeta(event) },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/events
   * Create event (Organiser only)
   */
  static async createEvent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const hostUser = await AuthService.getUserProfile(req.user!.sub, req.user);
      const created = await EventService.createEvent(req.body, hostUser);
      res.status(201).json({
        success: true,
        data: { event: created },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/events/:id/chat
   * Event discussion messages (Page 07)
   */
  static async getEventChat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const messages = await EventService.getEventChatMessages(id);
      res.status(200).json({
        success: true,
        data: { messages },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/events/:id/chat
   * Post message in event chat (Page 07, Authenticated attendees/organisers)
   */
  static async postChatMessage(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub);
      const message = await EventService.postChatMessage(id, req.body, user);
      res.status(201).json({
        success: true,
        data: { message },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/events/:id
   * Update event details, date, time, location, pricing, capacity, or status
   */
  static async updateEvent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const updated = await EventService.updateEvent(id, req.body, user);
      res.status(200).json({
        success: true,
        data: { event: updated },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/events/:id/cancel
   * Cancel an event
   */
  static async cancelEvent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : undefined;
      const cancelled = await EventService.cancelEvent(id, user, reason);
      res.status(200).json({
        success: true,
        data: { event: cancelled },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/v1/events/:id
   * Permanently delete an event
   */
  static async deleteEvent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      await EventService.deleteEvent(id, user);
      res.status(200).json({
        success: true,
        message: `Event '${id}' has been permanently deleted.`,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getWaitlistStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const status = await EventService.getWaitlistStatus(id, req.user?.sub);
      res.status(200).json({ success: true, data: status });
    } catch (error) {
      next(error);
    }
  }

  static async joinWaitlist(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const result = await EventService.joinWaitlist(id, user);
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  static async leaveWaitlist(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await EventService.leaveWaitlist(id, req.user!.sub);
      res.status(200).json({ success: true, data: { left: true } });
    } catch (error) {
      next(error);
    }
  }

  static async submitFeedback(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const feedback = await EventService.submitFeedback(id, user, req.body || {});
      res.status(201).json({ success: true, data: { feedback } });
    } catch (error) {
      next(error);
    }
  }

  static async getEventFeedback(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const items = await EventService.getEventFeedback(id);
      res.status(200).json({ success: true, data: { feedback: items } });
    } catch (error) {
      next(error);
    }
  }
}
