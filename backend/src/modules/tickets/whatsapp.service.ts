export interface WhatsAppDispatchPayload {
  ticketId: string;
  recipientPhone: string;
  attendeeName: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  selectedPace: string;
  waiverVersion?: string;
  dispatchedFrom?: string;
}

export interface WhatsAppDispatchResult {
  success: boolean;
  provider: string;
  targetPhone: string;
  messageId: string;
  messageText: string;
  whatsappDeepLink: string;
}

/**
 * Backend WhatsApp dispatch service for Alt Crew Athletics.
 * Generates official formatted messages and WhatsApp deep links.
 * No third-party APIs (Twilio removed) — uses native WhatsApp deep linking.
 */
export class WhatsAppBackendService {
  private static officialDisplayNumber =
    process.env.OFFICIAL_WHATSAPP_NUMBER || '';

  // In-memory dispatch log for audit trail
  private static dispatchLog: WhatsAppDispatchResult[] = [];

  /**
   * Builds the official Alt Crew message text for a ticket dispatch.
   */
  static buildMessageText(payload: WhatsAppDispatchPayload): string {
    const cleanPhone = (payload.recipientPhone || '').replace(/[^0-9]/g, '');
    const normalizedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    return [
      `⚡ *ALT CREW ATHLETICS · OFFICIAL TICKET DISPATCH* 🎟️`,
      `*Verified Dispatch from Alt Crew Athletics Official (${this.officialDisplayNumber})*`,
      ``,
      `Hey *${payload.attendeeName || 'Athlete'}*, your spot is officially locked in! Here are your booking pass & verified safety waiver details:`,
      `• *Athlete Mobile:* +${normalizedPhone}`,
      ``,
      `━━━━━━━━━━━━━━━━━━━━━`,
      `📍 *EVENT DETAILS*`,
      `• *Session:* ${payload.eventTitle || 'SUNDAY LONG RUN'}`,
      `• *When:* ${payload.eventDate || 'Sunday Morning'} at ${payload.eventTime || '06:00 AM'}`,
      `• *Meeting Point:* ${payload.eventLocation || 'See event details'}`,
      `• *Pace / Group:* ${payload.selectedPace || 'General Pace'}`,
      `• *Ticket Pass ID:* \`${payload.ticketId}\``,
      `━━━━━━━━━━━━━━━━━━━━━`,
      `🛡️ *OFFICIAL WAIVER & SAFETY*`,
      `• *Signer:* ${payload.attendeeName || 'Athlete'}`,
      `• *Mobile:* +${normalizedPhone}`,
      `• *Status:* Verified & Pre-Approved`,
      `━━━━━━━━━━━━━━━━━━━━━`,
      ``,
      `✅ *NO CHECK-IN SIGNING NEEDED:*`,
      `Your pass is already pre-verified. Simply present your in-app QR pass at the gate for instant check-in.`,
      ``,
      `See you out there! ⚡`,
      `_Alt Crew Athletics · Official WhatsApp Profile (${this.officialDisplayNumber})_`,
      `_Follow us: instagram.com/altcrew_app | altcrew.app_`,
    ].join('\n');
  }

  /**
   * Generates a WhatsApp deep link that opens WhatsApp with the
   * pre-filled message targeted to the user's registered number.
   */
  static buildWhatsAppDeepLink(phone: string, message: string): string {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const normalizedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const encoded = encodeURIComponent(message);
    return `https://wa.me/${normalizedPhone}?text=${encoded}`;
  }

  /**
   * Records a dispatch in the server-side audit log and returns
   * the result with a deep link that the frontend can use to
   * actually open WhatsApp on the user's device.
   */
  static async sendTicketDispatch(payload: WhatsAppDispatchPayload): Promise<WhatsAppDispatchResult> {
    const cleanPhone = (payload.recipientPhone || '').replace(/[^0-9]/g, '');
    const normalizedPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const messageText = this.buildMessageText(payload);
    const whatsappDeepLink = this.buildWhatsAppDeepLink(normalizedPhone, messageText);
    const messageId = `wa_altcrew_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    console.log(`[WHATSAPP-DISPATCH] Ticket #${payload.ticketId} → +${normalizedPhone}`);
    console.log(`[WHATSAPP-DISPATCH] Deep link ready for client-side delivery`);

    const result: WhatsAppDispatchResult = {
      success: true,
      provider: 'altcrew-whatsapp-direct',
      targetPhone: `+${normalizedPhone}`,
      messageId,
      messageText,
      whatsappDeepLink,
    };

    // Store in audit log
    this.dispatchLog.push(result);
    if (this.dispatchLog.length > 100) {
      this.dispatchLog = this.dispatchLog.slice(-50);
    }

    return result;
  }

  /**
   * Returns the recent dispatch log for admin/debugging.
   */
  static getDispatchLog(): WhatsAppDispatchResult[] {
    return [...this.dispatchLog];
  }
}
