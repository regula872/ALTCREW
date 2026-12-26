import { storage } from './storage';
import { ApiClient, getDevBackendUrl } from './apiClient';
import { AppNotification, NotificationCategory, Ticket } from '../types';

const NOTIFICATIONS_STORAGE_KEY = '@altcrew_notifications';

const DEFAULT_SEEDED_NOTIFICATIONS: AppNotification[] = [];

type NotificationListener = (notifications: AppNotification[]) => void;

class NotificationService {
  private cache: AppNotification[] | null = null;
  private listeners: Set<NotificationListener> = new Set();
  private ws: WebSocket | null = null;
  private wsReconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private wsShouldStayConnected = false;

  /**
   * Opens a lightweight WebSocket connection strictly for live in-app notifications.
   */
  async connectWebSocket(): Promise<void> {
    this.wsShouldStayConnected = true;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const token = await ApiClient.getAccessToken();
    if (!token || !this.wsShouldStayConnected) return;

    const httpBase = getDevBackendUrl();
    const wsBase = httpBase.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
    const url = `${wsBase}/ws/notifications?token=${encodeURIComponent(token)}`;

    try {
      const socket = new WebSocket(url);
      this.ws = socket;

      socket.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String(event.data || '{}'));
          if (parsed?.type === 'notification' && parsed?.data?.id) {
            const incoming = parsed.data as AppNotification;
            const current = this.cache || [];
            if (!current.some((n) => n.id === incoming.id)) {
              this.cache = [incoming, ...current];
              storage.setItem(NOTIFICATIONS_STORAGE_KEY, this.cache).catch(() => {});
              this.notifyListeners();
            }
          }
        } catch {
          // Ignore malformed WS payloads
        }
      };

      socket.onclose = () => {
        if (this.ws === socket) this.ws = null;
        if (this.wsShouldStayConnected && !this.wsReconnectTimer) {
          this.wsReconnectTimer = setTimeout(() => {
            this.wsReconnectTimer = null;
            this.connectWebSocket().catch(() => {});
          }, 4000);
        }
      };

      socket.onerror = () => {
        try {
          socket.close();
        } catch {}
      };
    } catch {
      // Fallback safely to normal HTTP notification fetching
    }
  }

  disconnectWebSocket(): void {
    this.wsShouldStayConnected = false;
    if (this.wsReconnectTimer) {
      clearTimeout(this.wsReconnectTimer);
      this.wsReconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {}
      this.ws = null;
    }
  }

  /**
   * Subscribe to real-time notification changes across the app.
   */
  subscribe(listener: NotificationListener): () => void {
    this.listeners.add(listener);
    if (this.cache) {
      listener(this.cache);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    if (this.cache) {
      this.listeners.forEach((listener) => {
        try {
          listener(this.cache!);
        } catch (e) {
          console.log('[NOTIFY] Notification listener error:', e);
        }
      });
    }
  }

  async clearLocalCache(): Promise<void> {
    this.cache = [];
    await storage.removeItem(NOTIFICATIONS_STORAGE_KEY);
    this.notifyListeners();
  }

  /**
   * Loads all notifications (combines storage with backend API sync).
   */
  async getNotifications(): Promise<AppNotification[]> {
    try {
      const token = await ApiClient.getAccessToken();
      if (token) {
        const res = await ApiClient.request<any>('/api/v1/notifications');
        const list: AppNotification[] | null = Array.isArray(res)
          ? res
          : (Array.isArray(res?.notifications) ? res.notifications : null);
        if (list !== null) {
          this.cache = list;
          await storage.setItem(NOTIFICATIONS_STORAGE_KEY, list);
          this.notifyListeners();
          return list;
        }
      }
    } catch {
      // Offline fallback
    }

    if (this.cache && this.cache.length > 0) {
      return this.cache;
    }

    try {
      // 2. Check local storage
      const stored = await storage.getItem<AppNotification[] | null>(NOTIFICATIONS_STORAGE_KEY, null);
      if (stored && stored.length > 0) {
        this.cache = stored;
        this.notifyListeners();
        return stored;
      }

      // 3. Fallback to rich default seeds
      this.cache = DEFAULT_SEEDED_NOTIFICATIONS;
      await storage.setItem(NOTIFICATIONS_STORAGE_KEY, DEFAULT_SEEDED_NOTIFICATIONS);
      this.notifyListeners();
      return DEFAULT_SEEDED_NOTIFICATIONS;
    } catch (e) {
      console.log('[NOTIF] Notifications offline fallback active');
      this.cache = DEFAULT_SEEDED_NOTIFICATIONS;
      return DEFAULT_SEEDED_NOTIFICATIONS;
    }
  }

  /**
   * Returns count of unread notifications.
   */
  async getUnreadCount(): Promise<number> {
    const list = await this.getNotifications();
    return list.filter((n) => !n.read).length;
  }

  /**
   * Adds a new notification and broadcasts to all active screens.
   */
  async addNotification(
    item: Omit<AppNotification, 'id' | 'timestamp' | 'timeDisplay' | 'read'> & {
      read?: boolean;
    }
  ): Promise<AppNotification> {
    const current = await this.getNotifications();
    const duplicate = current.find(
      (n) =>
        n.title === item.title &&
        n.message === item.message &&
        Math.abs(Date.now() - new Date(n.timestamp || 0).getTime()) < 3000
    );
    if (duplicate) {
      return duplicate;
    }
    const newNotif: AppNotification = {
      id: `notif_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      timeDisplay: 'Just now',
      read: item.read ?? false,
      ...item,
    };

    const updated = [newNotif, ...current.filter((n) => n.id !== newNotif.id)];
    this.cache = updated;
    await storage.setItem(NOTIFICATIONS_STORAGE_KEY, updated);
    this.notifyListeners();

    // Sync in background to backend if reachable
    ApiClient.request('/api/v1/notifications', {
      method: 'POST',
      body: JSON.stringify(newNotif),
    }).catch(() => {});

    return newNotif;
  }

  /**
   * Marks a specific notification as read.
   */
  async markAsRead(id: string): Promise<void> {
    const current = await this.getNotifications();
    const existing = current.find((n) => n.id === id);
    if (!existing || existing.read) {
      return;
    }
    const updated = current.map((n) => (n.id === id ? { ...n, read: true } : n));
    this.cache = updated;
    await storage.setItem(NOTIFICATIONS_STORAGE_KEY, updated);
    this.notifyListeners();

    ApiClient.request(`/api/v1/notifications/${id}/read`, {
      method: 'PUT',
    }).catch(() => {});
  }

  /**
   * Marks all notifications as read.
   */
  async markAllAsRead(): Promise<void> {
    const current = await this.getNotifications();
    if (!current.some((n) => !n.read)) {
      return;
    }
    const updated = current.map((n) => ({ ...n, read: true }));
    this.cache = updated;
    await storage.setItem(NOTIFICATIONS_STORAGE_KEY, updated);
    this.notifyListeners();

    ApiClient.request('/api/v1/notifications/read-all', {
      method: 'PUT',
    }).catch(() => {});
  }

  /**
   * Trigger: Ticket booked and confirmed pass issued.
   */
  async notifyTicketBooked(ticket: Ticket): Promise<void> {
    const eventName = ticket.eventTitle || 'Community Run';
    const paceStr = ticket.pacePalName || ticket.selectedLevel || 'General';
    await this.addNotification({
      title: `⚡ SPOT CONFIRMED · ${eventName.toUpperCase()}`,
      subtitle: `Ticket Pass #${ticket.id} locked in · ${paceStr} group`,
      message: `Your booking is officially confirmed for ${ticket.eventDateDisplay || 'upcoming session'} at ${ticket.eventTime || '06:00 AM'}.`,
      category: 'ticket',
      actionScreen: '12_my_tickets',
      metadata: {
        ticketId: ticket.id,
        eventId: ticket.eventId,
      },
    });
  }

  /**
   * Trigger: WhatsApp official ticket pass dispatched.
   */
  async notifyWhatsAppDispatched(ticketId: string, recipientPhone?: string): Promise<void> {
    const phoneDisplay = recipientPhone || 'your registered number';
    await this.addNotification({
      title: '💬 WHATSAPP PASS DISPATCHED',
      subtitle: `Pass #${ticketId} delivered to ${phoneDisplay}`,
      message: `Alt Crew Official has automatically delivered your verified QR ticket pass and safety report directly to WhatsApp.`,
      category: 'whatsapp',
      actionScreen: '10_youre_in',
      metadata: {
        ticketId,
        phone: recipientPhone,
      },
    });
  }

  /**
   * Trigger: Mandatory waiver e-signed.
   */
  async notifyWaiverSigned(userName: string, eventTitle: string): Promise<void> {
    await this.addNotification({
      title: '🛡️ WAIVER SIGNED & PRE-VERIFIED',
      subtitle: `Pre-booking safety waiver certified for ${eventTitle}`,
      message: `Electronic signature on legal waiver v3.0 sealed. Your gate check-in will be completely contactless.`,
      category: 'waiver',
      actionScreen: 'smart_waiver',
    });
  }

  /**
   * Trigger: Flash album ready.
   */
  async notifyAlbumReady(eventId: string, title: string, count: number): Promise<void> {
    await this.addNotification({
      title: `📸 FLASH ALBUM READY (${count} PHOTOS)`,
      subtitle: `Official photos from ${title} are live`,
      message: `Vault photos are ready for download. View them now before they expire!`,
      category: 'album',
      actionScreen: '14_flash_album',
      metadata: { eventId },
    });
  }

  /**
   * Trigger: Gate check-in completed.
   */
  async notifyCheckInCompleted(eventTitle: string): Promise<void> {
    await this.addNotification({
      title: '✅ CHECK-IN VERIFIED',
      subtitle: `Welcome to ${eventTitle}!`,
      message: `Your pass QR code was successfully verified by our gate crew. Have an amazing session!`,
      category: 'checkin',
      actionScreen: '13_checkin',
    });
  }
}

export const notificationService = new NotificationService();
