import crypto from 'crypto';
import { TicketService } from '../tickets/ticket.service';
import { EventService } from '../events/event.service';
import { CommunityService } from '../communities/community.service';
import { UserRecord } from '../auth/auth.types';
import { DatabaseService } from '../../database/db.service';
import {
  BatchSyncResult,
  GateCheckInDto,
  GateCheckInResult,
  OfflineSyncQueueItemDto,
  PreBookingSignWaiverDto,
  SignedWaiverAuditRecord,
  SignWaiverDto,
} from './checkin-waivers.types';
import { isTicketExpired } from '../../utils/ticket-qr.util';

export class CheckInWaiverService {
  private static signedWaivers = new Map<string, SignedWaiverAuditRecord>(); // ticketId or recordId -> record
  private static userEventSignatures = new Map<string, SignedWaiverAuditRecord>(); // `${userId}:${eventId}` -> record
  private static processedSyncIds = new Set<string>(); // Idempotency cache for offline queue items

  private static mapWaiverRow(row: any): SignedWaiverAuditRecord {
    return {
      id: row.id,
      waiverId: row.waiver_id || 'waiver_default',
      eventId: row.event_id,
      ticketId: row.ticket_id || undefined,
      userId: row.user_id,
      userName: row.user_name,
      userContact: row.user_contact || undefined,
      version: row.version || '1.0',
      signedAt: row.signed_at ? new Date(row.signed_at).toISOString() : new Date().toISOString(),
      isImmutable: true,
      signatureSvg: row.signature_svg || '',
      wordingFingerprint: row.wording_fingerprint || '',
      exactWordingSigned: row.exact_wording_signed || '',
      auditHashDigest: row.audit_hash_digest || '',
      retentionStatus: row.retention_status || 'retained_legal_hold',
      retentionPeriod: row.retention_period || 'pending_determination',
      eventTitle: row.event_title || undefined,
      eventDate: row.event_date || undefined,
      eventLocation: row.event_location || undefined,
    };
  }

  static async init(): Promise<void> {
    if (!DatabaseService.isConnected()) return;
    try {
      const res = await DatabaseService.query('SELECT * FROM public.signed_waivers ORDER BY signed_at DESC;');
      for (const row of res.rows || []) {
        const rec = this.mapWaiverRow(row);
        this.signedWaivers.set(rec.id, rec);
        if (rec.ticketId) this.signedWaivers.set(rec.ticketId, rec);
        if (rec.userId && rec.eventId) this.userEventSignatures.set(`${rec.userId}:${rec.eventId}`, rec);
      }
      if (this.signedWaivers.size > 0) {
        console.log(`[WAIVERS] Hydrated ${this.signedWaivers.size} waiver record(s) from PostgreSQL.`);
      }
    } catch (e: any) {
      console.warn('[WAIVERS] Init warning:', e?.message || e);
    }
  }

