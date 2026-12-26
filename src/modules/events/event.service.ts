import {
  AltEventRecord,
  BulkDiscountRule,
  CreateChatMessageDto,
  CreateEventDto,
  EventChatMessageRecord,
  EventFilterQueryDto,
} from './event.types';
import { UserRecord } from '../auth/auth.types';
import { DatabaseService } from '../../database/db.service';
import { MediaStorageService } from '../albums/media-storage.service';
import { CommunityService } from '../communities/community.service';
import { SmsService } from '../auth/sms.service';
import { getEventStartTime } from '../../utils/ticket-qr.util';

export class EventService {
  private static events = new Map<string, AltEventRecord>();
  private static chats = new Map<string, EventChatMessageRecord[]>(); // eventId -> messages
  private static pendingCreates = new Map<string, Promise<AltEventRecord>>();
  private static initPromise: Promise<void> | null = null;

  static {
    this.seedDefaultEvents();
  }

  /**
   * Calculates the great-circle distance between two GPS coordinates using the Haversine formula.
   */
  static calculateHaversineDistanceKm(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371; // Earth's mean radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return parseFloat((R * c).toFixed(1));
  }

  /**
   * Discovers and searches events.
   * STRICT SECURITY & ETHICS INVARIANT:
   * Always sort events CLOSEST-FIRST. Never sort by advertiser revenue or clickbait algorithms.
   */
  static async getEvents(filters?: EventFilterQueryDto): Promise<AltEventRecord[]> {
    let list = Array.from(this.events.values());

    // 1. Recalculate dynamic distance if user GPS coordinates are provided
    if (filters?.userLat !== undefined && filters?.userLng !== undefined) {
      list = list.map(evt => ({
        ...evt,
        distanceKm: this.calculateHaversineDistanceKm(
          filters.userLat!,
          filters.userLng!,
          evt.coordinates.latitude,
          evt.coordinates.longitude
        ),
      }));
    }

    // 2. Filter by Activity
    if (filters?.activity && filters.activity.toLowerCase() !== 'all') {
      list = list.filter(
        e => e.activity.toLowerCase() === filters.activity?.toLowerCase()
      );
    }

    // 2b. Filter strictly by unique Crew / Community ID
    if (filters?.communityId && filters.communityId.trim()) {
      const targetCommId = filters.communityId.trim();
      list = list.filter(e => e.communityId === targetCommId);
    }

    // 3. Filter by Maximum Distance (bypass when keyword search is active or filter is 999)
    if (filters?.maxDistanceKm && !filters?.search && filters.maxDistanceKm < 999) {
      list = list.filter(e => e.distanceKm <= filters.maxDistanceKm!);
    }

    // 4. Filter by Level
    if (filters?.level && filters.level.toLowerCase() !== 'all') {
      list = list.filter(e =>
        e.levels.some(l => l.name.toLowerCase() === filters.level?.toLowerCase())
      );
    }

    // 5. Filter by Date
    if (filters?.dateFilter && filters.dateFilter !== 'all') {
      const today = new Date().toISOString().split('T')[0];
      const tomorrowDate = new Date();
      tomorrowDate.setDate(tomorrowDate.getDate() + 1);
      const tomorrow = tomorrowDate.toISOString().split('T')[0];

      if (filters.dateFilter === 'today') {
        list = list.filter(e => e.date === today);
      } else if (filters.dateFilter === 'tomorrow') {
        list = list.filter(e => e.date === tomorrow);
      } else if (filters.dateFilter === 'weekend') {
        list = list.filter(e => {
          const day = new Date(e.date).getDay();
          return day === 0 || day === 6; // Sunday or Saturday
        });
      }
    }

    // 6. Filter by City (Supports 'all', 'all cities', 'pan-india' to show all events across states)
    if (
      filters?.city &&
      filters.city.toLowerCase().trim() !== 'all' &&
      filters.city.toLowerCase().trim() !== 'all cities' &&
      filters.city.toLowerCase().trim() !== 'pan-india'
    ) {
      const c = filters.city.toLowerCase().trim();
      list = list.filter(
        e =>
          (e.locationCity && e.locationCity.toLowerCase().includes(c)) ||
          c.includes((e.locationCity || '').toLowerCase()) ||
          (e.meetingPoint && e.meetingPoint.toLowerCase().includes(c))
      );
    }

    // 7. Text Search Filter (Title, Community, Meeting point, City, Activity, Description)
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        e =>
          e.title.toLowerCase().includes(q) ||
          e.communityName.toLowerCase().includes(q) ||
          e.meetingPoint.toLowerCase().includes(q) ||
          e.locationCity.toLowerCase().includes(q) ||
          e.activity.toLowerCase().includes(q) ||
          (e.description && e.description.toLowerCase().includes(q))
      );
    }

    // 8. Enforce Closest-First Sort
    const sorted = list.sort((a, b) => a.distanceKm - b.distanceKm);
    return await Promise.all(sorted.map((evt) => this.resolveEventMedia(evt)));
  }

  private static async persistSponsorLogos(
    eventId: string,
    sponsors?: AltEventRecord['sponsors']
  ): Promise<AltEventRecord['sponsors']> {
    if (!Array.isArray(sponsors)) return sponsors;
    return await Promise.all(
      sponsors.map(async (sp, idx) => {
        const rawLogo = sp.logoUrl || '';
        if (rawLogo && (rawLogo.startsWith('data:image/') || rawLogo.length > 500)) {
          try {
            const saved = await MediaStorageService.savePhoto(
              rawLogo,
              `sponsor_${eventId}_${idx}.jpg`
            );
            return { ...sp, logoUrl: saved.url };
          } catch (e) {
            console.warn('[EVENTS] Sponsor logo store warning:', (e as any)?.message || e);
          }
        }
        return sp;
      })
    );
  }

  private static async resolveEventMedia(evt: AltEventRecord): Promise<AltEventRecord> {
    const [resolvedCover, resolvedAvatar, resolvedSponsors] = await Promise.all([
      evt.coverImage ? MediaStorageService.resolveUrl(evt.coverImage) : Promise.resolve(evt.coverImage),
      evt.hostAvatar ? MediaStorageService.resolveUrl(evt.hostAvatar) : Promise.resolve(evt.hostAvatar),
      Array.isArray(evt.sponsors)
        ? Promise.all(
            evt.sponsors.map(async (sp) => ({
              ...sp,
              logoUrl: sp.logoUrl ? await MediaStorageService.resolveUrl(sp.logoUrl) : sp.logoUrl,
            }))
          )
        : Promise.resolve(evt.sponsors),
    ]);
    return {
      ...evt,
      coverImage: resolvedCover,
      hostAvatar: resolvedAvatar,
      sponsors: resolvedSponsors,
    };
  }

  static async init(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = this.initialize();
    return this.initPromise;
  }

  private static async initialize(): Promise<void> {
    try {
      // Priority 1: Load once from PostgreSQL (source of truth across all devices)
      if (DatabaseService.isConnected()) {
        const pgEvents = await DatabaseService.loadEventsFromPg();
        for (const e of pgEvents) {
          this.events.set(e.id, e);
        }
        if (this.events.size > 0) {
          console.log(`[EVENTS] Loaded ${this.events.size} event(s) from PostgreSQL.`);
          return;
        }
      }

      // Priority 2: Fallback to filesystem cache only when PG is offline or empty
      const persisted = await DatabaseService.getCollection<AltEventRecord>('events', []);
      for (const e of persisted) {
        this.events.set(e.id, e);
      }
      if (this.events.size > 0) {
        console.log(`[EVENTS] Loaded ${this.events.size} event(s) from filesystem cache.`);
        if (DatabaseService.isConnected()) {
          for (const e of persisted) {
            await DatabaseService.saveEventToPg(e);
          }
          console.log(`[EVENTS] Synced ${persisted.length} cached event(s) to PostgreSQL.`);
        }
      }
    } catch (err) {
      console.warn('[EVENTS] Failed to load persisted events:', err);
    }
  }

  /**
   * Retrieves full event details by ID.
   */
  static async getEventById(eventId: string): Promise<AltEventRecord> {
    let event = this.events.get(eventId);
    if (!event) {
      if (DatabaseService.isConnected()) {
        try {
          const pgEvents = await DatabaseService.loadEventsFromPg();
          const match = pgEvents.find((e) => e.id === eventId);
          if (match) {
            this.events.set(match.id, match);
            event = match;
          }
        } catch {}
      }
      if (!event) {
        try {
          const fromDb = await DatabaseService.findById<AltEventRecord>('events', eventId);
          if (fromDb) {
            this.events.set(fromDb.id, fromDb);
            event = fromDb;
          }
        } catch (error) {
          console.error(`[EVENTS] Failed to load event '${eventId}' from persistence:`, error);
        }
      }
    }
    if (!event) {
      throw {
        statusCode: 404,
        code: 'EVENT_NOT_FOUND',
        message: `No event found with id '${eventId}'.`,
      };
    }
    return await this.resolveEventMedia(event);
  }

  /**
   * Atomically adjusts attendeeCount and ticket tier availability on the canonical
   * in-memory event record and persists it to PostgreSQL.
   * Positive seatDelta reserves spots; negative seatDelta releases spots.
   */
  static async applyTicketSeatDelta(
    eventId: string,
    ticketTypeId: string,
    seatDelta: number
  ): Promise<void> {
    if (!this.events.has(eventId)) {
      try {
        await this.getEventById(eventId);
      } catch {
        return;
      }
    }
    const stored = this.events.get(eventId);
    if (!stored) return;

    stored.attendeeCount = Math.max(0, (stored.attendeeCount || 0) + seatDelta);

    const tier =
      stored.ticketTypes?.find((t: any) => t.id === ticketTypeId) ||
      stored.ticketTypes?.find(
        (t: any) => (t.name || '').toLowerCase() === (ticketTypeId || '').toLowerCase()
      ) ||
      stored.ticketTypes?.[0];

    if (tier) {
      const maxQty = tier.quantity ?? (tier as any).totalQuantity;
      const currentAvail = tier.availableQuantity ?? maxQty ?? 0;
      const nextAvail = currentAvail - seatDelta;
      tier.availableQuantity =
        maxQty !== undefined
          ? Math.max(0, Math.min(maxQty, nextAvail))
          : Math.max(0, nextAvail);
    }

    await DatabaseService.upsert('events', stored);
  }

  private static computeEventPricing(input: {
    isPaidEvent?: boolean;
    eventPrice?: number;
    originalPrice?: number;
    discountEnabled?: boolean;
    discountType?: 'percentage' | 'flat';
    discountValue?: number;
  }): {
    isPaidEvent: boolean;
    eventPrice: number;
    originalPrice: number;
    discountEnabled: boolean;
    discountType: 'percentage' | 'flat';
    discountValue: number;
  } {
    const isPaid = Boolean(input.isPaidEvent);
    if (!isPaid) {
      return {
        isPaidEvent: false,
        eventPrice: 0,
        originalPrice: 0,
        discountEnabled: false,
        discountType: 'percentage',
        discountValue: 0,
      };
    }

    const basePriceRaw =
      input.originalPrice !== undefined && input.originalPrice !== null && Number(input.originalPrice) > 0
        ? Number(input.originalPrice)
        : Number(input.eventPrice) || 0;
    const basePrice = Math.max(0, Math.round(basePriceRaw));
    const discountType: 'percentage' | 'flat' = input.discountType === 'flat' ? 'flat' : 'percentage';
    const rawDiscountVal = Math.max(0, Number(input.discountValue) || 0);
    const discountEnabled = Boolean(input.discountEnabled) && rawDiscountVal > 0 && basePrice > 0;

    if (!discountEnabled) {
      return {
        isPaidEvent: true,
        eventPrice: basePrice,
        originalPrice: basePrice,
        discountEnabled: false,
        discountType,
        discountValue: 0,
      };
    }

    const clampedVal =
      discountType === 'percentage' ? Math.min(100, rawDiscountVal) : Math.min(basePrice, rawDiscountVal);
    const discountedPrice =
      discountType === 'percentage'
        ? Math.max(0, Math.round(basePrice * (1 - clampedVal / 100)))
        : Math.max(0, Math.round(basePrice - clampedVal));

    return {
      isPaidEvent: true,
      eventPrice: discountedPrice,
      originalPrice: basePrice,
      discountEnabled: true,
      discountType,
      discountValue: clampedVal,
    };
  }

  static normalizeBulkDiscounts(
    isPaid: boolean,
    rules?: BulkDiscountRule[]
  ): BulkDiscountRule[] {
    if (!isPaid || !Array.isArray(rules)) return [];
    const cleaned: BulkDiscountRule[] = [];
    for (const r of rules) {
      const minQuantity = Math.floor(Number(r?.minQuantity) || 0);
      const discountType: 'percentage' | 'flat' = r?.discountType === 'flat' ? 'flat' : 'percentage';
      const rawVal = Math.max(0, Number(r?.discountValue) || 0);
      const discountValue = discountType === 'percentage' ? Math.min(100, rawVal) : rawVal;
      if (minQuantity >= 2 && discountValue > 0) {
        cleaned.push({ minQuantity, discountType, discountValue });
      }
    }
    return cleaned.sort((a, b) => a.minQuantity - b.minQuantity);
  }

  static computeBulkDiscountTotal(
    unitPrice: number,
    seats: number,
    rules?: BulkDiscountRule[]
  ): {
    appliedRule: BulkDiscountRule | null;
    perTicketDiscount: number;
    totalDiscount: number;
    finalTotal: number;
  } {
    const safeUnit = Math.max(0, Number(unitPrice) || 0);
    const safeSeats = Math.max(1, Math.floor(Number(seats) || 1));
    const baseTotal = safeUnit * safeSeats;

    if (safeUnit <= 0 || !Array.isArray(rules) || rules.length === 0) {
      return {
        appliedRule: null,
        perTicketDiscount: 0,
        totalDiscount: 0,
        finalTotal: baseTotal,
      };
    }

    let bestRule: BulkDiscountRule | null = null;
    let bestPerTicket = 0;

    for (const rule of rules) {
      if (safeSeats < (Number(rule.minQuantity) || 0)) continue;
      const val = Math.max(0, Number(rule.discountValue) || 0);
      const perTicket =
        rule.discountType === 'flat'
          ? Math.min(safeUnit, Math.round(val))
          : Math.min(safeUnit, Math.round((safeUnit * Math.min(100, val)) / 100));
      if (perTicket > bestPerTicket) {
        bestPerTicket = perTicket;
        bestRule = rule;
      }
    }

    const totalDiscount = bestPerTicket * safeSeats;
    return {
      appliedRule: bestRule,
      perTicketDiscount: bestPerTicket,
      totalDiscount,
      finalTotal: Math.max(0, baseTotal - totalDiscount),
    };
  }

  /**
   * Creates an event (restricted to Organiser role).
   */
  static async createEvent(dto: CreateEventDto, hostUser: UserRecord): Promise<AltEventRecord> {
    if (dto.date) {
      const startDt = getEventStartTime({ date: dto.date, time: dto.time || '06:00 AM' });
      if (startDt && startDt.getTime() <= Date.now()) {
        throw {
          statusCode: 400,
          code: 'EVENT_IN_PAST',
          message: 'Events cannot be created for a past date or time. Please choose a future time.',
        };
      }
    }

    const norm = (val?: string) => (val || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const dedupSignature = [
      hostUser.id,
      norm(dto.title),
      dto.date || '',
      norm(dto.time),
      norm(dto.meetingPoint),
    ].join('::');
    const lockKey = dto.idempotencyKey ? `key::${dto.idempotencyKey}` : dedupSignature;

    const existingActive = Array.from(this.events.values()).find((e) => {
      if (e.status === 'cancelled') return false;
      if (e.hostOwnerId !== hostUser.id) return false;
      if (dto.idempotencyKey && e.idempotencyKey && e.idempotencyKey === dto.idempotencyKey) {
        return true;
      }
      const sameFields =
        norm(e.title) === norm(dto.title) &&
        e.date === (dto.date || new Date().toISOString().split('T')[0]) &&
        norm(e.time) === norm(dto.time || '06:00 AM') &&
        norm(e.meetingPoint) === norm(dto.meetingPoint);
      if (!sameFields) return false;
      const createdTs = parseInt((e.id || '').replace(/^evt_/, ''), 10);
      return !Number.isNaN(createdTs) && Date.now() - createdTs < 5 * 60 * 1000;
    });

    if (existingActive) {
      return await this.resolveEventMedia(existingActive);
    }

    const inFlight = this.pendingCreates.get(lockKey);
    if (inFlight) {
      return await inFlight;
    }

    const work = (async (): Promise<AltEventRecord> => {
      const id = `evt_${Date.now()}`;
      let storedCover = dto.coverImage || '';
      if (storedCover && (storedCover.startsWith('data:image/') || storedCover.length > 500)) {
        try {
          const saved = await MediaStorageService.savePhoto(storedCover, `event_cover_${id}.jpg`);
          storedCover = saved.url;
        } catch (e) {
          console.warn('[EVENTS] Cover image store warning:', (e as any)?.message || e);
        }
      }
      const storedSponsors = await this.persistSponsorLogos(id, dto.sponsors);
      const pricing = this.computeEventPricing({
        isPaidEvent: dto.isPaidEvent !== undefined ? Boolean(dto.isPaidEvent) : (dto.eventPrice ? dto.eventPrice > 0 : false),
        eventPrice: typeof dto.eventPrice === 'number' ? dto.eventPrice : (parseFloat(dto.eventPrice as any) || 0),
        originalPrice: dto.originalPrice,
        discountEnabled: dto.discountEnabled,
        discountType: dto.discountType,
        discountValue: dto.discountValue,
      });
      const resolvedTicketTypes = (
        dto.ticketTypes || [
          { id: 'tt_free', name: 'Free Entry', price: pricing.eventPrice, quantity: dto.capacity || 50, availableQuantity: dto.capacity || 50 },
        ]
      ).map((t, idx) =>
        idx === 0 && pricing.isPaidEvent
          ? { ...t, price: pricing.eventPrice }
          : t
      );
      const newEvent: AltEventRecord = {
        id,
        title: dto.title,
        communityId: dto.communityId || '',
        communityName: dto.communityName || '',
        hostName: dto.hostName || hostUser.name || '',
        hostOwnerId: hostUser.id,
        hostPhone: (dto as any).hostPhone || hostUser.phone,
        hostAvatar: hostUser.avatarUrl || '',
        coverImage: storedCover,
        activity: dto.activity,
        date: dto.date || new Date().toISOString().split('T')[0],
        dateDisplay: dto.dateDisplay || dto.date || '',
        time: dto.time || '06:00 AM',
        duration: dto.duration || '2 HR',
        distanceKm: 0.8, // Immediate local area for creator
        meetingPoint: dto.meetingPoint,
        locationCity: dto.locationCity,
        coordinates: dto.coordinates,
        description: dto.description,
        ticketTypes: resolvedTicketTypes,
        levels: dto.levels || [
          { id: 'lvl_all', name: 'All Paces Welcome', description: 'Social & inclusive group' },
        ],
        waiver: dto.waiver || {
          id: `wv_${id}`,
          title: `${dto.title} Safety Waiver`,
          content: 'By participating, I accept all physical activity safety guidelines and acknowledge risks.',
          version: '1.0',
          required: true,
        },
        capacity: dto.capacity || 50,
        attendeeCount: dto.attendeeCount || 0,
        refundPolicy: dto.refundPolicy || 'Full refund up to 24 hours before the event start.',
        isRecurring: Boolean(dto.isRecurring),
        recurrenceRule: dto.recurrenceRule || (dto.isRecurring ? 'weekly' : 'none'),
        status: 'upcoming',
        albumStatus: 'open',
        isAlbumPinned: false,
        clubId: dto.clubId,
        clubName: dto.clubName,
        isPaidEvent: pricing.isPaidEvent,
        eventPrice: pricing.eventPrice,
        originalPrice: pricing.originalPrice,
        discountEnabled: pricing.discountEnabled,
        discountType: pricing.discountType,
        discountValue: pricing.discountValue,
        bulkDiscounts: this.normalizeBulkDiscounts(pricing.isPaidEvent, dto.bulkDiscounts),
        idempotencyKey: dto.idempotencyKey,
        sectionToggles: dto.sectionToggles,
        sponsors: storedSponsors,
        agenda: dto.agenda,
        logistics: dto.logistics,
        questionnaire: dto.questionnaire,
        coHosts: dto.coHosts,
      };

      this.events.set(id, newEvent);
      if (hostUser.role !== 'organiser') {
        try {
          const { AuthService } = require('../auth/auth.service');
          await AuthService.updateProfile(hostUser.id, { role: 'organiser' }, hostUser);
        } catch {}
      }
      await this.dispatchCoHostInvites(newEvent);

      // Persist to PostgreSQL + filesystem (awaited, not fire-and-forget)
      try {
        await DatabaseService.upsert('events', newEvent);
        console.log(`[EVENTS] Event "${newEvent.title}" (${id}) created and persisted.`);
      } catch (e) {
        console.error('[EVENTS] Event persist error (event still in memory):', e);
      }

      return await this.resolveEventMedia(newEvent);
    })();

    this.pendingCreates.set(lockKey, work);
    try {
      return await work;
    } finally {
      this.pendingCreates.delete(lockKey);
    }
  }

  private static normalizePhoneDigits(raw?: string): string {
    if (!raw) return '';
    const digits = String(raw).replace(/\D/g, '');
    return digits.length > 10 ? digits.slice(-10) : digits;
  }

  /**
   * Evaluates whether a user is authorized to manage or moderate the given event.
   */
  static async isEventAuthorized(event: AltEventRecord, user?: UserRecord): Promise<boolean> {
    if (!user) return false;
    if (event.hostOwnerId && event.hostOwnerId === user.id) return true;

    const userPhone = this.normalizePhoneDigits(user.phone);
    if (userPhone && event.hostPhone && this.normalizePhoneDigits(event.hostPhone) === userPhone) {
      return true;
    }

    if (
      Array.isArray(event.coHosts) &&
      event.coHosts.some(
        (c) =>
          c.id === user.id ||
          (userPhone && c.phone && this.normalizePhoneDigits(c.phone) === userPhone)
      )
    ) {
      return true;
    }

    if (event.communityId) {
      try {
        const comm = await CommunityService.getCommunityById(event.communityId, user.id);
        if (comm.hostOwnerId && comm.hostOwnerId === user.id) return true;
        if (userPhone && comm.hostPhone && this.normalizePhoneDigits(comm.hostPhone) === userPhone) {
          return true;
        }
      } catch {}
    }

    return false;
  }

  static async assertEventAuthorized(event: AltEventRecord, user?: UserRecord): Promise<void> {
    if (!user) {
      throw {
        statusCode: 401,
        code: 'UNAUTHORIZED',
        message: 'Authentication required to manage this event.',
      };
    }
    const allowed = await this.isEventAuthorized(event, user);
    if (!allowed) {
      throw {
        statusCode: 403,
        code: 'FORBIDDEN',
        message: 'You are not authorized to modify or delete this event.',
      };
    }
  }

  /**
   * Updates an existing event (restricted to event owner, community owner, or co-host).
   */
  static async updateEvent(
    eventId: string,
    updates: Partial<AltEventRecord>,
    user?: UserRecord
  ): Promise<AltEventRecord> {
    await this.getEventById(eventId);
    const existing = this.events.get(eventId)!;
    await this.assertEventAuthorized(existing, user);

    let nextCover = updates.coverImage;
    if (nextCover && (nextCover.startsWith('data:image/') || nextCover.length > 500)) {
      try {
        const saved = await MediaStorageService.savePhoto(nextCover, `event_cover_${eventId}.jpg`);
        nextCover = saved.url;
      } catch (e) {
        console.warn('[EVENTS] Updated cover image store warning:', (e as any)?.message || e);
      }
    }
    const nextSponsors =
      updates.sponsors !== undefined
        ? await this.persistSponsorLogos(eventId, updates.sponsors)
        : existing.sponsors;

    const shouldRecomputePricing =
      updates.isPaidEvent !== undefined ||
      updates.eventPrice !== undefined ||
      updates.originalPrice !== undefined ||
      updates.discountEnabled !== undefined ||
      updates.discountType !== undefined ||
      updates.discountValue !== undefined;
    const pricing = shouldRecomputePricing
      ? this.computeEventPricing({
          isPaidEvent: updates.isPaidEvent !== undefined ? updates.isPaidEvent : existing.isPaidEvent,
          eventPrice: updates.eventPrice !== undefined ? updates.eventPrice : existing.eventPrice,
          originalPrice: updates.originalPrice !== undefined ? updates.originalPrice : existing.originalPrice,
          discountEnabled: updates.discountEnabled !== undefined ? updates.discountEnabled : existing.discountEnabled,
          discountType: updates.discountType !== undefined ? updates.discountType : existing.discountType,
          discountValue: updates.discountValue !== undefined ? updates.discountValue : existing.discountValue,
        })
      : null;

    const baseTicketTypes = updates.ticketTypes || existing.ticketTypes;
    const nextTicketTypes = pricing
      ? (baseTicketTypes || []).map((t, idx) => (idx === 0 ? { ...t, price: pricing.eventPrice } : t))
      : baseTicketTypes;

    const nextBulkDiscounts =
      updates.bulkDiscounts !== undefined || pricing !== null
        ? this.normalizeBulkDiscounts(
            pricing ? pricing.isPaidEvent : Boolean(existing.isPaidEvent),
            updates.bulkDiscounts !== undefined ? updates.bulkDiscounts : existing.bulkDiscounts
          )
        : existing.bulkDiscounts;

    const updated: AltEventRecord = {
      ...existing,
      ...updates,
      ...(pricing
        ? {
            isPaidEvent: pricing.isPaidEvent,
            eventPrice: pricing.eventPrice,
            originalPrice: pricing.originalPrice,
            discountEnabled: pricing.discountEnabled,
            discountType: pricing.discountType,
            discountValue: pricing.discountValue,
          }
        : {}),
      bulkDiscounts: nextBulkDiscounts,
      coverImage: nextCover !== undefined ? nextCover : existing.coverImage,
      id: existing.id,
      communityId: updates.communityId || existing.communityId,
      coordinates: updates.coordinates || existing.coordinates,
      ticketTypes: nextTicketTypes,
      levels: updates.levels || existing.levels,
      waiver: updates.waiver || existing.waiver,
      sponsors: nextSponsors,
    };

    this.events.set(eventId, updated);
    if (Array.isArray(updates.coHosts) && updates.coHosts.length > 0) {
      await this.dispatchCoHostInvites(updated);
    }

    try {
      await DatabaseService.upsert('events', updated);
      console.log(`[EVENTS] ✅ Event "${updated.title}" (${eventId}) updated and persisted in PostgreSQL.`);
    } catch (e) {
      console.error('[EVENTS] Event update persist error:', e);
    }

    const scheduleChanged =
      existing.date !== updated.date ||
      existing.dateDisplay !== updated.dateDisplay ||
      existing.time !== updated.time ||
      existing.duration !== updated.duration;
    if (scheduleChanged) {
      try {
        const { TicketService } = require('../tickets/ticket.service');
        const count = await TicketService.rescheduleEventTickets(updated);
        console.log(`[EVENTS] 🔄 Updated ${count} existing ticket(s) & notified registered users for "${updated.title}" (${eventId}).`);
      } catch (e) {
        console.warn('[EVENTS] Ticket reschedule sync warning:', e);
      }
    }

    return await this.resolveEventMedia(updated);
  }

  /**
   * Cancels an existing event.
   */
  static async cancelEvent(eventId: string, user?: UserRecord, reason?: string): Promise<AltEventRecord> {
    return await this.updateEvent(
      eventId,
      { status: 'cancelled', ...(reason ? { cancelReason: reason } : {}) },
      user
    );
  }

  /**
   * Permanently deletes an event and associated tickets from memory, PostgreSQL, and cache.
   */
  static async deleteEvent(eventId: string, user?: UserRecord): Promise<void> {
    await this.getEventById(eventId);
    const existing = this.events.get(eventId)!;
    await this.assertEventAuthorized(existing, user);

    this.events.delete(eventId);
    this.chats.delete(eventId);

    if (DatabaseService.isConnected()) {
      try {
        await DatabaseService.query('DELETE FROM tickets WHERE event_id = $1;', [eventId]);
        await DatabaseService.query('DELETE FROM app_events WHERE id = $1;', [eventId]);
        console.log(`[EVENTS] Event ${eventId} permanently deleted from PostgreSQL.`);
      } catch (e) {
        console.warn(`[EVENTS] PG delete error for ${eventId}:`, e);
      }
    }

    try {
      const persisted = await DatabaseService.getCollection<AltEventRecord>('events', []);
      const filtered = persisted.filter(e => e.id !== eventId);
      await DatabaseService.saveCollection('events', filtered);
    } catch (e) {
      console.warn(`[EVENTS] File cache delete error:`, e);
    }
  }

  /**
   * Retrieves conversation chat messages for an event (backed by PostgreSQL event_chat_messages).
   */
  static async getEventChatMessages(eventId: string): Promise<EventChatMessageRecord[]> {
    await this.getEventById(eventId); // Validates event exists
    if (DatabaseService.isConnected()) {
      try {
        const res = await DatabaseService.query(
          `SELECT id,
                  event_id as "eventId",
                  sender_id as "senderId",
                  sender_name as "senderName",
                  sender_role as "senderRole",
                  text,
                  COALESCE(time_display, '') as "timeDisplay",
                  created_at as "createdAt"
           FROM public.event_chat_messages
           WHERE event_id = $1
           ORDER BY created_at ASC;`,
          [eventId]
        );
        const rows: EventChatMessageRecord[] = res.rows.map((r: any) => ({
          ...r,
          createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
        }));
        this.chats.set(eventId, rows);
        return rows;
      } catch (e) {
        console.warn('[EVENTS] PG getEventChatMessages warning:', (e as any)?.message || e);
      }
    }
    return this.chats.get(eventId) || [];
  }

  /**
   * Posts a verified chat message to the event's discussion board and persists to PostgreSQL.
   */
  static async postChatMessage(
    eventId: string,
    dto: CreateChatMessageDto,
    user: UserRecord
  ): Promise<EventChatMessageRecord> {
    const event = await this.getEventById(eventId);

    if (event.status === 'cancelled') {
      throw {
        statusCode: 400,
        code: 'EVENT_CANCELLED',
        message: 'Cannot post messages to a cancelled event.',
      };
    }

    const currentMessages = this.chats.get(eventId) || [];
    const now = new Date();
    const timeDisplay = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const message: EventChatMessageRecord = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      eventId,
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      text: dto.text,
      createdAt: now.toISOString(),
      timeDisplay,
    };

    currentMessages.push(message);
    this.chats.set(eventId, currentMessages);

    if (DatabaseService.isConnected()) {
      await DatabaseService.query(
        `INSERT INTO public.event_chat_messages
          (id, event_id, sender_id, sender_name, sender_role, text, time_display, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8);`,
        [
          message.id,
          message.eventId,
          message.senderId,
          message.senderName,
          message.senderRole,
          message.text,
          message.timeDisplay || '',
          now,
        ]
      ).catch((e: any) => console.warn('[EVENTS] PG postChatMessage persist warning:', e?.message || e));
    }

    return message;
  }

  private static async dispatchCoHostInvites(event: AltEventRecord): Promise<void> {
    if (!Array.isArray(event.coHosts) || event.coHosts.length === 0) return;
    for (const coHost of event.coHosts) {
      if (!coHost?.phone) continue;
      const msg = `You were invited as a co-host for "${event.title}" on ${event.dateDisplay || event.date} at ${event.time}. Open Alt Crew Host Mode to manage check-ins and attendees.`;
      SmsService.sendNotificationSms(coHost.phone, msg).catch((err) => {
        console.warn('[EVENTS] Co-host SMS invite notice:', err?.message || err);
      });
    }
  }

  /**
   * Waitlist management persisted in PostgreSQL event_waitlist.
   */
  static async getWaitlistStatus(
    eventId: string,
    userId?: string
  ): Promise<{ isJoined: boolean; queuePosition: number | null; waitingCount: number; spotsOpened: number }> {
    if (DatabaseService.isConnected()) {
      const countRes = await DatabaseService.query(
        `SELECT COUNT(*)::int AS cnt FROM public.event_waitlist WHERE event_id = $1 AND status = 'waiting';`,
        [eventId]
      );
      const waitingCount = countRes.rows[0]?.cnt || 0;
      let queuePosition: number | null = null;
      let isJoined = false;

      if (userId) {
        const userRes = await DatabaseService.query(
          `SELECT position, status FROM public.event_waitlist WHERE event_id = $1 AND user_id = $2 LIMIT 1;`,
          [eventId, userId]
        );
        if (userRes.rows[0] && userRes.rows[0].status === 'waiting') {
          isJoined = true;
          queuePosition = userRes.rows[0].position;
        }
      }
      return { isJoined, queuePosition, waitingCount, spotsOpened: 0 };
    }
    return { isJoined: false, queuePosition: null, waitingCount: 0, spotsOpened: 0 };
  }

  static async joinWaitlist(
    eventId: string,
    user: UserRecord
  ): Promise<{ isJoined: boolean; queuePosition: number; waitingCount: number }> {
    await this.getEventById(eventId);
    const id = `wl_${eventId}_${user.id}`;

    if (DatabaseService.isConnected()) {
      const existing = await DatabaseService.query(
        `SELECT position, status FROM public.event_waitlist WHERE event_id = $1 AND user_id = $2 LIMIT 1;`,
        [eventId, user.id]
      );
      if (existing.rows[0]?.status === 'waiting') {
        const cnt = await DatabaseService.query(
          `SELECT COUNT(*)::int AS cnt FROM public.event_waitlist WHERE event_id = $1 AND status = 'waiting';`,
          [eventId]
        );
        return { isJoined: true, queuePosition: existing.rows[0].position, waitingCount: cnt.rows[0]?.cnt || 1 };
      }

      const maxRes = await DatabaseService.query(
        `SELECT COALESCE(MAX(position), 0)::int AS max_pos FROM public.event_waitlist WHERE event_id = $1 AND status = 'waiting';`,
        [eventId]
      );
      const nextPos = (maxRes.rows[0]?.max_pos || 0) + 1;

      await DatabaseService.query(
        `INSERT INTO public.event_waitlist (id, event_id, user_id, user_name, user_phone, position, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'waiting', NOW(), NOW())
         ON CONFLICT (event_id, user_id) DO UPDATE SET
           position = EXCLUDED.position,
           status = 'waiting',
           user_name = EXCLUDED.user_name,
           user_phone = EXCLUDED.user_phone,
           updated_at = NOW();`,
        [id, eventId, user.id, user.name || 'Athlete', user.phone || null, nextPos]
      );

      const cntRes = await DatabaseService.query(
        `SELECT COUNT(*)::int AS cnt FROM public.event_waitlist WHERE event_id = $1 AND status = 'waiting';`,
        [eventId]
      );
      return {
        isJoined: true,
        queuePosition: nextPos,
        waitingCount: cntRes.rows[0]?.cnt || nextPos,
      };
    }

    return { isJoined: true, queuePosition: 1, waitingCount: 1 };
  }

  static async leaveWaitlist(eventId: string, userId: string): Promise<void> {
    if (DatabaseService.isConnected() && userId) {
      await DatabaseService.query(
        `UPDATE public.event_waitlist SET status = 'left', updated_at = NOW() WHERE event_id = $1 AND user_id = $2;`,
        [eventId, userId]
      );
    }
  }

  /**
   * Private post-event feedback persisted in PostgreSQL event_feedback.
   */
  static async submitFeedback(
    eventId: string,
    user: UserRecord,
    payload: { rating: string; tags: string[]; note: string }
  ) {
    const id = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const record = {
      id,
      eventId,
      userId: user.id,
      userName: user.name || 'Athlete',
      rating: payload.rating || 'Okay',
      tags: Array.isArray(payload.tags) ? payload.tags : [],
      note: (payload.note || '').trim(),
      createdAt: new Date().toISOString(),
    };

    if (DatabaseService.isConnected()) {
      await DatabaseService.query(
        `INSERT INTO public.event_feedback (id, event_id, user_id, user_name, rating, tags, note, created_at)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, NOW());`,
        [
          record.id,
          record.eventId,
          record.userId,
          record.userName,
          record.rating,
          JSON.stringify(record.tags),
          record.note,
        ]
      );
    }
    return record;
  }

  static async getEventFeedback(eventId: string) {
    if (!DatabaseService.isConnected()) return [];
    const res = await DatabaseService.query(
      `SELECT id, event_id as "eventId", user_id as "userId", user_name as "userName", rating, tags, note, created_at as "createdAt"
       FROM public.event_feedback WHERE event_id = $1 ORDER BY created_at DESC;`,
      [eventId]
    );
    return res.rows;
  }

  // --- Initial Seed Data ---

  private static seedDefaultEvents(): void {
    // Zero hardcoded seed events. Events are created dynamically by organizers.
  }
}
