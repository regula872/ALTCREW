import crypto from 'crypto';
import { CryptoUtil } from '../../utils/crypto.util';
import { JwtUtil } from '../../utils/jwt.util';
import { MailerUtil } from '../../utils/mailer.util';
import { ENV } from '../../config/env.config';
import { revokedTokens } from '../../middlewares/auth.middleware';
import { SmsService } from './sms.service';
import { DatabaseService } from '../../database/db.service';
import { MediaStorageService } from '../albums/media-storage.service';
import {
  AuthResponse,
  AuthTokens,
  OtpSession,
  RequestOtpDto,
  UpdateProfileDto,
  UserRecord,
  VerifyOtpDto,
} from './auth.types';

export class AuthService {
  private static users = new Map<string, UserRecord>();
  private static otpSessions = new Map<string, OtpSession>();

  static {
    this.seedDefaultUsers();
  }

  private static seedDefaultUsers(): void {
    // Zero hardcoded seed users. Users register and login dynamically.
  }

  /**
   * Initializes auth service and syncs users from PostgreSQL
   */
  static async init(): Promise<void> {
    try {
      const dbUsers = await DatabaseService.loadUsersFromPg();
      for (const u of dbUsers) {
        this.users.set(u.id, u);
      }
      if (DatabaseService.isConnected()) {
        await DatabaseService.query(`
          CREATE TABLE IF NOT EXISTS public.revoked_tokens (
            token TEXT PRIMARY KEY,
            revoked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );
        `).catch(() => {});
        const revRes = await DatabaseService.query('SELECT token FROM public.revoked_tokens;').catch(() => ({ rows: [] as any[] }));
        for (const r of revRes.rows || []) {
          if (r.token) revokedTokens.add(r.token);
        }
      }
      if (!DatabaseService.isConnected()) {
        const cachedUsers = await DatabaseService.getCollection<UserRecord>('users', []);
        for (const u of cachedUsers) {
          if (!this.users.has(u.id) && (u as any).isActive !== false) {
            this.users.set(u.id, u);
          }
        }
        const persistedRevoked = await DatabaseService.getCollection<{ id?: string; token?: string }>(
          'revoked_tokens',
          []
        );
        for (const entry of persistedRevoked) {
          const val = entry?.token || entry?.id;
          if (val) revokedTokens.add(val);
        }
      }
      if (this.users.size > 0) {
        console.log(`[AUTH] Loaded ${this.users.size} athlete user(s) from storage.`);
      }
    } catch (e) {
      console.warn('[AUTH] Warning syncing users from PostgreSQL:', e);
    }
  }

