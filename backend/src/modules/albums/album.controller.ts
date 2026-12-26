import { Request, Response, NextFunction } from 'express';
import { AlbumService } from './album.service';
import { AuthenticatedRequest } from '../../middlewares/auth.middleware';
import { AuthService } from '../auth/auth.service';

export class AlbumController {
  /**
   * GET /api/v1/albums/:eventId
   * View Flash Album photos & 24h countdown (Pages 14 & 15)
   * Enforces event registration check when user is authenticated.
   */
  static async getAlbum(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eventId } = req.params;
      const authUser = (req as AuthenticatedRequest).user;
      let user = undefined;
      if (authUser?.sub) {
        user = await AuthService.getUserProfile(authUser.sub, authUser);
      }
      const data = await AlbumService.getEventAlbum(eventId, user);
      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/albums/:eventId/find-my-photos
   * Smart Photo Discovery: Compares reference photo (Camera or Gallery)
   * with photos in the event album. Restricted to registered attendees.
   */
  static async findMyPhotos(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eventId } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const result = await AlbumService.findUserPhotos(eventId, req.body, user);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/albums/:eventId/upload
   * Live upload up to 5 photos during open vault window (Page 14)
   */
  static async uploadPhotos(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eventId } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const result = await AlbumService.uploadPhotos(eventId, req.body, user);
      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/v1/albums/:eventId/photos/:photoId
   * Delete uploaded photo (Uploader or Event Host)
   */
  static async deletePhoto(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eventId, photoId } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      await AlbumService.deletePhoto(eventId, photoId, user);
      res.status(200).json({
        success: true,
        data: { message: 'Photo deleted successfully.' },
      });
    } catch (error) {
      next(error);
    }
  }

  static async getRemovalRequests(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eventId } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const requests = await AlbumService.getRemovalRequests(eventId, user);
      res.status(200).json({ success: true, data: { requests } });
    } catch (error) {
      next(error);
    }
  }

  static async createRemovalRequest(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eventId, photoId } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const request = await AlbumService.createRemovalRequest(eventId, photoId, user, req.body || {});
      res.status(201).json({ success: true, data: { request } });
    } catch (error) {
      next(error);
    }
  }

  static async resolveRemovalRequest(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eventId, requestId } = req.params;
      const action = req.body?.action === 'remove' ? 'remove' : 'keep';
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      await AlbumService.resolveRemovalRequest(eventId, requestId, action, user);
      res.status(200).json({ success: true, data: { resolved: true, action } });
    } catch (error) {
      next(error);
    }
  }
}
