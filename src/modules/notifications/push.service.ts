import { DatabaseService } from '../../database/db.service';
import { ENV } from '../../config/env.config';

export interface UserPushToken {
  id: string; // `${userId}:${token}`
  userId: string;
  token: string;
  deviceType?: 'ios' | 'android' | 'web';
  registeredAt: string;
}

export interface SendPushNotificationDto {
  userId: string;
  title: string;
  body: string;
  data?: Record<string, any>;
  sound?: 'default' | null;
  priority?: 'default' | 'normal' | 'high';
}

/**
 * Push Notification Service (Expo Push Service Engine)
 * Dispatches native background & lock-screen push notifications to athlete devices.
 */
export class PushNotificationService {
  private static collection = 'push_tokens';

  /**
   * Registers or updates an Expo push token for an attendee or manager.
   */
  static async registerToken(
    userId: string,
    token: string,
    deviceType: 'ios' | 'android' | 'web' = 'android'
  ): Promise<UserPushToken> {
    if (!token || !token.startsWith('ExponentPushToken[')) {
      // In dev or non-native, still accept or sanitize
    }

    const record: UserPushToken = {
      id: `${userId}_${token.slice(-10)}`,
      userId,
      token,
      deviceType,
      registeredAt: new Date().toISOString(),
    };

    await DatabaseService.upsert(this.collection, record);
    return record;
  }

  /**
   * Dispatches push notification to a specific user across all their active devices.
   */
  static async sendToUser(dto: SendPushNotificationDto): Promise<boolean> {
    const userTokens = await DatabaseService.find<UserPushToken>(
      this.collection,
      (t) => t.userId === dto.userId
    );

    if (userTokens.length === 0) {
      console.log(`[PUSH] No registered push tokens for user ${dto.userId}`);
      return false;
    }

    const messages = userTokens.map((t) => ({
      to: t.token,
      sound: dto.sound ?? 'default',
      title: dto.title,
      body: dto.body,
      data: dto.data || {},
      priority: dto.priority || 'high',
    }));

    try {
      const response = await fetch(ENV.PUSH.EXPO_API_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messages),
      });

      const result: any = await response.json();
      console.log(`[PUSH] Dispatched push to user [${dto.userId}]:`, result?.data?.status || 'sent');
      return true;
    } catch (err: any) {
      console.error(`[PUSH] Failed to dispatch push to user [${dto.userId}]:`, err?.message);
      return false;
    }
  }

  /**
   * Broadcasts a push notification to all attendees booked for an event.
   */
  static async broadcastToEvent(
    attendeeUserIds: string[],
    title: string,
    body: string,
    data?: Record<string, any>
  ): Promise<number> {
    let successCount = 0;
    for (const userId of attendeeUserIds) {
      const sent = await this.sendToUser({ userId, title, body, data });
      if (sent) successCount++;
    }
    return successCount;
  }
}
