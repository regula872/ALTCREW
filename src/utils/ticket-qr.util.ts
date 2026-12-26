import crypto from 'crypto';
import { ENV } from '../config/env.config';

export interface SafeTicketQrPayload {
  pass: 'ALTC-PASS';
  tid: string;
  eid: string;
  uid?: string;
  title: string;
  city: string;
  date: string;
  time: string;
  duration?: string;
  tier: string;
  issuedAt: number;
  exp: number;
  sig: string;
}

const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

/**
 * Parses duration representation into numeric hours.
 * Handles "1 HR", "2 HR", "3 HR", "HALF DAY", "FULL DAY", "90 MIN", 2, 3, etc.
 */
export function parseDurationHours(duration?: string | number): number {
  if (typeof duration === 'number' && !isNaN(duration) && duration > 0) {
    return duration;
  }
  if (!duration || typeof duration !== 'string') {
    return 3; // Standard athletic session default: 3 hours
  }
  const clean = duration.trim().toUpperCase();
  if (clean.includes('HALF DAY') || clean.includes('HALF-DAY') || clean.includes('HALFDAY')) {
    return 5;
  }
  if (clean.includes('FULL DAY') || clean.includes('FULL-DAY') || clean.includes('FULLDAY')) {
    return 10;
  }
  const match = clean.match(/(\d+(\.\d+)?)/);
  if (match) {
    const val = parseFloat(match[1]);
    if (!isNaN(val) && val > 0) {
      if (clean.includes('MIN')) {
        return Math.max(0.5, val / 60);
      }
      return val;
    }
  }
  return 3;
}

/**
 * Robustly extracts { year, month, day } from any date string.
 * Supports:
 * - ISO: "2026-10-18", "2026-10-15", "2026-10-18T00:00:00"
 * - DD-MM-YYYY or DD/MM/YYYY: "18-10-2026", "18/10/2026"
 * - Human names: "Oct 18", "Sun 18 Oct", "Sun, 18 Oct 2026", "18 Oct 2026"
 * - Pure day numbers: "18", "15"
 * Automatically preserves current reference year when year is omitted, preventing V8 year 2001 bug.
 */
export function extractDateParts(dateStr: string): { year: number; month: number; day: number } {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth();
  let day = now.getDate();

  if (!dateStr || typeof dateStr !== 'string') {
    return { year, month, day };
  }

  const trimmed = dateStr.trim();

  // 1. ISO format: YYYY-MM-DD
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return {
      year: parseInt(isoMatch[1], 10),
      month: parseInt(isoMatch[2], 10) - 1,
      day: parseInt(isoMatch[3], 10),
    };
  }

  // 2. Day-Month-Year: DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    return {
      day: parseInt(dmyMatch[1], 10),
      month: parseInt(dmyMatch[2], 10) - 1,
      year: parseInt(dmyMatch[3], 10),
    };
  }

  // 3. Textual month matching: e.g. "Sun 18 Oct", "Oct 18", "18 Oct 2026"
  const monthRegex = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i;
  const monthMatch = trimmed.match(monthRegex);

  if (monthMatch) {
    const mKey = monthMatch[1].toLowerCase();
    month = MONTH_MAP[mKey] ?? month;

    // Detect explicit 4-digit year (e.g. 2026)
    const yearMatch = trimmed.match(/\b(20\d{2})\b/);
    if (yearMatch) {
      year = parseInt(yearMatch[1], 10);
    } else {
      year = now.getFullYear();
    }

    // Extract day number (strip 4-digit year first so it doesn't match the day)
    const withoutYear = trimmed.replace(/\b(20\d{2})\b/, '').replace(monthRegex, '');
    const dayMatch = withoutYear.match(/\b([0-3]?\d)\b/);
    if (dayMatch) {
      day = parseInt(dayMatch[1], 10);
    }

    return { year, month, day };
  }

  // 4. Pure digit string: e.g. "18" or "15"
  const numOnlyMatch = trimmed.match(/^([0-3]?\d)$/);
  if (numOnlyMatch) {
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: parseInt(numOnlyMatch[1], 10),
    };
  }

  // 5. Native Date fallback with year 2020+ validation
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime()) && parsed.getFullYear() >= 2020) {
    return {
      year: parsed.getFullYear(),
      month: parsed.getMonth(),
      day: parsed.getDate(),
    };
  }

  return { year, month, day };
}

