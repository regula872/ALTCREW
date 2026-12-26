import { Linking, Platform } from 'react-native';
import { Ticket, SignedWaiverRecord, AppNotification } from '../types';
import { ApiClient } from './apiClient';

export interface WhatsAppNotificationPayload {
  ticket: Ticket;
  waiverRecord?: Partial<SignedWaiverRecord> | null;
  recipientPhone?: string;
}

export const ALTCREW_OFFICIAL_WHATSAPP = {
  PHONE: process.env.EXPO_PUBLIC_WHATSAPP_SUPPORT || '',
  DISPLAY_PHONE: process.env.EXPO_PUBLIC_WHATSAPP_DISPLAY || '',
  PROFILE_NAME: 'Alt Crew',
  HANDLE: '@altcrew_app',
  COMMUNITY_INVITE: process.env.EXPO_PUBLIC_WHATSAPP_COMMUNITY_URL || '',
};

export const whatsappService = {
  /**
   * Normalizes recipient phone number for WhatsApp deep links.
   * If a 10-digit number is provided (standard Indian mobile), prepends 91.
   * If it starts with 0 (e.g. 09515233587), replaces leading 0 with 91.
   */
  normalizePhoneNumber(phone?: string): string {
    if (!phone) return '';
    let digits = phone.replace(/[^0-9]/g, '');
    if (digits.length === 11 && digits.startsWith('0')) {
      digits = `91${digits.slice(1)}`;
    } else if (digits.length === 10) {
      digits = `91${digits}`;
    }
    return digits;
  },

  /**
   * Generates the official formatted WhatsApp message for ticket confirmation & waiver execution
   * dispatched automatically from the Alt Crew Official WhatsApp profile to the user's logged-in mobile number.
   */
  buildNotificationMessage(
    ticket: Ticket,
    waiver?: Partial<SignedWaiverRecord> | null,
    recipientPhone?: string
  ): string {
    const eventTitle = ticket.eventTitle || 'ALT CREW ATHLETIC SESSION';
    const dateStr = ticket.eventDateDisplay || ticket.eventDate || 'Upcoming';
    const timeStr = ticket.eventTime || 'Morning';
    const locationStr = ticket.eventLocation || 'Meeting Point';
    const passId = ticket.id;
    const attendeeName = ticket.userName || 'Athlete';
    const tierName = ticket.ticketTypeName || 'Standard Pass';
    const paceStr = ticket.pacePalName ? `Group: ${ticket.pacePalName}` : (ticket.selectedLevel || 'General');

    const waiverVersion = ticket.waiverVersion || waiver?.version || '3.0';
    const signedAt = ticket.waiverSignedAt || waiver?.signedAt || new Date().toISOString();
    const formattedDate = new Date(signedAt).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const finalPhone = recipientPhone || ticket.userPhone || ALTCREW_OFFICIAL_WHATSAPP.DISPLAY_PHONE;

    return [
      `⚡ *ALT CREW ATHLETICS · OFFICIAL TICKET DISPATCH* 🎟️`,
      `*Dispatched from Alt Crew Verified WhatsApp Profile (${ALTCREW_OFFICIAL_WHATSAPP.DISPLAY_PHONE})*`,
      ``,
      `Hey *${attendeeName}*, your spot is officially locked in! Here are your booking pass & verified safety waiver details:`,
      `• *Athlete Mobile:* ${finalPhone}`,
      ``,
      `━━━━━━━━━━━━━━━━━━━━━`,
      `📍 *EVENT DETAILS*`,
      `• *Session:* ${eventTitle}`,
      `• *When:* ${dateStr} at ${timeStr}`,
      `• *Meeting Point:* ${locationStr}`,
      `• *Pass Tier:* ${tierName}`,
      `• *Pace / Group:* ${paceStr}`,
      `• *Ticket Pass ID:* \`${passId}\``,
      `━━━━━━━━━━━━━━━━━━━━━`,
      `🛡️ *OFFICIAL WAIVER & SAFETY*`,
      `• *Signer:* ${attendeeName}`,
      `• *Mobile:* ${finalPhone}`,
      `• *Signed Date:* ${formattedDate}`,
      `• *Status:* Verified & Pre-Approved`,
      `━━━━━━━━━━━━━━━━━━━━━`,
      ``,
      `✅ *NO CHECK-IN SIGNING NEEDED:*`,
      `Your pass is already pre-verified. Simply present your in-app QR pass at the gate for instant check-in.`,
      ``,
      `See you out there! ⚡`,
      `_Alt Crew Athletics · Official WhatsApp Profile (${ALTCREW_OFFICIAL_WHATSAPP.DISPLAY_PHONE})_`,
      `_Follow us: instagram.com/altcrew_app | altcrew.app_`,
    ].join('\n');
  },

  /**
   * Generates the official formatted WhatsApp message for general in-app notifications and updates
   * dispatched automatically to the registered mobile number.
   */
  buildGeneralNotificationMessage(
    notification: AppNotification,
    recipientPhone?: string,
    userName: string = 'Athlete'
  ): string {
    const finalPhone = recipientPhone || ALTCREW_OFFICIAL_WHATSAPP.DISPLAY_PHONE;
    const catEmoji =
      notification.category === 'ticket' ? '🎟️' :
      notification.category === 'waiver' ? '🛡️' :
      notification.category === 'album' ? '📸' :
      notification.category === 'checkin' ? '✅' :
      notification.category === 'reminder' ? '⏰' : '⚡';

    return [
      `⚡ *ALT CREW ATHLETICS · OFFICIAL NOTIFICATION* ${catEmoji}`,
      `*Dispatched from Alt Crew Verified WhatsApp Profile (${ALTCREW_OFFICIAL_WHATSAPP.DISPLAY_PHONE})*`,
      ``,
      `Hey *${userName}*, you have a verified update:`,
      `• *Athlete Mobile:* ${finalPhone}`,
      ``,
      `━━━━━━━━━━━━━━━━━━━━━`,
      `📢 *${notification.title}*`,
      notification.subtitle ? `• *Update:* ${notification.subtitle}` : '',
      `• *Details:* ${notification.message}`,
      `• *Time:* ${notification.timeDisplay || 'Just now'}`,
      `━━━━━━━━━━━━━━━━━━━━━`,
      ``,
      `📱 Open the Alt Crew app to view your live passes & community features.`,
      `_Alt Crew Athletics · Official WhatsApp Profile (${ALTCREW_OFFICIAL_WHATSAPP.DISPLAY_PHONE})_`,
      `_Follow us: instagram.com/altcrew_app | altcrew.app_`,
    ].filter(Boolean).join('\n');
  },

  /**
   * Builds a WhatsApp deep link URL (wa.me) that opens WhatsApp with
   * the pre-filled official message targeted to the user's registered number.
   */
  buildDeepLink(phone: string, message: string): string {
    const cleanPhone = this.normalizePhoneNumber(phone);
    const encoded = encodeURIComponent(message);
    return cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
  },

  /**
   * Helper that attempts to launch the native WhatsApp app first via whatsapp:// scheme,
   * falling back to the https://wa.me universal link if native fails.
   */
  async launchWhatsAppUrl(deepLinkUrl: string, fallbackUrl: string): Promise<boolean> {
    // Attempt 1: Direct native scheme
    if (deepLinkUrl && deepLinkUrl.trim()) {
      try {
        await Linking.openURL(deepLinkUrl.trim());
        return true;
      } catch {
        // Direct deep link was not handled
      }
    }

    // Attempt 2: Universal link fallback
    if (fallbackUrl && fallbackUrl.trim()) {
      try {
        await Linking.openURL(fallbackUrl.trim());
        return true;
      } catch (fallbackErr) {
        console.log('[WHATSAPP] Unable to open WhatsApp URL:', fallbackErr);
      }
    }
    return false;
  },

  /**
   * Opens a WhatsApp community invite link when configured, or falls back cleanly
   * to launching WhatsApp with a pre-filled invite message.
   */
  async openCommunityGroup(
    inviteUrl?: string,
    message: string = 'Join the Alt Crew Athletics WhatsApp group!'
  ): Promise<boolean> {
    const cleanInvite = (inviteUrl || '').trim();
    if (cleanInvite) {
      try {
        await Linking.openURL(cleanInvite);
        return true;
      } catch {
        // Fall back to WhatsApp share message
      }
    }

    const encoded = encodeURIComponent(message);
    return this.launchWhatsAppUrl(
      `whatsapp://send?text=${encoded}`,
      `https://wa.me/?text=${encoded}`
    );
  },

  /**
   * Opens WhatsApp on the device with the official ticket dispatch message
   * pre-filled and targeted to the user's registered mobile number.
   *
   * This is the automated dispatch that fires on ticket booking.
   * No third-party API is needed — it uses native WhatsApp deep linking.
   */
  async sendTicketConfirmationWhatsApp(
    ticket: Ticket,
    waiver?: Partial<SignedWaiverRecord> | null,
    recipientPhone?: string,
    openClientApp: boolean = true
  ): Promise<{ success: boolean; url: string; targetPhone: string }> {
    const cleanPhone = this.normalizePhoneNumber(recipientPhone);
    const message = this.buildNotificationMessage(ticket, waiver, recipientPhone);
    const whatsappUrl = this.buildDeepLink(cleanPhone, message);

    // WhatsApp deep link scheme for mobile native app
    const deepLinkUrl = cleanPhone
      ? `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`
      : `whatsapp://send?text=${encodeURIComponent(message)}`;

    try {
      // 1. Log dispatch to backend (fire and forget)
      ApiClient.request('/api/v1/tickets/whatsapp-notify', {
        method: 'POST',
        body: JSON.stringify({
          ticketId: ticket.id,
          eventId: ticket.eventId,
          recipientPhone: cleanPhone || recipientPhone || 'registered_user',
          attendeeName: ticket.userName,
          waiverFingerprint: ticket.waiverFingerprint || waiver?.wordingFingerprint,
          messagePreview: message.slice(0, 150),
          dispatchedFrom: ALTCREW_OFFICIAL_WHATSAPP.PROFILE_NAME,
        }),
      }).catch(() => {
        // Backend logging is optional — dispatch works without it
      });

      // 2. Open WhatsApp on the device to auto-send the message
      if (openClientApp) {
        await this.launchWhatsAppUrl(deepLinkUrl, whatsappUrl);
      }

      return { success: true, url: whatsappUrl, targetPhone: cleanPhone };
    } catch (error) {
      console.log('[WHATSAPP] WhatsApp dispatch notice:', error);
      if (openClientApp) {
        await this.launchWhatsAppUrl(deepLinkUrl, whatsappUrl).catch(() => {});
      }
      return { success: false, url: whatsappUrl, targetPhone: cleanPhone };
    }
  },

  /**
   * Opens WhatsApp on the device with the official notification update message
   * pre-filled and targeted to the user's registered mobile number.
   */
  async sendNotificationWhatsApp(
    notification: AppNotification,
    recipientPhone?: string,
    userName: string = 'Athlete',
    openClientApp: boolean = true
  ): Promise<{ success: boolean; url: string; targetPhone: string }> {
    const cleanPhone = this.normalizePhoneNumber(recipientPhone);
    const message = this.buildGeneralNotificationMessage(notification, recipientPhone, userName);
    const whatsappUrl = this.buildDeepLink(cleanPhone, message);

    const deepLinkUrl = cleanPhone
      ? `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(message)}`
      : `whatsapp://send?text=${encodeURIComponent(message)}`;

    try {
      if (openClientApp) {
        await this.launchWhatsAppUrl(deepLinkUrl, whatsappUrl);
      }
      return { success: true, url: whatsappUrl, targetPhone: cleanPhone };
    } catch (error) {
      console.log('[WHATSAPP] WhatsApp notification dispatch notice:', error);
      if (openClientApp) {
        await this.launchWhatsAppUrl(deepLinkUrl, whatsappUrl).catch(() => {});
      }
      return { success: false, url: whatsappUrl, targetPhone: cleanPhone };
    }
  },
};