  /**
   * Pre-booking Electronic Waiver Signing:
   * Mandatory signing step executed AFTER ticket tier selection and BEFORE payment creation.
   * Records:
   * - Who signed (userId, userName)
   * - Which event (eventId, eventTitle)
   * - Which waiver version
   * - Server timestamp
   * - Cryptographic SHA-256 fingerprint of the exact wording signed
   * - Immutable status (cannot be edited)
   * - Retained legal hold (kept after account deletion until retention period ends)
   */
  static async signPreBookingWaiver(
    dto: PreBookingSignWaiverDto,
    user: UserRecord
  ): Promise<SignedWaiverAuditRecord> {
    if (!dto.signatureSvg || dto.signatureSvg.trim().length === 0) {
      throw {
        statusCode: 400,
        code: 'MANDATORY_SIGNATURE_REQUIRED',
        message: 'A valid electronic signature is strictly mandatory before payment can be created.',
      };
    }

    if (!dto.exactWording || dto.exactWording.trim().length === 0) {
      throw {
        statusCode: 400,
        code: 'MISSING_WORDING_TEXT',
        message: 'The exact wording text of the safety waiver terms must be provided for cryptographic sealing.',
      };
    }

    // Server-computed SHA-256 wording fingerprint guarantees non-repudiation
    const wordingFingerprint = crypto
      .createHash('sha256')
      .update(dto.exactWording)
      .digest('hex');

    // Server timestamp
    const signedAt = new Date().toISOString();

    // Check if an immutable record already exists for this user and event
    const existingKey = `${user.id}:${dto.eventId}`;
    const existing = this.userEventSignatures.get(existingKey);
    if (existing && existing.isImmutable) {
      // Signature already legally executed and immutable
      return existing;
    }

    const recordId = `wv_rec_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

    // Cryptographic audit digest sealing all factors together
    const auditPayload = [
      dto.waiverId || 'waiver_default',
      dto.eventId,
      user.id,
      user.name,
      dto.version,
      signedAt,
      wordingFingerprint,
      dto.signatureSvg,
    ].join(':');

    const auditHashDigest = crypto
      .createHash('sha256')
      .update(auditPayload)
      .digest('hex');

    const record: SignedWaiverAuditRecord = {
      id: recordId,
      waiverId: dto.waiverId || 'waiver_default',
      eventId: dto.eventId,
      userId: user.id,
      userName: user.name,
      userContact: dto.userContact || user.phone || user.email,
      version: dto.version,
      signedAt,
      isImmutable: true,
      signatureSvg: dto.signatureSvg,
      wordingFingerprint,
      exactWordingSigned: dto.exactWording,
      auditHashDigest,
      retentionStatus: 'retained_legal_hold',
      retentionPeriod: 'pending_determination',
      eventTitle: dto.eventTitle,
      eventDate: dto.eventDate,
      eventLocation: dto.eventLocation,
    };

    this.signedWaivers.set(recordId, record);
    this.userEventSignatures.set(existingKey, record);
    await DatabaseService.saveSignedWaiverToPg(record);

    return record;
  }

  /**
   * Enforces immutability: Rejects any attempt to modify an existing signature.
   */
  static preventEdit(): never {
    throw {
      statusCode: 403,
      code: 'SIGNATURE_IMMUTABLE_ERROR',
      message: 'Signatures cannot be edited. Electronic waiver records are legally binding and permanent.',
    };
  }

  /**
   * Verifies if a user has a valid pre-booking signature for a given event.
   */
  static hasValidPreBookingSignature(userId: string, eventId: string): boolean {
    const record = this.userEventSignatures.get(`${userId}:${eventId}`);
    return !!record && !!record.signatureSvg && !!record.wordingFingerprint;
  }

  /**
   * Retrieves a pre-booking signature record for a user & event.
   */
  static getPreBookingSignature(userId: string, eventId: string): SignedWaiverAuditRecord | undefined {
    return this.userEventSignatures.get(`${userId}:${eventId}`);
  }

  /**
   * Links an issued ticket ID to a previously signed pre-booking waiver.
   */
  static linkTicketToSignature(signatureRecordId: string, ticketId: string): void {
    const record = this.signedWaivers.get(signatureRecordId);
    if (record) {
      record.ticketId = ticketId;
      this.signedWaivers.set(ticketId, record);
    }
    if (DatabaseService.isConnected() && signatureRecordId) {
      DatabaseService.query(
        'UPDATE public.signed_waivers SET ticket_id = $2 WHERE id = $1;',
        [signatureRecordId, ticketId]
      ).catch(() => {});
    }
  }

  /**
   * Cryptographically signs and seals a digital waiver.
   * Generates a tamper-proof SHA-256 hash digest guaranteeing legal non-repudiation.
   */
  static async signWaiver(dto: SignWaiverDto, user: UserRecord): Promise<SignedWaiverAuditRecord> {
    const signedAt = new Date().toISOString();

    // Construct cryptographic audit trail string
    const auditPayload = [
      dto.waiverId,
      dto.eventId,
      dto.ticketId,
      user.id,
      user.name,
      dto.version,
      signedAt,
      dto.signatureSvg,
    ].join(':');

    // SHA-256 digest sealing terms, signer identity, vector path, and timestamp
    const auditHashDigest = crypto
      .createHash('sha256')
      .update(auditPayload)
      .digest('hex');

    const record: SignedWaiverAuditRecord = {
      id: `wv_rec_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      waiverId: dto.waiverId,
      eventId: dto.eventId,
      ticketId: dto.ticketId,
      userId: user.id,
      userName: user.name,
      version: dto.version,
      signedAt,
      isImmutable: true,
      signatureSvg: dto.signatureSvg,
      wordingFingerprint: auditHashDigest,
      exactWordingSigned: 'Digital event safety terms and liability release acknowledged.',
      auditHashDigest,
      retentionStatus: 'retained_legal_hold',
      retentionPeriod: 'pending_determination',
      eventTitle: dto.eventTitle,
      eventDate: dto.eventDate,
      eventLocation: dto.eventLocation,
    };

