import { NotificationItem } from './notification.types';
import { DatabaseService } from '../../database/db.service';

type NotificationEmitter = (userId: string, notification: NotificationItem) => void;
let notificationEmitter: NotificationEmitter | null = null;

export const setNotificationEmitter = (emitter: NotificationEmitter): void => {
  notificationEmitter = emitter;
};

export function resolveNotificationAudience(item: Partial<NotificationItem>): 'guest' | 'host' {
  const explicit = item.audience || item.metadata?.audience || item.metadata?.role;
  if (explicit === 'host' || explicit === 'organiser') return 'host';
  if (explicit === 'guest' || explicit === 'attendee') return 'guest';

  const screen = String(item.actionScreen || '').toLowerCase();
  if (screen.startsWith('host_')) return 'host';

  const metaType = String(item.metadata?.type || '').toLowerCase();
  if (
    metaType.startsWith('host_') ||
    metaType.includes('payout') ||
    metaType.includes('kyc') ||
    metaType.includes('cohost') ||
    metaType.includes('removal_request')
  ) {
    return 'host';
  }

  const text = `${item.title || ''} ${item.subtitle || ''}`.toLowerCase();
  if (
    text.includes('photo removal') ||
    text.includes('payout') ||
    text.includes('co-host invite') ||
    text.includes('new ticket booked') ||
    text.includes('kyc')
  ) {
    return 'host';
  }

  return 'guest';
}

class NotificationService {
  private notifications: NotificationItem[] = [];
  private initPromise: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = this.initialize();
    return this.initPromise;
  }

  private async initialize(): Promise<void> {
    try {
      if (DatabaseService.isConnected()) {
        const rows = await DatabaseService.loadNotificationsFromPg();
        if (Array.isArray(rows) && rows.length > 0) {
          this.notifications = rows.map((r: any) => ({
            ...r,
            timestamp: r.timestamp ? new Date(r.timestamp).toISOString() : new Date().toISOString(),
          }));
        }
      }
      if (!DatabaseService.isConnected() || this.notifications.length === 0) {
        const cached = await DatabaseService.getCollection<NotificationItem>('notifications', []);
        if (cached.length > 0) {
          this.notifications = cached;
        }
      }
    } catch (err) {
      console.warn('[NOTIFICATION] Failed to hydrate notifications:', err);
    }
  }

  async getNotifications(userId?: string, audience?: 'guest' | 'host'): Promise<NotificationItem[]> {
    if (!userId) return [];
    await this.init();
    if (DatabaseService.isConnected()) {
      const rows = await DatabaseService.loadNotificationsFromPg();
      this.notifications = rows.map((r: any) => ({
        ...r,
        timestamp: r.timestamp ? new Date(r.timestamp).toISOString() : new Date().toISOString(),
        audience: resolveNotificationAudience(r),
      }));
    }
    return this.notifications.filter((n) => {
      if (n.userId !== userId) return false;
      if (audience === 'guest' || audience === 'host') {
        return resolveNotificationAudience(n) === audience;
      }
      return true;
    });
  }

  async addNotification(item: Partial<NotificationItem>): Promise<NotificationItem> {
    await this.init();
    if (item.id) {
      const existingById = this.notifications.find((n) => n.id === item.id);
      if (existingById) return existingById;
    }
    const nowMs = Date.now();
    const recentDup = this.notifications.find(
      (n) =>
        n.userId === item.userId &&
        n.title === (item.title || 'NEW NOTIFICATION') &&
        n.message === (item.message || '') &&
        Math.abs(nowMs - new Date(n.timestamp || 0).getTime()) < 5000
    );
    if (recentDup) return recentDup;

    const resolvedAudience = resolveNotificationAudience(item);
    const newNotif: NotificationItem = {
      id: item.id || `notif_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      title: item.title || 'NEW NOTIFICATION',
      subtitle: item.subtitle,
      message: item.message || '',
      category: item.category || 'reminder',
      timestamp: item.timestamp || new Date().toISOString(),
      timeDisplay: item.timeDisplay || 'Just now',
      read: item.read ?? false,
      actionScreen: item.actionScreen,
      audience: resolvedAudience,
      metadata: {
        ...(item.metadata || {}),
        audience: resolvedAudience,
      },
      userId: item.userId,
    };

    this.notifications = [newNotif, ...this.notifications.filter((n) => n.id !== newNotif.id)];
    await DatabaseService.saveNotificationToPg(newNotif).catch(() => {});
    if (!DatabaseService.isConnected()) {
      await DatabaseService.saveCollection('notifications', this.notifications).catch(() => {});
    }

    console.log(`[NOTIFICATION] New: ${newNotif.title} → ${newNotif.metadata?.phone || 'in-app'}`);

    if (newNotif.userId && notificationEmitter) {
      try {
        notificationEmitter(newNotif.userId, newNotif);
      } catch (e) {
        console.warn('[NOTIFICATION] WebSocket emit warning:', e);
      }
    }

    return newNotif;
  }

  async markAsRead(id: string, userId?: string): Promise<boolean> {
    await this.init();
    const target = this.notifications.find((n) => n.id === id);
    if (!target || (userId && target.userId !== userId)) {
      return false;
    }
    if (target.read) {
      return true;
    }
    target.read = true;
    await DatabaseService.saveNotificationToPg(target).catch(() => {});
    if (!DatabaseService.isConnected()) {
      await DatabaseService.saveCollection('notifications', this.notifications).catch(() => {});
    }
    return true;
  }

  async markAllAsRead(userId?: string): Promise<void> {
    if (!userId) return;
    await this.init();
    const updatedItems: NotificationItem[] = [];
    this.notifications.forEach((n) => {
      if (n.userId === userId && !n.read) {
        n.read = true;
        updatedItems.push(n);
      }
    });
    if (DatabaseService.isConnected()) {
      await DatabaseService.query(
        'UPDATE public.notifications SET read = true WHERE user_id = $1 AND read = false;',
        [userId]
      ).catch(() => {});
    } else if (updatedItems.length > 0) {
      await DatabaseService.saveCollection('notifications', this.notifications).catch(() => {});
    }
  }
}

export const notificationService = new NotificationService();