/**
 * Extracts hour and minute from time string.
 * Supports "06:00 AM", "6:00 AM", "6:30 PM", "18:00", "5:00", etc.
 */
export function parseTimeParts(timeStr?: string): { hours: number; minutes: number } {
  let hours = 8;
  let minutes = 0;

  if (!timeStr || typeof timeStr !== 'string') {
    return { hours, minutes };
  }

  const trimmed = timeStr.trim().toUpperCase();
  const isPM = trimmed.includes('PM');
  const isAM = trimmed.includes('AM');

  const match = trimmed.match(/(\d{1,2})(?::(\d{2}))?/);
  if (match) {
    let h = parseInt(match[1], 10);
    const m = match[2] ? parseInt(match[2], 10) : 0;

    if (isPM && h < 12) h += 12;
    if (isAM && h === 12) h = 0;

    hours = h;
    minutes = m;
  }

  return { hours, minutes };
}

/**
 * Calculates event completion timestamp from date string, time string, and duration.
 * Accurately parses year, month, day, start time, and adds session duration.
 */
export function parseEventEndDateTime(
  dateStr: string,
  timeStr?: string,
  duration?: string | number
): Date {
  if (!dateStr) return new Date();

  const { year, month, day } = extractDateParts(dateStr);
  const { hours, minutes } = parseTimeParts(timeStr);
  const durationHours = parseDurationHours(duration);

  const startDate = new Date(year, month, day, hours, minutes, 0, 0);
  return new Date(startDate.getTime() + durationHours * 60 * 60 * 1000);
}

/**
 * Evaluates whether a ticket has expired based on current time exceeding event completion.
 * Correctly accounts for date, month, year, start time, and duration.
 */
export function isTicketExpired(ticket: {
  eventDate?: string;
  eventTime?: string;
  duration?: string | number;
  status?: string;
  expiresAt?: number;
}): boolean {
  if (!ticket) return false;
  if (ticket.status === 'past') return true;

  const now = Date.now();

  // If a valid modern timestamp (> Jan 1, 2025) is provided, verify it
  if (ticket.expiresAt && typeof ticket.expiresAt === 'number' && ticket.expiresAt > 1735689600000) {
    return now > ticket.expiresAt;
  }

  if (!ticket.eventDate) return false;

  const endDateTime = parseEventEndDateTime(ticket.eventDate, ticket.eventTime, ticket.duration);
  return now > endDateTime.getTime();
}

/**
 * Formats user-readable expiration date and time.
 */
