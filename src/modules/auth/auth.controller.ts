import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { AuthenticatedRequest } from '../../middlewares/auth.middleware';
import { MediaStorageService } from '../albums/media-storage.service';

export class AuthController {
  /**
   * POST /api/v1/auth/request-otp
   */
  static async requestOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await AuthService.requestOtp(req.body);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/verify-otp
   */
  static async verifyOtp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await AuthService.verifyOtp(req.body);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/refresh-token
   */
  static async refreshToken(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = req.body;
      const tokens = await AuthService.refreshAccessToken(refreshToken);
      res.status(200).json({
        success: true,
        data: { tokens },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/auth/me
   */
  static async getMe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.sub;
      const profile = await AuthService.getUserProfile(userId, req.user);
      const avatarUrl = profile.avatarUrl
        ? await MediaStorageService.resolveUrl(profile.avatarUrl)
        : profile.avatarUrl;
      res.status(200).json({
        success: true,
        data: { user: { ...profile, avatarUrl } },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/v1/auth/profile
   */
  static async updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.sub;
      const updated = await AuthService.updateProfile(userId, req.body, req.user);
      res.status(200).json({
        success: true,
        data: { user: updated },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/saved-events/:eventId
   */
  static async saveEvent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.sub;
      const eventId = req.params.eventId;
      const result = await AuthService.setSavedEvent(userId, eventId, true, req.user);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/v1/auth/saved-events/:eventId
   */
  static async removeSavedEvent(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.sub;
      const eventId = req.params.eventId;
      const result = await AuthService.setSavedEvent(userId, eventId, false, req.user);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/logout
   */
  static async logout(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const token = req.rawToken!;
      const result = await AuthService.logout(token);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/v1/auth/account
   */
  static async deleteAccount(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.sub;
      const token = req.rawToken!;
      const result = await AuthService.deleteAccount(userId, token);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/auth/host-portal/:contact
   */
  static async getHostPortal(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const contact = req.params.contact;
      const requester = await AuthService.getUserProfile(req.user!.sub, req.user);
      const requestedPhone = AuthService.normalizeContact(contact, 'phone');
      const requesterPhone = requester.phone
        ? AuthService.normalizeContact(requester.phone, 'phone')
        : (req.user?.contact ? AuthService.normalizeContact(req.user.contact, 'phone') : '');

      if (!requestedPhone || !requesterPhone || requestedPhone !== requesterPhone) {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You can only access your own host portal details.',
          },
        });
        return;
      }

      const data = await AuthService.getHostPortalData(contact);
      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }
}
