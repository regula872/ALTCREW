import { Response } from 'express';
import { notificationService } from './notification.service';
import { PushNotificationService } from './push.service';
import { AuthenticatedRequest } from '../../middlewares/auth.middleware';

export class NotificationController {
  static async getNotifications(req: AuthenticatedRequest, res: Response) {
    const userId = req.user!.sub;
    const rawAudience = String(req.query.audience || '').toLowerCase();
    const audience =
      rawAudience === 'host' || rawAudience === 'guest'
        ? (rawAudience as 'guest' | 'host')
        : undefined;
    const list = await notificationService.getNotifications(userId, audience);
    res.json({
      success: true,
      data: list,
      unreadCount: list.filter((n) => !n.read).length,
    });
  }

  static async createNotification(req: AuthenticatedRequest, res: Response) {
    const item = req.body;
    const userId = req.user!.sub;
    const created = await notificationService.addNotification({
      ...item,
      userId,
    });
    res.status(201).json({
      success: true,
      data: created,
    });
  }

  static async markAsRead(req: AuthenticatedRequest, res: Response) {
    const { id } = req.params;
    const userId = req.user!.sub;
    const updated = await notificationService.markAsRead(id, userId);
    if (!updated) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found for this user.' },
      });
    }
    res.json({
      success: true,
      message: 'Marked as read',
    });
  }

  static async markAllAsRead(req: AuthenticatedRequest, res: Response) {
    const userId = req.user!.sub;
    await notificationService.markAllAsRead(userId);
    res.json({
      success: true,
      message: 'All marked as read',
    });
  }

  /**
   * Registers an Expo Push token for background/lock-screen event alerts.
   */
  static async registerPushToken(req: AuthenticatedRequest, res: Response) {
    const userId = req.user!.sub;
    const { token, deviceType } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: { code: 'TOKEN_REQUIRED', message: 'Token is required' },
      });
    }

    try {
      const saved = await PushNotificationService.registerToken(userId, token, deviceType);
      res.json({ success: true, data: saved });
    } catch (e: any) {
      res.status(500).json({ success: false, error: { message: e?.message } });
    }
  }
}
