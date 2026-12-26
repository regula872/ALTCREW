import crypto from 'crypto';
import { ENV } from '../../config/env.config';
import { EventService } from '../events/event.service';
import { UserRecord } from '../auth/auth.types';
import {
  AssignPacePalDto,
  BookTicketDto,
  PacePalRecord,
  TicketGuestSeatRecord,
  TicketRecord,
} from './ticket.types';
import { WhatsAppBackendService } from './whatsapp.service';
import { PushNotificationService } from '../notifications/push.service';
import { DatabaseService } from '../../database/db.service';
import {
  extractDateParts,
  generateSafeTicketQrPayload,
  getRegistrationCloseTime,
  isTicketExpired,
  parseEventEndDateTime,
  parseTimeParts,
} from '../../utils/ticket-qr.util';

export class TicketService {
  private static tickets = new Map<string, TicketRecord>();
  private static pacePals = new Map<string, PacePalRecord[]>(); // eventId -> pace groups
  private static checkInLocks = new Map<string, Promise<TicketRecord>>();
  private static bookingLocks = new Map<string, Promise<void>>();

  /**
   * Serializes booking mutations per event so concurrent requests cannot race past capacity checks.
   */
  private static withEventBookingLock<T>(eventId: string, fn: () => Promise<T>): Promise<T> {
    const key = eventId || '__default__';
    const prev = this.bookingLocks.get(key) ?? Promise.resolve();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const chained = prev.then(() => gate);
    this.bookingLocks.set(key, chained);

    return prev.then(fn).finally(() => {
      release();
      if (this.bookingLocks.get(key) === chained) {
        this.bookingLocks.delete(key);
      }
    });
  }

  static {
    this.seedDefaultPacePals();
    this.seedDefaultTickets();
  }

  static async init(): Promise<void> {
    try {
      const persisted = await DatabaseService.getCollection<TicketRecord>('tickets', []);
      for (const t of persisted) {
        this.tickets.set(t.id, t);
      }
      if (this.tickets.size > 0) {
        console.log(`[TICKETS] Loaded ${this.tickets.size} ticket(s) from persistence.`);
      }
    } catch (err) {
      console.warn('[TICKETS] Failed to load persisted tickets:', err);
    }
  }

  static getTicketByOrderId(orderId: string): TicketRecord | undefined {
    for (const ticket of this.tickets.values()) {
      if (ticket.orderId === orderId) {
        return ticket;
      }
    }
    return undefined;
  }

  static getActiveTicketForUserEvent(userId: string, eventId: string): TicketRecord | undefined {
    if (!userId || !eventId) return undefined;
    for (const ticket of this.tickets.values()) {
      if (ticket.userId !== userId || ticket.eventId !== eventId) continue;
      if (ticket.status === 'cancelled' || ticket.status === 'past') continue;
      if (isTicketExpired(ticket)) {
        ticket.status = 'past';
        continue;
      }
      return ticket;
    }
    return undefined;
  }

  static getActiveTicketCountForUserEvent(userId: string, eventId: string): number {
    if (!userId || !eventId) return 0;
    let totalSeats = 0;
    for (const ticket of this.tickets.values()) {
      if (ticket.userId !== userId || ticket.eventId !== eventId) continue;
      if (ticket.status === 'cancelled' || ticket.status === 'past') continue;
      if (isTicketExpired(ticket)) {
        ticket.status = 'past';
        continue;
      }
      totalSeats += Math.max(1, Number(ticket.seats) || 1);
    }
    return totalSeats;
  }

  static cacheTicket(ticket: TicketRecord): void {
    this.tickets.set(ticket.id, ticket);
  }

  /**
   * Generates a tamper-proof HMAC-SHA256 signature for a ticket QR code.
   */
  static generateQrSignature(qrPayload: string): string {
    return crypto
      .createHmac('sha256', ENV.JWT.ACCESS_SECRET)
      .update(qrPayload)
      .digest('hex');
  }