export function formatExpirationDisplay(
  dateStr: string,
  timeStr?: string,
  duration?: string | number
): string {
  const end = parseEventEndDateTime(dateStr, timeStr, duration);
  return end.toLocaleDateString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Generates non-confidential, tamper-proof ticket QR payload and HMAC signature.
 * NEVER includes user secrets, passwords, payment info, auth tokens, or phone numbers.
 */
export function generateSafeTicketQrPayload(params: {
  ticketId: string;
  eventId: string;
  userId?: string;
  eventTitle: string;
  locationCity?: string;
  eventDate: string;
  eventTime: string;
  duration?: string | number;
  ticketTypeName: string;
  expiresAt?: number;
}): { qrString: string; signature: string; expiresAt: number } {
  const expiresAt =
    params.expiresAt && params.expiresAt > 1735689600000
      ? params.expiresAt
      : parseEventEndDateTime(params.eventDate, params.eventTime, params.duration).getTime();

  const issuedAt = Date.now();
  const rawBody = `ALTC:${params.ticketId}:${params.eventId}:${expiresAt}:${issuedAt}${params.userId ? `:${params.userId}` : ''}`;
  const sig = crypto
    .createHmac('sha256', ENV.JWT.ACCESS_SECRET || 'alt-crew-hmac-secret')
    .update(rawBody)
    .digest('hex')
    .substring(0, 16);

  const payload: SafeTicketQrPayload = {
    pass: 'ALTC-PASS',
    tid: params.ticketId,
    eid: params.eventId,
    ...(params.userId ? { uid: params.userId } : {}),
    title: params.eventTitle,
    city: params.locationCity || 'India',
    date: params.eventDate,
    time: params.eventTime,
    duration: typeof params.duration === 'string' ? params.duration : `${params.duration || 3} HR`,
    tier: params.ticketTypeName,
    issuedAt,
    exp: expiresAt,
    sig,
  };

  return {
    qrString: JSON.stringify(payload),
    signature: sig,
    expiresAt,
  };
}

/**
 * Validates a scanned QR payload, checking structure, HMAC signature, and expiration.
 */
export function verifySafeTicketQrPayload(qrString: string): {
  valid: boolean;
  expired: boolean;
  payload?: SafeTicketQrPayload;
  reason?: string;
} {
  try {
    const data = JSON.parse(qrString) as SafeTicketQrPayload;
    if (data.pass !== 'ALTC-PASS' || !data.tid || !data.eid || !data.exp || !data.sig) {
      return { valid: false, expired: false, reason: 'Invalid pass schema' };
    }

    // Verify HMAC signature
    const rawBody = `ALTC:${data.tid}:${data.eid}:${data.exp}:${data.issuedAt}${data.uid ? `:${data.uid}` : ''}`;
    const expectedSig = crypto
      .createHmac('sha256', ENV.JWT.ACCESS_SECRET || 'alt-crew-hmac-secret')
      .update(rawBody)
      .digest('hex')
      .substring(0, 16);

    const bufA = Buffer.from(data.sig, 'utf8');
    const bufB = Buffer.from(expectedSig, 'utf8');
    if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      return { valid: false, expired: false, reason: 'Signature counterfeit / tampered' };
    }

    // Dynamic expiration check (protect against legacy 2001 timestamp)
    let isExpired = Date.now() > data.exp;
    if (isExpired && data.exp < 1735689600000 && data.date) {
      const recalcExp = parseEventEndDateTime(data.date, data.time, data.duration).getTime();
      isExpired = Date.now() > recalcExp;
    }

    if (isExpired) {
      return { valid: true, expired: true, payload: data, reason: 'Pass has expired' };
    }

    return { valid: true, expired: false, payload: data };
  } catch {
    // If not valid JSON, check legacy string format
    if (qrString.startsWith('ALTTICKET:')) {
      return { valid: true, expired: false };
    }
    return { valid: false, expired: false, reason: 'Unrecognized pass format' };
  }
}

export const LATE_REGISTRATION_GRACE_MINUTES = 20;

export function getEventStartTime(event?: { date?: string; time?: string } | null): Date | null {
  if (!event?.date) return null;
  const { year, month, day } = extractDateParts(event.date);
  const { hours, minutes } = parseTimeParts(event.time || '06:00 AM');
  const dt = new Date(year, month, day, hours, minutes, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export function getRegistrationCloseTime(event?: {
  date?: string;
  time?: string;
  lateRegistrationGraceMinutes?: number;
} | null): Date | null {
  const start = getEventStartTime(event);
  if (!start) return null;
  const graceMinutes =
    typeof event?.lateRegistrationGraceMinutes === 'number' &&
    Number.isFinite(event.lateRegistrationGraceMinutes) &&
    event.lateRegistrationGraceMinutes >= 0
      ? event.lateRegistrationGraceMinutes
      : LATE_REGISTRATION_GRACE_MINUTES;
  return new Date(start.getTime() + graceMinutes * 60 * 1000);
}

export function getLateRegistrationStatus(
  event?: {
    date?: string;
    time?: string;
    status?: string;
    lateRegistrationGraceMinutes?: number;
  } | null,
  nowMs: number = Date.now()
): {
  registrationCloseTime: string | null;
  isLateRegistrationOpen: boolean;
  lateRegistrationMinutesLeft: number;
  isRegistrationClosed: boolean;
} {
  const start = getEventStartTime(event);
  const close = getRegistrationCloseTime(event);
  if (!start || !close) {
    return {
      registrationCloseTime: null,
      isLateRegistrationOpen: false,
      lateRegistrationMinutesLeft: 0,
      isRegistrationClosed: event?.status === 'cancelled' || event?.status === 'completed',
    };
  }
  const closeMs = close.getTime();
  const startMs = start.getTime();
  const isInactive = event?.status === 'cancelled' || event?.status === 'completed';
  const isLateOpen = !isInactive && nowMs >= startMs && nowMs <= closeMs;
  const isClosed = isInactive || nowMs > closeMs;
  const minsLeft = isLateOpen ? Math.max(0, Math.ceil((closeMs - nowMs) / 60000)) : 0;

  return {
    registrationCloseTime: close.toISOString(),
    isLateRegistrationOpen: isLateOpen,
    lateRegistrationMinutesLeft: minsLeft,
    isRegistrationClosed: isClosed,
  };
}
