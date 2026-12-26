import { AltEvent, PacePal, Ticket, TicketTypeOption } from '../types';
import { storage, STORAGE_KEYS } from './storage';
import { ApiClient } from './apiClient';
import { generateSafeTicketQrPayload, isTicketExpired } from '../utils/ticketQr';

export interface PurchaseTicketParams {
  event: AltEvent;
  ticketType: TicketTypeOption;
  selectedLevel: string; // belongs to the ticket!
  pacePalId?: string;
  pacePalName?: string;
  nameVisibility: boolean; // Show my name to other attendees
  userId: string;
  signatureRecordId?: string;
  signatureSvg?: string;
  waiverFingerprint?: string;
  waiverVersion?: string;
  userPhone?: string;
  seats?: number;
  guestSeats?: Array<{
    seatNumber: number;
    guestName: string;
    guestPhone?: string;
    status: 'open' | 'invited' | 'claimed';
  }>;
  questionnaireAnswers?: Array<{ id?: string; question: string; answer: string }>;
}

export const ticketService = {
  /**
   * Retrieves all passes owned by attendee from backend or local cache.
   * Automatically synchronizes expiration status based on event date & time.
   */
  async getTickets(): Promise<Ticket[]> {
    const currentUser = await storage.getItem<any>(STORAGE_KEYS.USER, null);
    const cachedTickets = await storage.getItem<Ticket[]>(STORAGE_KEYS.TICKETS, []);
    const userScopedCached = currentUser?.id
      ? cachedTickets.filter((t) => !t.userId || t.userId === currentUser.id)
      : [];

    let rawTickets: Ticket[] = [];
    let fetchedFromBackend = false;
    const token = await ApiClient.getAccessToken();
    if (token) {
      try {
        const res = await ApiClient.request<{ tickets: Ticket[] }>('/api/v1/tickets/my-tickets');
        if (Array.isArray(res?.tickets)) {
          fetchedFromBackend = true;
          rawTickets = res.tickets.filter((t) => (t.status as string) !== 'cancelled');
        }
      } catch {
        // Offline fallback
      }
    }

    if (!fetchedFromBackend) {
      rawTickets = userScopedCached;
    }

    // Purge any stale static demo ticket IDs that may have lingered in cache
    const cleanTickets = rawTickets.filter(
      (t) => t.id !== 'tkt_sunrise_default' && t.id !== 'tkt_ridge_default'
    );

    // Evaluate date & time expiration for every ticket
    const updated = cleanTickets.map((t) => {
      const expired = isTicketExpired(t);
      if (expired && t.status !== 'past') {
        return { ...t, status: 'past' as const };
      } else if (!expired && t.status === 'past') {
        return { ...t, status: 'active' as const };
      }
      return t;
    });

    await storage.setItem(STORAGE_KEYS.TICKETS, updated);
    return updated;
  },

  /**
   * Persists a ticket returned by successful server-side payment verification.
   */
  async saveVerifiedTicket(ticket: Ticket): Promise<void> {
    if (!ticket?.id) {
      throw new Error('Cannot save the verified ticket because it has no ticket ID.');
    }

    const currentTickets = await storage.getItem<Ticket[]>(STORAGE_KEYS.TICKETS, []);
    const updated = [ticket, ...currentTickets.filter((savedTicket) => savedTicket.id !== ticket.id)];
    await storage.setItem(STORAGE_KEYS.TICKETS, updated);

    const savedTickets = await storage.getItem<Ticket[]>(STORAGE_KEYS.TICKETS, []);
    if (!savedTickets.some((savedTicket) => savedTicket.id === ticket.id)) {
      throw new Error('The verified ticket could not be saved on this device.');
    }
  },

  /**
   * Retrieves single ticket by ID.
   */
  async getTicketById(id: string): Promise<Ticket | undefined> {
    try {
      const res = await ApiClient.request<{ ticket: Ticket }>(`/api/v1/tickets/${id}`);
      if (res?.ticket) return res.ticket;
    } catch {
      // Offline fallback
    }

    const tickets = await this.getTickets();
    return tickets.find(t => t.id === id);
  },

  async getEventTickets(eventId: string): Promise<Ticket[]> {
    try {
      const res = await ApiClient.request<{ tickets: Ticket[] }>(`/api/v1/tickets/event/${eventId}`);
      if (Array.isArray(res?.tickets)) {
        return res.tickets.filter((t) => (t.status as string) !== 'cancelled');
      }
    } catch (err) {
      console.warn('[TICKETS] Failed to fetch event tickets from backend:', err);
    }

    const local = await storage.getItem<Ticket[]>(STORAGE_KEYS.TICKETS, []);
    return local.filter((t) => t.eventId === eventId && (t.status as string) !== 'cancelled');
  },


  /**
   * Purchases/reserves pass with safe non-confidential cryptographic QR code.
   */
  async purchaseTicket(params: PurchaseTicketParams): Promise<Ticket> {
    const randomTicketNumber = Math.floor(1000 + Math.random() * 9000);
    const ticketId = `ALT-TK-${randomTicketNumber}`;

    // Generate safe, non-confidential QR code payload with exact event completion expiration
    const safeQrCode = generateSafeTicketQrPayload({
      ticketId,
      eventId: params.event.id,
      eventTitle: params.event.title,
      locationCity: params.event.locationCity,
      eventDate: params.event.date,
      eventTime: params.event.time,
      duration: params.event.duration || '3 HR',
      ticketTypeName: params.ticketType.name,
      selectedLevel: params.selectedLevel,
    });

    const res = await ApiClient.request<{ ticket: Ticket }>('/api/v1/tickets/book', {
      method: 'POST',
      body: JSON.stringify({
        eventId: params.event.id,
        ticketTypeId: params.ticketType.id,
        selectedLevel: params.selectedLevel,
        pacePalId: params.pacePalId,
        pacePalName: params.pacePalName,
        nameVisibility: params.nameVisibility,
        signatureRecordId: params.signatureRecordId || 'sig_verified',
        signatureSvg: params.signatureSvg || 'M0,0',
        waiverFingerprint: params.waiverFingerprint || '',
        waiverVersion: params.waiverVersion || '3.0',
        userPhone: params.userPhone,
        seats: params.seats,
        guestSeats: params.guestSeats,
        questionnaireAnswers: params.questionnaireAnswers,
      }),
    });

    if (!res?.ticket) {
      throw new Error('Ticket booking failed: No ticket returned from server.');
    }

    // Ensure ticket includes safe QR payload
    const enriched: Ticket = {
      ...res.ticket,
      qrCode: res.ticket.qrCode || safeQrCode,
    };
    const currentTickets = await storage.getItem<Ticket[]>(STORAGE_KEYS.TICKETS, []);
    const updated = [enriched, ...currentTickets.filter(t => t.id !== enriched.id)];
    await storage.setItem(STORAGE_KEYS.TICKETS, updated);
    return enriched;
  },

  /**
   * Retrieves PacePals for an event with privacy masking applied.
   */
  async getPacePals(eventId: string): Promise<PacePal[]> {
    try {
      const res = await ApiClient.request<{ pacePals: PacePal[] }>(
        `/api/v1/tickets/pacepals/${eventId}`
      );
      if (res?.pacePals) return res.pacePals;
    } catch {
      // Offline fallback
    }
    return [];
  },

  async markCheckedIn(ticketId: string): Promise<Ticket | undefined> {
    const tickets = await this.getTickets();
    const index = tickets.findIndex(t => t.id === ticketId);
    if (index === -1) return undefined;

    tickets[index] = {
      ...tickets[index],
      status: 'checked_in',
      checkedInAt: new Date().toISOString(),
    };
    await storage.setItem(STORAGE_KEYS.TICKETS, tickets);
    return tickets[index];
  },

  async markWaiverSigned(ticketId: string, waiverVersion: string): Promise<Ticket | undefined> {
    const tickets = await this.getTickets();
    const index = tickets.findIndex(t => t.id === ticketId);
    if (index === -1) return undefined;

    tickets[index] = {
      ...tickets[index],
      waiverSigned: true,
      waiverSignedAt: new Date().toISOString(),
      waiverVersion,
    };
    await storage.setItem(STORAGE_KEYS.TICKETS, tickets);
    return tickets[index];
  },

  async cancelTicket(ticketId: string, reason?: string): Promise<Ticket | undefined> {
    let serverTicket: Ticket | undefined;
    try {
      const res = await ApiClient.request<{ ticket: Ticket }>(`/api/v1/tickets/${ticketId}/cancel`, {
        method: 'POST',
        body: JSON.stringify(reason ? { reason } : {}),
      });
      serverTicket = res?.ticket;
    } catch (e) {
      console.log('[TICKETS] Cancel ticket notice:', e);
    }

    const tickets = await storage.getItem<Ticket[]>(STORAGE_KEYS.TICKETS, []);
    const updated = tickets.map((t) =>
      t.id === ticketId
        ? serverTicket || { ...t, status: 'past' as const }
        : t
    );
    await storage.setItem(STORAGE_KEYS.TICKETS, updated);
    return serverTicket || updated.find((t) => t.id === ticketId);
  },

  async transferTicket(ticketId: string, name: string, phone: string): Promise<Ticket | undefined> {
    let serverTicket: Ticket | undefined;
    try {
      const res = await ApiClient.request<{ ticket: Ticket }>(`/api/v1/tickets/${ticketId}/transfer`, {
        method: 'POST',
        body: JSON.stringify({ name, phone }),
      });
      serverTicket = res?.ticket;
    } catch (e) {
      console.log('[TICKETS] Transfer ticket notice:', e);
    }

    const tickets = await storage.getItem<Ticket[]>(STORAGE_KEYS.TICKETS, []);
    const updated = tickets.map((t) =>
      t.id === ticketId
        ? serverTicket || { ...t, userName: name, userPhone: phone }
        : t
    );
    await storage.setItem(STORAGE_KEYS.TICKETS, updated);
    return serverTicket || updated.find((t) => t.id === ticketId);
  },

  async updateTicketPace(ticketId: string, selectedLevel: string): Promise<Ticket | undefined> {
    let serverTicket: Ticket | undefined;
    try {
      const res = await ApiClient.request<{ ticket: Ticket }>(`/api/v1/tickets/${ticketId}/pace`, {
        method: 'PATCH',
        body: JSON.stringify({ selectedLevel }),
      });
      serverTicket = res?.ticket;
    } catch (e) {
      console.log('[TICKETS] Update pace notice:', e);
    }

    const tickets = await storage.getItem<Ticket[]>(STORAGE_KEYS.TICKETS, []);
    const updated = tickets.map((t) =>
      t.id === ticketId
        ? serverTicket || { ...t, selectedLevel }
        : t
    );
    await storage.setItem(STORAGE_KEYS.TICKETS, updated);
    return serverTicket || updated.find((t) => t.id === ticketId);
  },

  async getGroupSeats(ticketId: string): Promise<{
    ticketId: string;
    totalSeats: number;
    ticketTypeName: string;
    seats: Array<{
      seatNumber: number;
      guestName: string;
      guestPhone?: string;
      status: 'open' | 'invited' | 'claimed';
      inviteLink?: string;
    }>;
  } | null> {
    try {
      return await ApiClient.request(`/api/v1/tickets/${ticketId}/seats`);
    } catch {
      return null;
    }
  },

  async inviteGroupSeat(
    ticketId: string,
    seatNumber: number,
    name: string,
    phone: string
  ): Promise<{ seats: any[]; inviteLink: string } | null> {
    try {
      return await ApiClient.request(`/api/v1/tickets/${ticketId}/seats/invite`, {
        method: 'POST',
        body: JSON.stringify({ seatNumber, name, phone }),
      });
    } catch {
      return null;
    }
  },

  async updateGroupSeatStatus(
    ticketId: string,
    seatNumber: number,
    status: 'open' | 'invited' | 'claimed',
    guestName?: string
  ): Promise<any[] | null> {
    try {
      const res = await ApiClient.request<{ seats: any[] }>(`/api/v1/tickets/${ticketId}/seats/${seatNumber}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, guestName }),
      });
      return res?.seats || null;
    } catch {
      return null;
    }
  },
};