  /**
   * Verifies an HMAC-SHA256 ticket signature to prevent counterfeit gate scans.
   */
  static verifyQrSignature(qrPayload: string, signature: string): boolean {
    const expected = this.generateQrSignature(qrPayload);
    const bufA = Buffer.from(signature, 'utf8');
    const bufB = Buffer.from(expected, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }

  /**
   * Books and issues an event ticket pass.
   * Enforces capacity boundaries, constructs safe individual non-confidential QR code,
   * and sets expiration based on event date and time.
   */
  static async bookTicket(
    dto: BookTicketDto,
    user: UserRecord,
    options?: { requirePaymentForPaid?: boolean }
  ): Promise<TicketRecord> {
    return await this.withEventBookingLock(dto.eventId, async () => {
    if (dto.orderId) {
      const existingTicket = this.getTicketByOrderId(dto.orderId);
      if (existingTicket) return existingTicket;
    }
    const userPreviousSeats = this.getActiveTicketCountForUserEvent(user.id, dto.eventId);
    let event: any;
    try {
      event = await EventService.getEventById(dto.eventId);
    } catch {
      if (DatabaseService.isConnected()) {
        try {
          const pgRow = await DatabaseService.query('SELECT * FROM public.app_events WHERE id = $1 LIMIT 1', [dto.eventId]);
          if (pgRow.rows[0]) event = pgRow.rows[0];
        } catch {}
      }
      if (!event) {
        throw {
          statusCode: 404,
          code: 'EVENT_NOT_FOUND',
          message: `Event '${dto.eventId}' was not found.`,
        };
      }
    }

    // Optional pre-booking signature capture (non-blocking)
    let signatureRecordId = dto.signatureRecordId || `wv_rec_${Date.now()}`;
    let waiverFingerprint = dto.waiverFingerprint || '';
    let waiverVersion = dto.waiverVersion || event.waiver?.version || '3.0';

    try {
      const { CheckInWaiverService } = require('../checkin-waivers/checkin-waivers.service');
      const waiverRec = CheckInWaiverService.getPreBookingSignature(user.id, event.id);
      if (waiverRec) {
        signatureRecordId = waiverRec.id;
        waiverFingerprint = waiverRec.wordingFingerprint || waiverFingerprint;
        waiverVersion = waiverRec.version || waiverVersion;
      }
    } catch {
      // Waiver module optional
    }

    // 1. Status, Late-Registration Grace Window & Capacity Check
    if (event.status === 'cancelled' || event.status === 'completed') {
      throw {
        statusCode: 400,
        code: 'EVENT_NOT_OPEN',
        message: 'Registration is closed for this event.',
      };
    }
    const closeTime = getRegistrationCloseTime(event);
    if (closeTime && Date.now() > closeTime.getTime()) {
      throw {
        statusCode: 400,
        code: 'REGISTRATION_CLOSED',
        message: 'Registration closed 20 minutes after the event started.',
      };
    }
    if (event.capacity && event.attendeeCount >= event.capacity) {
      throw {
        statusCode: 400,
        code: 'EVENT_SOLD_OUT',
        message: 'This event has reached its maximum athlete capacity.',
      };
    }

    const tier =
      event.ticketTypes?.find((t: any) => t.id === dto.ticketTypeId) ||
      event.ticketTypes?.find((t: any) => (t.name || '').toLowerCase() === (dto.ticketTypeId || '').toLowerCase()) ||
      event.ticketTypes?.[0];
    if (!tier) {
      throw {
        statusCode: 404,
        code: 'TIER_NOT_FOUND',
        message: `Ticket tier '${dto.ticketTypeId}' does not exist for this event.`,
      };
    }

    // 2. Compute ticket pricing & verify remaining capacity/inventory before persistence
    const MAX_SEATS_PER_USER = 10;
    const seats = Math.max(1, Number(dto.seats) || 1);
    if (userPreviousSeats + seats > MAX_SEATS_PER_USER) {
      const allowedRemaining = Math.max(0, MAX_SEATS_PER_USER - userPreviousSeats);
      throw {
        statusCode: 400,
        code: 'MAX_TICKETS_PER_USER_EXCEEDED',
        message:
          allowedRemaining === 0
            ? `You have already reached the maximum limit of ${MAX_SEATS_PER_USER} people for this event.`
            : `One user can book for a maximum of ${MAX_SEATS_PER_USER} people. You can book ${allowedRemaining} more spot(s).`,
      };
    }
    const unitPrice = Number(tier.price) || 0;
    const authoritativePrice = EventService.computeBulkDiscountTotal(
      unitPrice,
      seats,
      event.bulkDiscounts
    ).finalTotal;

    if (options?.requirePaymentForPaid && authoritativePrice > 0 && !dto.paymentId && !dto.orderId) {
      throw {
        statusCode: 402,
        code: 'PAYMENT_REQUIRED',
        message: 'Paid tickets must be backed by a verified payment order.',
      };
    }

    const committedSeats = Math.max(event.attendeeCount || 0, userPreviousSeats);
    if (event.capacity && committedSeats + seats > event.capacity) {
      const remaining = Math.max(0, event.capacity - committedSeats);
      throw {
        statusCode: 400,
        code: 'INSUFFICIENT_CAPACITY',
        message: `Only ${remaining} spot(s) remaining for this event.`,
      };
    }

    if (tier.availableQuantity < seats) {
      throw {
        statusCode: 400,
        code: 'TIER_EXHAUSTED',
        message: `The '${tier.name}' pass does not have enough spots remaining.`,
      };
    }

    // 3. Generate unique individual ticket identifier
    const ticketId = `ALT-TK-${crypto.randomUUID()}`;

    // 4. Construct SAFE, NON-CONFIDENTIAL QR payload with date/time expiration
    // Contains strictly public event & pass verification tokens, NEVER secrets or passwords.
    const { qrString, signature: qrSignature, expiresAt } = generateSafeTicketQrPayload({
      ticketId,
      eventId: event.id,
      userId: user.id,
      eventTitle: event.title,
      locationCity: event.locationCity,
      eventDate: event.date,
      eventTime: event.time,
      duration: (event as any).duration || '3 HR',
      ticketTypeName: tier.name,
    });

    const ticket: TicketRecord = {
      id: ticketId,
      eventId: event.id,
      userId: user.id,
      userName: user.name,
      userPhone: user.phone || dto.userPhone || '',
      eventTitle: event.title,
      eventDate: event.date,
      eventDateDisplay: event.dateDisplay,
      eventTime: event.time,
      duration: (event as any).duration || '3 HR',
      eventLocation: event.meetingPoint,
      eventCoordinates: event.coordinates,
      googleMapsUrl:
        (event as any).googleMapsUrl ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${event.meetingPoint}, ${event.locationCity || ''}`
        )}`,
      eventCoverImage: event.coverImage,
      ticketTypeId: tier.id,
      ticketTypeName: tier.name,
      price: authoritativePrice,
      seats,
      selectedLevel: dto.selectedLevel,
      pacePalId: dto.pacePalId,
      pacePalName: dto.pacePalName,
      nameVisibility: dto.nameVisibility !== undefined ? dto.nameVisibility : user.defaultNameVisibility,
      qrCode: qrString,
      qrSignature,
      purchaseDate: new Date().toISOString(),
      expiresAt,
      status: 'active',
      waiverSigned: true,
      waiverSignedAt: new Date().toISOString(),
      waiverVersion,
      signatureRecordId,
      waiverFingerprint,
      paymentId: dto.paymentId,
      orderId: dto.orderId,
      paymentSignature: dto.paymentSignature,
      paymentStatus: dto.paymentStatus || (tier.price > 0 && dto.paymentId ? 'paid' : (tier.price === 0 ? 'free' : 'pending')),
      questionnaireAnswers: Array.isArray(dto.questionnaireAnswers) ? dto.questionnaireAnswers : [],
      guestSeats: Array.isArray(dto.guestSeats) ? dto.guestSeats : [],
    };

    await DatabaseService.upsert('tickets', ticket);
    this.tickets.set(ticketId, ticket);
    await EventService.applyTicketSeatDelta(event.id, tier.id, seats);

    try {
      const { CheckInWaiverService } = require('../checkin-waivers/checkin-waivers.service');
      CheckInWaiverService.linkTicketToSignature(signatureRecordId, ticketId);
    } catch {}

    // Dispatch native push notification to attendee's device
    PushNotificationService.sendToUser({
      userId: user.id,
      title: 'Spot Reserved! ⚡',
      body: `You are in for ${event.title}. Gate reporting at ${event.time}.`,
      data: { ticketId: ticket.id, eventId: event.id },
    }).catch(() => {});

    // If a pacePal was chosen, register participant with privacy visibility flag
    if (dto.pacePalId) {
      await this.registerPacePalParticipant(
        event.id,
        dto.pacePalId,
        user.id,
        user.name,
        ticket.nameVisibility
      );
    }

    // Automatically trigger WhatsApp ticket pass dispatch to user's registered phone
    WhatsAppBackendService.sendTicketDispatch({
      ticketId: ticket.id,
      recipientPhone: ticket.userPhone || user.phone || '',
      attendeeName: ticket.userName,
      eventTitle: ticket.eventTitle,
      eventDate: ticket.eventDateDisplay || ticket.eventDate,
      eventTime: ticket.eventTime,
      eventLocation: ticket.eventLocation,
      selectedPace: ticket.selectedLevel,
      waiverVersion: ticket.waiverVersion,
    }).catch((err) => console.warn('Background WhatsApp automated dispatch notice:', err));

    return ticket;
    });
  }

  /**
   * Syncs a ticket's displayed event schedule with the authoritative live event in PostgreSQL.
   */
  private static async syncTicketWithLiveEvent(ticket: TicketRecord): Promise<TicketRecord> {
    if (!ticket?.eventId) return ticket;
    try {
      const liveEvent = await EventService.getEventById(ticket.eventId);
      if (liveEvent) {
        ticket.eventTitle = liveEvent.title || ticket.eventTitle;
        ticket.eventDate = liveEvent.date || ticket.eventDate;
        ticket.eventDateDisplay = liveEvent.dateDisplay || liveEvent.date || ticket.eventDateDisplay;
        ticket.eventTime = liveEvent.time || ticket.eventTime;
        ticket.duration = liveEvent.duration || ticket.duration;
        ticket.eventLocation = liveEvent.meetingPoint || liveEvent.locationCity || ticket.eventLocation;
        if (liveEvent.coverImage) {
          ticket.eventCoverImage = liveEvent.coverImage;
        }
      }
    } catch {
      // Keep existing snapshot if the event was deleted or unavailable
    }
    return ticket;
  }

  /**
   * Automatically updates all existing tickets for an event when its date/time/duration changes,
   * refreshes QR payloads & expiration timestamps, persists to PostgreSQL, and notifies users.
   * Never creates duplicate bookings or requires re-registration/payment.
   */
  static async rescheduleEventTickets(event: {
    id: string;
    title: string;
    date: string;
    dateDisplay?: string;
    time: string;
    duration?: string;
    meetingPoint?: string;
    locationCity?: string;
    coverImage?: string;
  }): Promise<number> {
    if (!event?.id) return 0;

    const newExpiresAt = parseEventEndDateTime(
      event.date,
      event.time,
      event.duration
    ).getTime();
    const notifiedUserIds = new Set<string>();
    let updatedCount = 0;

    for (const ticket of this.tickets.values()) {
      if (ticket.eventId !== event.id || ticket.status === 'cancelled') continue;

      ticket.eventTitle = event.title || ticket.eventTitle;
      ticket.eventDate = event.date || ticket.eventDate;
      ticket.eventDateDisplay = event.dateDisplay || event.date || ticket.eventDateDisplay;
      ticket.eventTime = event.time || ticket.eventTime;
      ticket.duration = event.duration || ticket.duration;
      ticket.eventLocation = event.meetingPoint || event.locationCity || ticket.eventLocation;
      if (event.coverImage) {
        ticket.eventCoverImage = event.coverImage;
      }

      const qrPayload = generateSafeTicketQrPayload({
        ticketId: ticket.id,
        eventId: ticket.eventId,
        userId: ticket.userId,
        eventTitle: ticket.eventTitle,
        locationCity: event.locationCity || ticket.eventLocation,
        eventDate: ticket.eventDate,
        eventTime: ticket.eventTime,
        duration: ticket.duration,
        ticketTypeName: ticket.ticketTypeName,
        expiresAt: newExpiresAt,
      });
      ticket.qrCode = qrPayload.qrString;
      ticket.qrSignature = qrPayload.signature;
      ticket.expiresAt = qrPayload.expiresAt;

      if (ticket.status === 'past' && !isTicketExpired(ticket)) {
        ticket.status = 'active';
      }

      this.tickets.set(ticket.id, ticket);
      await DatabaseService.upsert('tickets', ticket).catch((err) => {
        console.warn(`[TICKETS] Reschedule persist warning for ${ticket.id}:`, err);
      });
      updatedCount++;

      if (ticket.userId && !notifiedUserIds.has(ticket.userId)) {
        notifiedUserIds.add(ticket.userId);
        const whenText = `${ticket.eventDateDisplay || ticket.eventDate}${ticket.eventTime ? ` at ${ticket.eventTime}` : ''}`;

        // Save in-app notification in PostgreSQL (works even without an Expo push token)
        try {
          const { notificationService } = require('../notifications/notification.service');
          await notificationService.addNotification({
            userId: ticket.userId,
            title: `Schedule updated: ${ticket.eventTitle}`,
            subtitle: 'Event time changed',
            message: `Your existing ticket is still valid. New time: ${whenText}.`,
            category: 'reminder',
            actionScreen: '12_my_tickets',
            metadata: {
              type: 'event_rescheduled',
              eventId: event.id,
              ticketId: ticket.id,
            },
          });
        } catch (err) {
          console.warn('[TICKETS] In-app reschedule notification warning:', err);
        }

        // Also send Expo push notification if device token is registered
        PushNotificationService.sendToUser({
          userId: ticket.userId,
          title: `Schedule updated: ${ticket.eventTitle}`,
          body: `Your existing ticket is still valid. New time: ${whenText}.`,
          data: {
            type: 'event_rescheduled',
            eventId: event.id,
            ticketId: ticket.id,
          },
        }).catch(() => {});
      }
    }

    return updatedCount;
  }

  /**
   * Retrieves all tickets owned by a specific user.
   * Syncs live event schedule from PostgreSQL and auto-evaluates date & time expiration.
   */
  static async getUserTickets(userId: string): Promise<TicketRecord[]> {
    const userTickets: TicketRecord[] = [];
    for (const t of this.tickets.values()) {
      if (t.userId === userId) {
        await this.syncTicketWithLiveEvent(t);
        const expired = isTicketExpired(t);
        if (expired && t.status !== 'past') {
          t.status = 'past';
        } else if (!expired && t.status === 'past') {
          t.status = 'active';
        }
        userTickets.push(t);
      }
    }
    // Return newest first
    return userTickets.sort(
      (a, b) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime()
    );
  }

  /**
   * Retrieves a single ticket by ID.
   * Syncs live event schedule from PostgreSQL and auto-evaluates date & time expiration.
   */
  static async getTicketById(ticketId: string): Promise<TicketRecord> {
    const ticket = this.tickets.get(ticketId);
    if (!ticket) {
      throw {
        statusCode: 404,
        code: 'TICKET_NOT_FOUND',
        message: `Ticket '${ticketId}' does not exist.`,
      };
    }
    await this.syncTicketWithLiveEvent(ticket);
    const expired = isTicketExpired(ticket);
    if (expired && ticket.status !== 'past') {
      ticket.status = 'past';
    } else if (!expired && ticket.status === 'past') {
      ticket.status = 'active';
    }
    return ticket;
  }

  /**
   * Retrieves all tickets booked for a specific event (for host/gate rosters).
   * Syncs live event schedule from PostgreSQL and auto-evaluates date & time expiration.
   */
  static async getEventTickets(eventId: string): Promise<TicketRecord[]> {
    const list: TicketRecord[] = [];
    for (const t of this.tickets.values()) {
      if (t.eventId === eventId && t.status !== 'cancelled') {
        await this.syncTicketWithLiveEvent(t);
        const expired = isTicketExpired(t);
        if (expired && t.status !== 'past') {
          t.status = 'past';
        } else if (!expired && t.status === 'past') {
          t.status = 'active';
        }
        list.push(t);
      }
    }
    return list;
  }

  /**
   * Retrieves PacePals groups for an event with privacy-masked participant names.
   */
  static async getEventPacePals(eventId: string): Promise<PacePalRecord[]> {
    const groups = this.pacePals.get(eventId) || [];

    // Privacy filter: Mask participants whose nameVisibility is false
    return groups.map(group => ({
      ...group,
      participants: group.participants.map(p => ({
        id: p.id,
        name: p.isVisible ? p.name : 'Athlete (Private)',
        isVisible: p.isVisible,
        avatarUrl: p.isVisible ? p.avatarUrl : undefined,
      })),
    }));
  }

  /**
   * Assigns attendee to a PacePal group.
   */
  static async assignPacePal(dto: AssignPacePalDto, user: UserRecord): Promise<TicketRecord> {
    const ticket = await this.getTicketById(dto.ticketId);

    if (ticket.userId !== user.id) {
      throw {
        statusCode: 403,
        code: 'FORBIDDEN',
        message: 'You cannot modify a ticket you do not own.',
      };
    }

    const eventPacePals = this.pacePals.get(ticket.eventId) || [];
    const targetGroup = eventPacePals.find(p => p.id === dto.pacePalId);

    if (!targetGroup) {
      throw {
        statusCode: 404,
        code: 'PACEPAL_NOT_FOUND',
        message: 'Pace group not found for this event.',
      };
    }

    ticket.pacePalId = targetGroup.id;
    ticket.pacePalName = `${targetGroup.levelName} (${targetGroup.targetPaceOrDescription})`;
    this.tickets.set(ticket.id, ticket);

    await this.registerPacePalParticipant(
      ticket.eventId,
      targetGroup.id,
      user.id,
      user.name,
      ticket.nameVisibility
    );

    return ticket;
  }

  /**
   * Helper: Registers an athlete into a pace pal roster.
   */
  private static async registerPacePalParticipant(
    eventId: string,
    pacePalId: string,
    userId: string,
    userName: string,
    isVisible: boolean
  ): Promise<void> {
    const groups = this.pacePals.get(eventId) || [];
    const group = groups.find(g => g.id === pacePalId);
    if (!group) return;

    // Avoid duplicate entry
    const existingIndex = group.participants.findIndex(p => p.id === userId);
    if (existingIndex >= 0) {
      group.participants[existingIndex] = { id: userId, name: userName, isVisible };
    } else {
      group.participants.push({ id: userId, name: userName, isVisible });
      group.currentParticipantCount = group.participants.length;
    }
  }

  /**
   * Marks a ticket waiver as signed.
   */
  static async markWaiverSigned(ticketId: string, version: string): Promise<TicketRecord> {
    const ticket = await this.getTicketById(ticketId);
    ticket.waiverSigned = true;
    ticket.waiverSignedAt = new Date().toISOString();
    ticket.waiverVersion = version;
    this.tickets.set(ticketId, ticket);
    try {
      await DatabaseService.upsert('tickets', ticket);
    } catch (e) {
      console.error('[DB] markWaiverSigned error:', e);
    }
    return ticket;
  }

  /**
   * Marks a ticket checked in.
   */
  static async markCheckedIn(ticketId: string): Promise<TicketRecord> {
    const existingLock = this.checkInLocks.get(ticketId);
    if (existingLock) return existingLock;
    const checkIn = this.markCheckedInOnce(ticketId);
    this.checkInLocks.set(ticketId, checkIn);
    try {
      return await checkIn;
    } finally {
      this.checkInLocks.delete(ticketId);
    }
  }

  private static async markCheckedInOnce(ticketId: string): Promise<TicketRecord> {
    const ticket = await this.getTicketById(ticketId);
    if (ticket.status === 'cancelled' || ticket.status === 'past') {
      throw {
        statusCode: 400,
        code: 'TICKET_NOT_ELIGIBLE',
        message: 'Only active registered tickets can be checked in.',
      };
    }
    if (ticket.status === 'checked_in') {
      throw {
        statusCode: 409,
        code: 'TICKET_ALREADY_USED',
        message: 'This ticket has already been checked in.',
      };
    }
    ticket.status = 'checked_in';
    ticket.checkedInAt = new Date().toISOString();
    await DatabaseService.upsert('tickets', ticket);
    this.tickets.set(ticketId, ticket);

    if (ticket.userId && !ticket.userId.startsWith('usr_guest_')) {
      try {
        const { notificationService } = require('../notifications/notification.service');
        await notificationService.addNotification({
          userId: ticket.userId,
          title: `Checked in: ${ticket.eventTitle}`,
          subtitle: 'Gate scan confirmed',
          message: `You're checked in for ${ticket.eventTitle}. The Flash Album is open for you now!`,
          category: 'checkin',
          actionScreen: '54_scanned_flash_album',
          metadata: {
            type: 'checkin_completed',
            eventId: ticket.eventId,
            ticketId: ticket.id,
          },
        });
      } catch (err) {
        console.warn('[TICKETS] Check-in in-app notification warning:', err);
      }

      PushNotificationService.sendToUser({
        userId: ticket.userId,
        title: `Checked in: ${ticket.eventTitle}`,
        body: `You're checked in! Your Flash Album is now open.`,
        data: {
          type: 'checkin_completed',
          eventId: ticket.eventId,
          ticketId: ticket.id,
        },
      }).catch(() => {});
    }

    return ticket;
  }

  private static assertTicketOwner(ticket: TicketRecord, actor?: UserRecord): void {
    if (!actor || ticket.userId !== actor.id) {
      throw {
        statusCode: 403,
        code: 'FORBIDDEN',
        message: 'You are not authorized to access or modify this ticket.',
      };
    }
  }

  /**
   * Cancels an athlete's ticket and decrements event attendee count in PostgreSQL.
   */
  static async cancelTicket(ticketId: string, reason?: string, actor?: UserRecord): Promise<TicketRecord> {
    const ticket = await this.getTicketById(ticketId);
    const event = await EventService.getEventById(ticket.eventId).catch(() => null);
    if (actor && ticket.userId !== actor.id && event) {
      await EventService.assertEventAuthorized(event, actor);
    }
    if (ticket.status === 'cancelled') return ticket;

    const seats = Math.max(1, Number(ticket.seats) || 1);
    const policy = String(event?.refundPolicy || '').trim().toLowerCase();
    let refundEligible = ticket.price > 0;

    if (refundEligible) {
      if (
        policy.includes('no refund') ||
        policy.includes('non-refundable') ||
        policy === 'no_refunds'
      ) {
        refundEligible = false;
      } else {
        const cutoffHours =
          policy.includes('3 day') || policy.includes('72 hour')
            ? 72
            : policy.includes('24 hour') || policy.includes('1 day') || policy.includes('day before')
              ? 24
              : null;

        if (cutoffHours !== null && (event?.date || ticket.eventDate)) {
          const { year, month, day } = extractDateParts(event?.date || ticket.eventDate);
          const { hours, minutes } = parseTimeParts(event?.time || ticket.eventTime);
          const eventStartMs = new Date(year, month, day, hours, minutes, 0, 0).getTime();
          if (!Number.isNaN(eventStartMs) && Date.now() > eventStartMs - cutoffHours * 60 * 60 * 1000) {
            refundEligible = false;
          }
        } else if (policy && !policy.includes('full refund')) {
          // Custom host refund policy: hold automatic refund for host review
          refundEligible = false;
        }
      }
    }

    ticket.status = 'cancelled';
    ticket.paymentStatus = refundEligible ? 'refund_initiated' : 'cancelled';
    if (reason) {
      (ticket as any).cancelReason = reason;
    }

    this.tickets.set(ticketId, ticket);
    await DatabaseService.upsert('tickets', ticket);

    try {
      await EventService.applyTicketSeatDelta(ticket.eventId, ticket.ticketTypeId, -seats);
    } catch {}

    return ticket;
  }

  /**
   * Transfers a ticket to another athlete name/phone and persists to PostgreSQL.
   */
  static async transferTicket(
    ticketId: string,
    recipientName: string,
    recipientPhone: string,
    actor?: UserRecord
  ): Promise<TicketRecord> {
    const ticket = await this.getTicketById(ticketId);
    this.assertTicketOwner(ticket, actor);
    const { AuthService } = require('../auth/auth.service');
    const cleanPhone = recipientPhone.replace(/\D/g, '').slice(-10);
    const e164 = cleanPhone.length === 10 ? `+91${cleanPhone}` : recipientPhone;
    const recipientUser = await AuthService.getOrCreateGuestUser(e164, recipientName.trim());

    ticket.userId = recipientUser.id;
    ticket.userName = recipientName.trim();
    ticket.userPhone = e164;

    this.tickets.set(ticketId, ticket);
    await DatabaseService.upsert('tickets', ticket);
    return ticket;
  }

  /**
   * Updates the selected pace group on a ticket and persists to PostgreSQL.
   */
  static async updateTicketPace(ticketId: string, selectedLevel: string, actor?: UserRecord): Promise<TicketRecord> {
    const ticket = await this.getTicketById(ticketId);
    this.assertTicketOwner(ticket, actor);
    ticket.selectedLevel = selectedLevel.trim() || ticket.selectedLevel;
    this.tickets.set(ticketId, ticket);
    await DatabaseService.upsert('tickets', ticket);
    return ticket;
  }

  /**
   * Builds/returns normalized group seats for a multi-seat ticket.
   */
  static async getGroupSeats(ticketId: string, actor?: UserRecord): Promise<{
    ticketId: string;
    totalSeats: number;
    ticketTypeName: string;
    seats: TicketGuestSeatRecord[];
  }> {
    const ticket = await this.getTicketById(ticketId);
    if (actor) {
      this.assertTicketOwner(ticket, actor);
    }
    const totalSeats = Math.max(2, Number(ticket.seats) || 2);
    const savedMap = new Map<number, TicketGuestSeatRecord>();
    for (const s of ticket.guestSeats || []) {
      savedMap.set(Number(s.seatNumber), s);
    }

    const seats: TicketGuestSeatRecord[] = [];
    for (let num = 1; num <= totalSeats; num++) {
      if (num === 1) {
        seats.push({
          seatNumber: 1,
          guestName: ticket.userName || 'You',
          guestPhone: ticket.userPhone,
          status: 'claimed',
        });
        continue;
      }
      const existing = savedMap.get(num);
      seats.push(
        existing || {
          seatNumber: num,
          guestName: '',
          status: 'open',
          inviteLink: `https://altcrew.in/pass/${ticket.id}?seat=${num}`,
        }
      );
    }

    return {
      ticketId: ticket.id,
      totalSeats,
      ticketTypeName: ticket.ticketTypeName || 'Group Ticket',
      seats,
    };
  }

  /**
   * Sends/persists a seat invite for a multi-seat ticket into ticket_invites & tickets.guest_seats.
   */
  static async inviteGroupSeat(
    ticketId: string,
    seatNumber: number,
    guestName: string,
    guestPhone: string,
    inviter: UserRecord
  ): Promise<{ seats: TicketGuestSeatRecord[]; inviteLink: string }> {
    const ticket = await this.getTicketById(ticketId);
    this.assertTicketOwner(ticket, inviter);
    const cleanPhone = (guestPhone || '').replace(/\D/g, '').slice(-10);
    const e164 = cleanPhone.length === 10 ? `+91${cleanPhone}` : (guestPhone || '');
    const inviteLink = `https://altcrew.in/pass/${ticket.id}?seat=${seatNumber}`;

    const seatsData = await this.getGroupSeats(ticketId);
    const nextSeats = seatsData.seats.map((s) =>
      s.seatNumber === seatNumber
        ? {
            ...s,
            guestName: guestName.trim() || `Seat ${seatNumber}`,
            guestPhone: e164 || undefined,
            status: 'invited' as const,
            inviteLink,
            updatedAt: new Date().toISOString(),
          }
        : s
    );

    ticket.guestSeats = nextSeats;
    this.tickets.set(ticket.id, ticket);
    await DatabaseService.upsert('tickets', ticket);

    if (DatabaseService.isConnected()) {
      const claimTokenHash = crypto
        .createHash('sha256')
        .update(`${ticket.id}:${seatNumber}:${e164 || guestName}`)
        .digest('hex');
      await DatabaseService.query(
        `INSERT INTO public.ticket_invites
          (ticket_id, invited_by, invitee_phone_e164, invitee_name, seat_number, claim_token_hash, expires_at, status)
         VALUES ($1, NULL, $2, $3, $4, $5, NOW() + INTERVAL '7 days', 'invited')
         ON CONFLICT (claim_token_hash) DO UPDATE SET
           invitee_name = EXCLUDED.invitee_name,
           invitee_phone_e164 = EXCLUDED.invitee_phone_e164,
           status = 'invited';`,
        [ticket.id, e164 || null, guestName.trim() || null, seatNumber, claimTokenHash]
      ).catch((e: any) => console.warn('[TICKETS] PG ticket_invites insert note:', e.message));
      void inviter;
    }

    return { seats: nextSeats, inviteLink };
  }

  /**
   * Updates claimed/open/invited state on a group ticket seat and persists to PostgreSQL.
   */
  static async updateGroupSeatStatus(
    ticketId: string,
    seatNumber: number,
    status: 'open' | 'invited' | 'claimed',
    guestName?: string,
    actor?: UserRecord
  ): Promise<TicketGuestSeatRecord[]> {
    const ticket = await this.getTicketById(ticketId);
    this.assertTicketOwner(ticket, actor);
    const seatsData = await this.getGroupSeats(ticketId);
    const nextSeats = seatsData.seats.map((s) =>
      s.seatNumber === seatNumber
        ? {
            ...s,
            status,
            guestName: guestName?.trim() || s.guestName || (status === 'claimed' ? `Guest ${seatNumber}` : ''),
            updatedAt: new Date().toISOString(),
          }
        : s
    );
    ticket.guestSeats = nextSeats;
    this.tickets.set(ticket.id, ticket);
    await DatabaseService.upsert('tickets', ticket);

    if (DatabaseService.isConnected() && status === 'claimed') {
      await DatabaseService.query(
        `UPDATE public.ticket_invites SET status = 'claimed', claimed_at = NOW()
         WHERE ticket_id = $1 AND seat_number = $2;`,
        [ticket.id, seatNumber]
      ).catch(() => {});
    }
    return nextSeats;
  }

  // --- Seed Data for PacePals & Tickets ---

  private static seedDefaultPacePals(): void {
    // Zero hardcoded seed pace pals. Pace pals are assigned dynamically to events.
  }

  private static seedDefaultTickets(): void {
    // Zero hardcoded seed tickets. Tickets are booked dynamically by real athletes.
  }
}