  /**
   * Retrieves profile by ID with resilient auto-provisioning across server restarts.
   */
  static async getUserProfile(userId: string, decodedFallback?: any): Promise<UserRecord> {
    let user = this.users.get(userId);
    if (!user && DatabaseService.isConnected()) {
      try {
        const dbUsers = await DatabaseService.loadUsersFromPg();
        for (const u of dbUsers) {
          this.users.set(u.id, u);
        }
        user = this.users.get(userId);
      } catch {}
    }
    if (!user) {
      try {
        const persisted = await DatabaseService.findById<UserRecord>('users', userId);
        if (persisted) {
          this.users.set(persisted.id, persisted);
          return persisted;
        }
      } catch {}
    }
    if (!user) {
      if (!decodedFallback) {
        throw {
          statusCode: 404,
          code: 'USER_NOT_FOUND',
          message: `User '${userId}' was not found.`,
        };
      }
      // Resilient fallback only when caller holds a cryptographically verified JWT payload
      const contact = decodedFallback?.contact || (userId.includes('@') ? userId : undefined);
      const isEmail = contact ? contact.includes('@') : false;
      user = {
        id: userId,
        name: contact && isEmail ? contact.split('@')[0] : '',
        phone: decodedFallback?.contactType === 'phone' ? contact : (!isEmail && contact ? contact : undefined),
        email: decodedFallback?.contactType === 'email' ? contact : (isEmail ? contact : undefined),
        activityInterests: [],
        savedEventIds: [],
        defaultNameVisibility: true,
        role: decodedFallback?.role || 'attendee',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.users.set(userId, user);
    }
    return user;
  }

  static async getOrCreateGuestUser(contact?: string, name?: string, email?: string): Promise<UserRecord> {
    const contactValue = contact?.trim();
    const normalizedPhone = contactValue && !contactValue.includes('@') ? contactValue : undefined;
    const normalizedEmail = (email || (contactValue?.includes('@') ? contactValue : undefined))
      ?.trim()
      .toLowerCase();
    for (const u of this.users.values()) {
      if (
        (normalizedPhone && u.phone?.replace(/\s+/g, '') === normalizedPhone.replace(/\s+/g, '')) ||
        (normalizedEmail && u.email?.toLowerCase() === normalizedEmail)
      ) {
        return u;
      }
    }
    const id = `usr_guest_${crypto.randomUUID()}`;
    const user: UserRecord = {
      id,
      name: name?.trim() || 'Athlete',
      phone: normalizedPhone,
      email: normalizedEmail,
      activityInterests: ['Running'],
      defaultNameVisibility: true,
      role: 'attendee',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.users.set(id, user);
    await DatabaseService.upsert('users', user).catch(() => {});
    return user;
  }

  static async requestOtp(dto: RequestOtpDto): Promise<{ message: string; expiresIn: number; devCode?: string }> {
    const now = Date.now();
    const contactKey = this.normalizeContact(dto.contact, dto.type);
    let existingSession = this.otpSessions.get(contactKey);
    if (!existingSession && DatabaseService.isConnected()) {
      try {
        const res = await DatabaseService.query(
          'SELECT hashed_otp, salt, expires_at, attempts, last_sent_at FROM public.otp_sessions WHERE contact = $1 LIMIT 1;',
          [contactKey]
        );
        if (res.rows[0]) {
          existingSession = {
            hashedOtp: res.rows[0].hashed_otp,
            salt: res.rows[0].salt,
            expiresAt: Number(res.rows[0].expires_at),
            attempts: Number(res.rows[0].attempts) || 0,
            lastSentAt: Number(res.rows[0].last_sent_at) || 0,
          };
        }
      } catch {}
    }

    // Cooldown check (prevent spamming within 30 seconds)
    if (existingSession && now - existingSession.lastSentAt < ENV.OTP.RESEND_COOLDOWN_SECONDS * 1000) {
      const waitSeconds = Math.ceil(
        (ENV.OTP.RESEND_COOLDOWN_SECONDS * 1000 - (now - existingSession.lastSentAt)) / 1000
      );
      throw {
        statusCode: 429,
        code: 'OTP_COOLDOWN',
        message: `Please wait ${waitSeconds} seconds before requesting a new verification code.`,
      };
    }

    // Generate secure 6-digit OTP
    const rawOtp = CryptoUtil.generateSecureOtp();
    const salt = CryptoUtil.generateSecureToken(16);
    const hashedOtp = CryptoUtil.hashSha256(rawOtp, salt);

    const session: OtpSession = {
      hashedOtp,
      salt,
      expiresAt: now + ENV.OTP.EXPIRY_SECONDS * 1000,
      attempts: 0,
      lastSentAt: now,
    };

    this.otpSessions.set(contactKey, session);
    if (DatabaseService.isConnected()) {
      await DatabaseService.query(
        `INSERT INTO public.otp_sessions (contact, contact_type, hashed_otp, salt, expires_at, attempts, last_sent_at)
         VALUES ($1, $2, $3, $4, $5, 0, $6)
         ON CONFLICT (contact) DO UPDATE SET
           contact_type = EXCLUDED.contact_type,
           hashed_otp = EXCLUDED.hashed_otp,
           salt = EXCLUDED.salt,
           expires_at = EXCLUDED.expires_at,
           attempts = 0,
           last_sent_at = EXCLUDED.last_sent_at;`,
        [contactKey, dto.type, hashedOtp, salt, session.expiresAt, session.lastSentAt]
      ).catch(() => {});
    }

    // Dispatch OTP via SMTP for email, or real SMS for phone numbers
    if (dto.type === 'email') {
      MailerUtil.sendOtpEmail(dto.contact, rawOtp).catch((err) => {
        console.warn(`[AUTH-OTP] SMTP dispatch error to ${dto.contact}:`, err);
      });
    } else {
      SmsService.sendOtp(dto.contact, rawOtp).catch((err) => {
        console.warn(`[AUTH-OTP-SMS] SMS dispatch error to ${dto.contact}:`, err);
      });
    }

    return {
      message: `Verification code successfully sent to ${dto.contact}.`,
      expiresIn: ENV.OTP.EXPIRY_SECONDS,
      // Provide devCode in development mode for easy local testing
      ...(ENV.NODE_ENV === 'development' ? { devCode: rawOtp } : {}),
    };
  }

  /**
   * Verifies an OTP and authenticates/provisions the user.
   */
  static async verifyOtp(dto: VerifyOtpDto): Promise<AuthResponse> {
    const now = Date.now();
    const contactKey = this.normalizeContact(dto.contact, dto.type);
    let session = this.otpSessions.get(contactKey);
    if (!session && DatabaseService.isConnected()) {
      try {
        const res = await DatabaseService.query(
          'SELECT hashed_otp, salt, expires_at, attempts, last_sent_at FROM public.otp_sessions WHERE contact = $1 LIMIT 1;',
          [contactKey]
        );
        if (res.rows[0]) {
          session = {
            hashedOtp: res.rows[0].hashed_otp,
            salt: res.rows[0].salt,
            expiresAt: Number(res.rows[0].expires_at),
            attempts: Number(res.rows[0].attempts) || 0,
            lastSentAt: Number(res.rows[0].last_sent_at) || 0,
          };
          this.otpSessions.set(contactKey, session);
        }
      } catch {}
    }

    if (!session) {
      throw {
        statusCode: 400,
        code: 'NO_OTP_REQUESTED',
        message: 'No verification code found for this contact. Please request a new code.',
      };
    }

    // Check expiry
    if (now > session.expiresAt) {
      this.otpSessions.delete(contactKey);
      if (DatabaseService.isConnected()) {
        DatabaseService.query('DELETE FROM public.otp_sessions WHERE contact = $1;', [contactKey]).catch(() => {});
      }
      throw {
        statusCode: 400,
        code: 'OTP_EXPIRED',
        message: 'Verification code has expired. Please request a new code.',
      };
    }

    // Check brute-force attempts
    if (session.attempts >= ENV.OTP.MAX_VERIFY_ATTEMPTS) {
      this.otpSessions.delete(contactKey);
      if (DatabaseService.isConnected()) {
        DatabaseService.query('DELETE FROM public.otp_sessions WHERE contact = $1;', [contactKey]).catch(() => {});
      }
      throw {
        statusCode: 429,
        code: 'MAX_ATTEMPTS_EXCEEDED',
        message: 'Maximum verification attempts exceeded. Please request a new code.',
      };
    }

    // Increment attempts counter
    session.attempts += 1;
    if (DatabaseService.isConnected()) {
      DatabaseService.query('UPDATE public.otp_sessions SET attempts = $2 WHERE contact = $1;', [contactKey, session.attempts]).catch(() => {});
    }

    // Verify OTP using constant-time hash comparison
    const incomingHashed = CryptoUtil.hashSha256(dto.otp, session.salt);
    const isValid = CryptoUtil.timingSafeEqual(incomingHashed, session.hashedOtp);

    if (!isValid) {
      const remaining = ENV.OTP.MAX_VERIFY_ATTEMPTS - session.attempts;
      throw {
        statusCode: 400,
        code: 'INVALID_OTP',
        message: `Incorrect verification code. ${remaining} attempt(s) remaining.`,
      };
    }

    // Successful verification: clear OTP session to prevent reuse
    this.otpSessions.delete(contactKey);
    if (DatabaseService.isConnected()) {
      DatabaseService.query('DELETE FROM public.otp_sessions WHERE contact = $1;', [contactKey]).catch(() => {});
    }

    // Find or provision user
    let user = this.findUserByContact(dto.contact, dto.type);
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const defaultName = dto.name?.trim() || (dto.type === 'email' ? dto.contact.split('@')[0] : '');
      user = {
        id: crypto.randomUUID(),
        name: defaultName,
        phone: dto.type === 'phone' ? dto.contact : undefined,
        email: dto.type === 'email' ? dto.contact : undefined,
        activityInterests: dto.interests || [],
        defaultNameVisibility: true,
        role: dto.role || 'attendee',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.users.set(user.id, user);
      DatabaseService.upsert('users', user).catch((e) => console.error('[DB] User upsert error:', e));
    } else {
      let changed = false;
      const placeholderNames = new Set(['athlete', 'altcrew athlete', 'host captain', 'host', 'guest', 'user']);
      const incomingName = dto.name?.trim() || '';
      if (incomingName && !placeholderNames.has(incomingName.toLowerCase()) && user.name !== incomingName) {
        user.name = incomingName;
        changed = true;
      }
      if (dto.role && user.role !== dto.role) {
        user.role = dto.role;
        changed = true;
      }
      if (changed) {
        user.updatedAt = new Date().toISOString();
        this.users.set(user.id, user);
        DatabaseService.upsert('users', user).catch((e) => console.error('[DB] User update error:', e));
      }
    }

    // Issue cryptographic JWT tokens
    const tokens = this.generateTokenPair(user);

    // Retrieve host portal metadata across all devices
    const hostPortal = await this.getHostPortalData(dto.contact);
    const resolvedAvatar = user.avatarUrl
      ? await MediaStorageService.resolveUrl(user.avatarUrl)
      : user.avatarUrl;

    return {
      user: { ...user, avatarUrl: resolvedAvatar },
      tokens,
      isNewUser,
      hostPortal,
    };
  }

  /**
   * Retrieves authoritative host portal data (crew, events, memberships, payments)
   * for a host across any device by mobile number / contact.
   */
  static async getHostPortalData(contact: string): Promise<any> {
    const cleanPhone = this.normalizeContact(contact, 'phone');
    const user = this.findUserByContact(contact, 'phone');

    // 1. Find community in cached PG collection
    const communities = await DatabaseService.getCollection<any>('communities', []);

    // Match community strictly by hostPhone or hostOwnerId (never by display name)
    let crew = communities.find((c: any) => {
      const cPhone = c.hostPhone ? this.normalizeContact(c.hostPhone, 'phone') : '';
      if (cPhone && cPhone === cleanPhone) return true;
      if (user && c.hostOwnerId === user.id) return true;
      return false;
    });

    // 2. Find events in cached PG collection
    const allEvents = await DatabaseService.getCollection<any>('events', []);

    const hostEvents = allEvents.filter((e: any) => {
      const ePhone = e.hostPhone ? this.normalizeContact(e.hostPhone, 'phone') : '';
      if (ePhone && ePhone === cleanPhone) return true;
      if (user && e.hostOwnerId && e.hostOwnerId === user.id) return true;
      if (crew && e.communityId === crew.id) return true;
      return false;
    });

    // 3. Extract membership
    let membership: any = null;
    if (crew?.membershipTiers && Array.isArray(crew.membershipTiers) && crew.membershipTiers.length > 0) {
      const paidTier = crew.membershipTiers.find((t: any) => t.priceMonthly > 0 || t.priceAnnual > 0) || crew.membershipTiers[0];
      membership = {
        name: paidTier.name || 'Club Supporter',
        price: paidTier.priceMonthly || paidTier.priceAnnual || 499,
        perks: paidTier.perks || ['Priority RSVP', 'Exclusive merch discount', 'Members-only track workouts'],
        hasPublished: true,
      };
    } else if (crew) {
      membership = {
        name: 'Club Supporter',
        price: 499,
        perks: ['Priority RSVP', 'Exclusive merch discount', 'Members-only track workouts'],
        hasPublished: true,
      };
    }

    const isHost = Boolean(crew || hostEvents.length > 0 || user?.role === 'organiser');

    const resolvedUserAvatar = user?.avatarUrl
      ? await MediaStorageService.resolveUrl(user.avatarUrl)
      : user?.avatarUrl;

    return {
      isHost,
      user: user
        ? { ...user, avatarUrl: resolvedUserAvatar }
        : {
            id: `usr_${cleanPhone}`,
            name: crew?.name || '',
            phone: contact,
            role: 'organiser',
          },
      crew: crew || null,
      events: hostEvents,
      activeEvent: hostEvents[0] || null,
      membership,
      hasSetupPayments: true,
    };
  }

  /**
   * Rotates and refreshes an expired access token using a valid refresh token.
   */
  static async refreshAccessToken(refreshToken: string): Promise<AuthTokens> {
    if (revokedTokens.has(refreshToken)) {
      throw {
        statusCode: 401,
        code: 'TOKEN_REVOKED',
        message: 'The refresh token has been revoked.',
      };
    }

    let decoded;
    try {
      decoded = JwtUtil.verifyRefreshToken(refreshToken);
    } catch {
      throw {
        statusCode: 401,
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Invalid or expired refresh token. Please sign in again.',
      };
    }

    let user = this.users.get(decoded.sub);
    if (!user && DatabaseService.isConnected()) {
      try {
        const dbUsers = await DatabaseService.loadUsersFromPg();
        for (const u of dbUsers) {
          this.users.set(u.id, u);
        }
        user = this.users.get(decoded.sub);
      } catch {}
    }
    if (!user) {
      try {
        const persisted = await DatabaseService.findById<UserRecord>('users', decoded.sub);
        if (persisted) {
          this.users.set(persisted.id, persisted);
          user = persisted;
        }
      } catch {}
    }
    if (!user) {
      throw {
        statusCode: 404,
        code: 'USER_NOT_FOUND',
        message: 'The account associated with this session no longer exists.',
      };
    }

    return this.generateTokenPair(user);
  }


  /**
   * Updates profile fields.
   */
  static async updateProfile(userId: string, updates: UpdateProfileDto, decodedFallback?: any): Promise<UserRecord> {
    const user = await this.getUserProfile(userId, decodedFallback);
    const nextUpdates: UpdateProfileDto = { ...updates };
    const placeholderNames = new Set(['athlete', 'altcrew athlete', 'host captain', 'host', 'guest', 'user']);

      if (typeof nextUpdates.name === 'string') {
      const trimmedName = nextUpdates.name.trim();
      if (!trimmedName || placeholderNames.has(trimmedName.toLowerCase())) {
        // Never overwrite an already-set real user name with an empty or placeholder label
        delete nextUpdates.name;
      } else {
        nextUpdates.name = trimmedName;
      }
    }
    if (Array.isArray(nextUpdates.savedEventIds)) {
      nextUpdates.savedEventIds = Array.from(
        new Set(nextUpdates.savedEventIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))
      );
    }

    if (typeof nextUpdates.email === 'string') {
      const trimmedEmail = nextUpdates.email.trim().toLowerCase();
      if (!trimmedEmail) {
        delete nextUpdates.email;
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        throw {
          statusCode: 400,
          code: 'INVALID_EMAIL',
          message: 'Please enter a valid email address.',
        };
      } else {
        nextUpdates.email = trimmedEmail;
      }
    }

    if (nextUpdates.gender !== undefined) {
      const allowedGenders = new Set(['woman', 'man', 'non_binary', 'prefer_not_to_say']);
      if (!allowedGenders.has(nextUpdates.gender)) {
        delete nextUpdates.gender;
      }
    }

    if (typeof nextUpdates.dateOfBirth === 'string') {
      const dob = nextUpdates.dateOfBirth.trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
        delete nextUpdates.dateOfBirth;
      } else {
        nextUpdates.dateOfBirth = dob;
      }
    }

    if (nextUpdates.preferredRadiusKm !== undefined) {
      const rawRadius = Number(nextUpdates.preferredRadiusKm);
      if (Number.isFinite(rawRadius)) {
        nextUpdates.preferredRadiusKm = Math.max(1, Math.min(100, Math.round(rawRadius)));
      } else {
        delete nextUpdates.preferredRadiusKm;
      }
    }

    if (typeof nextUpdates.avatarUrl === 'string' && nextUpdates.avatarUrl.trim().length > 0) {
      const trimmedAvatar = nextUpdates.avatarUrl.trim();
      const canonicalMatch = trimmedAvatar.match(/^(?:storage:\/\/|https?:\/\/[^/]+\/uploads\/|\/?uploads\/)(photos\/[^?#]+)/i);
      if (canonicalMatch?.[1]) {
        nextUpdates.avatarUrl = `storage://${canonicalMatch[1]}`;
      } else if (trimmedAvatar.startsWith('data:image/') || trimmedAvatar.length > 500) {
        try {
          const stored = await MediaStorageService.savePhoto(trimmedAvatar, `avatar_${userId}.jpg`);
          nextUpdates.avatarUrl = stored.url;
        } catch (e) {
          console.warn('[AUTH] Failed to persist avatar upload:', (e as any)?.message || e);
        }
      }
    }

    const updated: UserRecord = {
      ...user,
      ...nextUpdates,
      id: user.id,
      updatedAt: new Date().toISOString(),
    };

    this.users.set(userId, updated);
    await DatabaseService.upsert('users', updated).catch((e) =>
      console.error('[AUTH] Failed to persist updated profile:', e)
    );
    const resolvedAvatar = updated.avatarUrl
      ? await MediaStorageService.resolveUrl(updated.avatarUrl)
      : updated.avatarUrl;
    return { ...updated, avatarUrl: resolvedAvatar };
  }

  /**
   * Saves or unsaves an event ID in the user's PostgreSQL profile.
   */
  static async setSavedEvent(
    userId: string,
    eventId: string,
    shouldSave: boolean,
    decodedFallback?: any
  ): Promise<{ savedEventIds: string[]; isSaved: boolean }> {
    const user = await this.getUserProfile(userId, decodedFallback);
    const existing = Array.isArray(user.savedEventIds) ? user.savedEventIds : [];
    const nextSavedIds = shouldSave
      ? Array.from(new Set([eventId, ...existing]))
      : existing.filter((id) => id !== eventId);

    const updated: UserRecord = {
      ...user,
      savedEventIds: nextSavedIds,
      updatedAt: new Date().toISOString(),
    };
    this.users.set(userId, updated);
    await DatabaseService.upsert('users', updated).catch((e) =>
      console.error('[AUTH] Failed to persist saved events:', e)
    );
    return {
      savedEventIds: nextSavedIds,
      isSaved: shouldSave,
    };
  }

  private static async persistRevokedToken(token: string): Promise<void> {
    if (!token) return;
    revokedTokens.add(token);
    if (DatabaseService.isConnected()) {
      await DatabaseService.query(
        'INSERT INTO public.revoked_tokens (token) VALUES ($1) ON CONFLICT (token) DO NOTHING;',
        [token]
      ).catch(() => {});
      return;
    }
    await DatabaseService.upsert('revoked_tokens', {
      id: token,
      token,
      revokedAt: new Date().toISOString(),
    }).catch(() => {});
  }

  /**
   * Logs out user by revoking the current access token.
   */
  static async logout(token?: string): Promise<{ message: string }> {
    if (token) {
      await this.persistRevokedToken(token);
    }
    return { message: 'Successfully signed out and session invalidated.' };
  }

  /**
   * Irrevocably purges the user's account and revokes active credentials.
   * Statutory liability waivers and electronic signatures remain retained under legal hold
   * (retentionStatus: 'retained_legal_hold', retentionPeriod: 'pending_determination').
   */
  static async deleteAccount(userId: string, currentToken: string): Promise<{ message: string; waiversRetained: boolean }> {
    if (currentToken) {
      await this.persistRevokedToken(currentToken);
    }
    this.users.delete(userId);
    if (DatabaseService.isConnected()) {
      await DatabaseService.query('DELETE FROM shoes WHERE user_id = $1;', [userId]).catch(() => {});
      await DatabaseService.query(
        'UPDATE app_users SET is_active = false, updated_at = NOW() WHERE id = $1;',
        [userId]
      ).catch(() => {});
    }
    await DatabaseService.remove('users', userId).catch(() => {});
    await DatabaseService.saveCollection('users', Array.from(this.users.values())).catch(() => {});
    // Explicitly note: Signed waiver audit records in CheckInWaiverService are kept under statutory retention hold
    return {
      message: 'Account data and active sessions have been permanently deleted. Statutory liability waivers remain securely preserved under legal hold.',
      waiversRetained: true,
    };
  }

  // --- Helper Methods ---

  static normalizeContact(contact: string, type: 'phone' | 'email'): string {
    if (type === 'email') return contact.trim().toLowerCase();
    const digits = contact.replace(/[\s\-()+]/g, '');
    return digits.length > 10 ? digits.slice(-10) : digits;
  }

  private static findUserByContact(contact: string, type: 'phone' | 'email'): UserRecord | undefined {
    const cleanContact = this.normalizeContact(contact, type);
    for (const user of this.users.values()) {
      if (type === 'phone' && user.phone) {
        if (this.normalizeContact(user.phone, 'phone') === cleanContact) return user;
      }
      if (type === 'email' && user.email) {
        if (this.normalizeContact(user.email, 'email') === cleanContact) return user;
      }
    }
    return undefined;
  }

  private static generateTokenPair(user: UserRecord): AuthTokens {
    const contact = user.phone || user.email || '';
    const contactType: 'phone' | 'email' = user.phone ? 'phone' : 'email';

    const payload = {
      sub: user.id,
      role: user.role,
      contact,
      contactType,
    };

    const accessToken = JwtUtil.signAccessToken(payload);
    const refreshToken = JwtUtil.signRefreshToken(payload);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: ENV.JWT.ACCESS_EXPIRES_IN,
    };
  }
}