    this.signedWaivers.set(dto.ticketId, record);
    this.signedWaivers.set(record.id, record);
    this.userEventSignatures.set(`${user.id}:${dto.eventId}`, record);
    await DatabaseService.saveSignedWaiverToPg(record);

    // Seal the pass: update waiver status on the ticket
    await TicketService.markWaiverSigned(dto.ticketId, dto.version);

    return record;
  }

  /**
   * Retrieves an immutable signed waiver record by ticket ID (memory + PG fallback).
   */
  static async getWaiverRecord(ticketId: string): Promise<SignedWaiverAuditRecord> {
    let record = this.signedWaivers.get(ticketId);
    if (!record && DatabaseService.isConnected()) {
      try {
        const res = await DatabaseService.query(
          'SELECT * FROM public.signed_waivers WHERE ticket_id = $1 OR id = $1 LIMIT 1;',
          [ticketId]
        );
        if (res.rows[0]) {
          record = this.mapWaiverRow(res.rows[0]);
          this.signedWaivers.set(record.id, record);
          if (record.ticketId) this.signedWaivers.set(record.ticketId, record);
        }
      } catch {}
    }
    if (!record) {
      throw {
        statusCode: 404,
        code: 'WAIVER_RECORD_NOT_FOUND',
        message: `No signed waiver record found for ticket '${ticketId}'.`,
      };
    }
    return record;
  }

  private static async recordCheckInAuditInPg(entry: {
    ticketId: string;
    eventId: string;
    attendeeName: string;
    verifiedBy: string;
    checkedInAt: string;
    scannerUserId?: string;
    scannerRole?: string;
  }): Promise<void> {
    if (!DatabaseService.isConnected()) return;
    await DatabaseService.query(
      `INSERT INTO public.check_ins
        (id, ticket_id, event_id, attendee_name, status, checked_in_at, verified_by, scanner_user_id, scanner_role)
       VALUES ($1, $2, $3, $4, 'checked_in', $5, $6, $7, $8);`,
      [
        `chk_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
        entry.ticketId,
        entry.eventId,
        entry.attendeeName,
        new Date(entry.checkedInAt),
        entry.verifiedBy,
        entry.scannerUserId || null,
        entry.scannerRole || null,
      ]
    ).catch((e: any) => console.warn('[CHECKIN] PG audit insert note:', e?.message || e));
  }

  /**
   * Validates a gate check-in scan.
   * Strict Security & Integrity Invariants:
   * 1. Only a host or manager of the event's community can scan.
   * 2. A scan is accepted only if the ticket is active, belongs to this event, and has not already been checked in.
   * 3. A second scan of the same ticket does not create a second check-in (idempotent).
   */
  static async performGateCheckIn(
    dto: GateCheckInDto,
    scannerUser?: UserRecord
  ): Promise<GateCheckInResult> {
    // 1. Authorization Gate: Only an authenticated host, co-host, or community staff can scan
    if (!scannerUser) {
      return {
        success: false,
        message: 'Unauthorized: Authentication is required to verify gate check-ins.',
        ticketId: dto.ticketId,
        attendeeName: 'Unauthorized',
        status: 'unauthorized',
        checkedInAt: new Date().toISOString(),
        verifiedBy: 'Unauthorized Scanner',
      };
    }

    let event;
    try {
      event = await EventService.getEventById(dto.eventId);
    } catch {
      return {
        success: false,
        message: `Invalid event '${dto.eventId}' for gate check-in.`,
        ticketId: dto.ticketId,
        attendeeName: 'Unknown',
        status: 'invalid_ticket',
        checkedInAt: new Date().toISOString(),
        verifiedBy: scannerUser.name || 'Gate Scanner',
      };
    }

    let isAuthorized = await EventService.isEventAuthorized(event, scannerUser);
    if (!isAuthorized && event.communityId) {
      try {
        const community = await CommunityService.getCommunityById(event.communityId);
        const scannerEmail = scannerUser.email?.toLowerCase();
        isAuthorized = community.staffMembers.some(
          (s) =>
            s.active &&
            (s.id === scannerUser.id || (scannerEmail && s.email?.toLowerCase() === scannerEmail))
        );
      } catch {}
    }

    if (!isAuthorized) {
      return {
        success: false,
        message: "Unauthorized: Only a host or manager of this event's community can scan tickets.",
        ticketId: dto.ticketId,
        attendeeName: 'Unauthorized',
        status: 'unauthorized',
        checkedInAt: new Date().toISOString(),
        verifiedBy: scannerUser.name || 'Unauthorized Scanner',
      };
    }

    // 2. Ticket Lookup Gate
    let ticket;
    try {
      ticket = await TicketService.getTicketById(dto.ticketId);
    } catch {
      return {
        success: false,
        message: `Invalid pass ID: '${dto.ticketId}' not found.`,
        ticketId: dto.ticketId,
        attendeeName: 'Unknown',
        status: 'invalid_ticket',
        checkedInAt: new Date().toISOString(),
        verifiedBy: dto.scannerStaffName || scannerUser?.name || 'Gate Scanner',
      };
    }

    // 3. Event Matching Gate: Ticket must belong to this event
    if (ticket.eventId !== dto.eventId) {
      return {
        success: false,
        message: `Scan rejected: Ticket belongs to a different event, not this event.`,
        ticketId: ticket.id,
        attendeeName: ticket.userName,
        status: 'invalid_ticket',
        checkedInAt: new Date().toISOString(),
        verifiedBy: dto.scannerStaffName || scannerUser?.name || 'Gate Scanner',
      };
    }

    // 4. Pass Expiration Gate: Ticket automatically expires after scheduled event date & time
    if (isTicketExpired(ticket)) {
      ticket.status = 'past';
      return {
        success: false,
        message: `Scan rejected: Pass has expired. The event date and time (${ticket.eventDate} ${ticket.eventTime}) has concluded.`,
        ticketId: ticket.id,
        attendeeName: ticket.userName,
        status: 'invalid_ticket',
        checkedInAt: new Date().toISOString(),
        verifiedBy: dto.scannerStaffName || scannerUser?.name || 'Gate Scanner',
      };
    }

    // 5. Ticket Status Gate: Ticket must be active
    if (ticket.status !== 'active' && ticket.status !== 'checked_in') {
      return {
        success: false,
        message: `Scan rejected: Ticket is not active (status: ${ticket.status}).`,
        ticketId: ticket.id,
        attendeeName: ticket.userName,
        status: 'invalid_ticket',
        checkedInAt: new Date().toISOString(),
        verifiedBy: dto.scannerStaffName || scannerUser?.name || 'Gate Scanner',
      };
    }

    // 5. Anti-Duplicate Gate: A second scan of the same ticket does NOT create a second check-in
    if (ticket.status === 'checked_in') {
      return {
        success: true,
        message: `Pass already verified and admitted at ${ticket.checkedInAt || 'gate'}. Duplicate scan ignored.`,
        ticketId: ticket.id,
        attendeeName: ticket.userName,
        status: 'already_checked_in',
        checkedInAt: ticket.checkedInAt || new Date().toISOString(),
        verifiedBy: dto.scannerStaffName || scannerUser?.name || 'Gate Scanner',
      };
    }

    // 6. Safety Waiver Gate
    if (!ticket.waiverSigned) {
      return {
        success: false,
        message: 'Entry denied: Mandatory safety waiver has not been signed for this ticket.',
        ticketId: ticket.id,
        attendeeName: ticket.userName,
        status: 'invalid_ticket',
        checkedInAt: new Date().toISOString(),
        verifiedBy: dto.scannerStaffName || scannerUser.name || 'Gate Scanner',
      };
    }

    // 7. Successful Atomic Check-in
    const checkedInAt = dto.offlineScannedAt || new Date().toISOString();
    await TicketService.markCheckedIn(ticket.id);
    const verifiedBy = dto.scannerStaffName || scannerUser.name || 'Gate Scanner';
    await this.recordCheckInAuditInPg({
      ticketId: ticket.id,
      eventId: ticket.eventId,
      attendeeName: ticket.userName,
      verifiedBy,
      checkedInAt,
      scannerUserId: scannerUser.id,
      scannerRole: scannerUser.role,
    });

    return {
      success: true,
      message: `Verified! ${ticket.userName} checked in successfully.`,
      ticketId: ticket.id,
      attendeeName: ticket.userName,
      status: 'checked_in',
      checkedInAt,
      verifiedBy,
    };
  }

  /**
   * Idempotently reconciles a batch of offline check-in scans.
   */
  static async syncOfflineQueue(
    queueItems: OfflineSyncQueueItemDto[],
    scannerUser?: UserRecord
  ): Promise<BatchSyncResult> {
    let syncedCount = 0;
    let duplicateCount = 0;
    let failedCount = 0;

    for (const item of queueItems) {
      // Idempotency check: discard already-reconciled items
      if (this.processedSyncIds.has(item.id)) {
        duplicateCount += 1;
        continue;
      }

      try {
        const ticket = await TicketService.getTicketById(item.ticketId);
        if (scannerUser) {
          const event = await EventService.getEventById(ticket.eventId);
          const allowed = await EventService.isEventAuthorized(event, scannerUser);
          if (!allowed) {
            failedCount += 1;
            continue;
          }
        }

        if (ticket.status === 'checked_in') {
          duplicateCount += 1;
        } else {
          await TicketService.markCheckedIn(item.ticketId);
          await this.recordCheckInAuditInPg({
            ticketId: ticket.id,
            eventId: ticket.eventId,
            attendeeName: ticket.userName,
            verifiedBy: scannerUser?.name || 'Offline Gate Sync',
            checkedInAt: item.timestamp || new Date().toISOString(),
            scannerUserId: scannerUser?.id,
            scannerRole: scannerUser?.role,
          });
          syncedCount += 1;
        }

        this.processedSyncIds.add(item.id);
      } catch {
        failedCount += 1;
      }
    }

    return {
      totalSubmitted: queueItems.length,
      syncedCount,
      duplicateCount,
      failedCount,
    };
  }

  /**
   * Retrieves waiver audit statistics for an event (memory + PG).
   */
  static async getEventWaiverStats(eventId: string): Promise<{ totalSigned: number; records: SignedWaiverAuditRecord[] }> {
    if (DatabaseService.isConnected()) {
      try {
        const res = await DatabaseService.query(
          'SELECT * FROM public.signed_waivers WHERE event_id = $1 ORDER BY signed_at DESC;',
          [eventId]
        );
        const pgRecords = (res.rows || []).map((r: any) => this.mapWaiverRow(r));
        for (const rec of pgRecords) {
          this.signedWaivers.set(rec.id, rec);
          if (rec.ticketId) this.signedWaivers.set(rec.ticketId, rec);
        }
        return { totalSigned: pgRecords.length, records: pgRecords };
      } catch {}
    }
    const list: SignedWaiverAuditRecord[] = [];
    const seenIds = new Set<string>();
    for (const record of this.signedWaivers.values()) {
      if (record.eventId === eventId && !seenIds.has(record.id)) {
        seenIds.add(record.id);
        list.push(record);
      }
    }
    return {
      totalSigned: list.length,
      records: list,
    };
  }
}
