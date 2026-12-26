/**
 * Safe, Non-Confidential Ticket QR Code & Expiration Engine
 *
 * Implements tamper-resistant, verifiable ticket pass tokens.
 * Explicitly excludes all confidential user data (passwords, payment cards, private auth tokens).
 * Automatically calculates exact expiration based on event scheduled date, time, year, month, and duration.
 */

export interface SafeTicketQrData {
  pass: 'ALTC-PASS';
  tid: string;          // Unique Ticket ID: e.g. ALT-TK-8421
  eid: string;          // Event ID: e.g. evt_sunday_long_run
  title: string;        // Event Title: e.g. Sunday Morning Run
  city: string;         // Event City: e.g. Hyderabad, Bengaluru
  date: string;         // Event Date: e.g. 2026-10-18
  time: string;         // Event Time: e.g. 06:00 AM
  duration?: string;    // Event Duration: e.g. 2 HR, 3 HR, HALF DAY
  tier: string;         // Pass Tier: e.g. Standard Pass
  level?: string;       // Pace / Skill tier: e.g. Chatty
  issuedAt: number;     // Issue timestamp in ms
  exp: number;          // Expiration timestamp in ms (event end time)
  sig: string;          // Anti-forgery checksum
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
 * Parses event date string, time string, and duration into a precise completion Date object.
 * Event expiration occurs AFTER start time + duration.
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
  // Add duration hours to define exact event completion time
  return new Date(startDate.getTime() + durationHours * 60 * 60 * 1000);
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

const formatCalendarStamp = (d: Date): string =>
  `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;

/**
 * Formats an event/ticket start and end local timestamp range for Google Calendar links.
 */
export function buildGoogleCalendarDates(
  dateStr?: string,
  timeStr?: string,
  duration?: string | number
): string {
  const { year, month, day } = extractDateParts(dateStr || '');
  const { hours, minutes } = parseTimeParts(timeStr);
  const durationHours = parseDurationHours(duration);

  const start = new Date(year, month, day, hours, minutes, 0, 0);
  const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);
  return `${formatCalendarStamp(start)}/${formatCalendarStamp(end)}`;
}

/**
 * Computes a human-readable reminder label one day before the event date.
 */
export function buildDayBeforeReminderLabel(dateStr?: string): string {
  const { year, month, day } = extractDateParts(dateStr || '');
  const dayBefore = new Date(year, month, day - 1);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${dayNames[dayBefore.getDay()]}, ${dayBefore.getDate()} ${monthNames[dayBefore.getMonth()]} · 8:00 PM`;
}

/**
 * Returns true if the current time has passed the event completion time.
 * Correctly accounts for date, month, year, start time, and event duration.
 */
export function isTicketExpired(ticket: {
  eventDate?: string;
  eventTime?: string;
  duration?: string | number;
  expiresAt?: number;
  status?: string;
  purchaseDate?: string;
}): boolean {
  if (!ticket) return false;
  if (ticket.status === 'past') return true;

  const now = Date.now();

  // If a valid modern timestamp (> Jan 1, 2025) is provided, check it
  if (ticket.expiresAt && typeof ticket.expiresAt === 'number' && ticket.expiresAt > 1735689600000) {
    return now > ticket.expiresAt;
  }

  if (!ticket.eventDate) return false;

  const endDateTime = parseEventEndDateTime(ticket.eventDate, ticket.eventTime, ticket.duration);
  return now > endDateTime.getTime();
}

/**
 * Returns a human-friendly expiration string.
 */
export function formatExpirationDisplay(
  dateStr?: string,
  timeStr?: string,
  duration?: string | number
): string {
  if (!dateStr) return 'Event completion';
  const end = parseEventEndDateTime(dateStr, timeStr, duration);
  return end.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Fast deterministic non-confidential checksum for anti-counterfeit verification.
 */
function generateChecksum(ticketId: string, eventId: string, expiresAt: number): string {
  const raw = `${ticketId}:${eventId}:${expiresAt}:ALTCREW_SAFE_SALT_2026`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash << 5) - hash + raw.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

/**
 * Generates an individual, safe, non-confidential QR code payload.
 * EXCLUDES: Passwords, card details, private tokens, phone numbers.
 * INCLUDES: Ticket ID, Event ID, City, Date, Time, Duration, Tier, Expiration timestamp, Signature.
 */
export function generateSafeTicketQrPayload(params: {
  ticketId: string;
  eventId: string;
  eventTitle: string;
  locationCity?: string;
  eventDate: string;
  eventTime: string;
  duration?: string | number;
  ticketTypeName: string;
  selectedLevel?: string;
  expiresAt?: number;
}): string {
  const expiresAt =
    params.expiresAt && params.expiresAt > 1735689600000
      ? params.expiresAt
      : parseEventEndDateTime(params.eventDate, params.eventTime, params.duration).getTime();
  const sig = generateChecksum(params.ticketId, params.eventId, expiresAt);

  const payload: SafeTicketQrData = {
    pass: 'ALTC-PASS',
    tid: params.ticketId,
    eid: params.eventId,
    title: params.eventTitle,
    city: params.locationCity || 'Bengaluru',
    date: params.eventDate,
    time: params.eventTime,
    duration: typeof params.duration === 'string' ? params.duration : `${params.duration || 3} HR`,
    tier: params.ticketTypeName,
    level: params.selectedLevel,
    issuedAt: Date.now(),
    exp: expiresAt,
    sig,
  };

  return JSON.stringify(payload);
}

/**
 * Decodes and verifies a QR payload.
 */
export function parseSafeTicketQrPayload(payloadStr: string): {
  data: SafeTicketQrData | null;
  isValid: boolean;
  isExpired: boolean;
  error?: string;
} {
  try {
    const parsed = JSON.parse(payloadStr) as SafeTicketQrData;
    if (parsed.pass !== 'ALTC-PASS' || !parsed.tid || !parsed.eid || !parsed.exp) {
      return { data: null, isValid: false, isExpired: false, error: 'Invalid pass format' };
    }

    const expectedSig = generateChecksum(parsed.tid, parsed.eid, parsed.exp);
    const isValid = parsed.sig === expectedSig;

    // Check expiration dynamically if exp timestamp was from legacy year 2001 or recompute
    let isExpired = Date.now() > parsed.exp;
    if (isExpired && parsed.exp < 1735689600000 && parsed.date) {
      const recalcExp = parseEventEndDateTime(parsed.date, parsed.time, parsed.duration).getTime();
      isExpired = Date.now() > recalcExp;
    }

    return {
      data: parsed,
      isValid,
      isExpired,
      error: !isValid ? 'Tampered or counterfeit pass' : isExpired ? 'Pass has expired' : undefined,
    };
  } catch {
    // If legacy format e.g. ALTTICKET:ev:tk:usr
    return { data: null, isValid: false, isExpired: false, error: 'Legacy payload format' };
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
  registrationCloseTime: number | null;
  isLateRegistrationOpen: boolean;
  lateRegistrationMinutesLeft: number;
  secondsLeft: number;
  isRegistrationClosed: boolean;
} {
  const start = getEventStartTime(event);
  const close = getRegistrationCloseTime(event);
  if (!start || !close) {
    return {
      registrationCloseTime: null,
      isLateRegistrationOpen: false,
      lateRegistrationMinutesLeft: 0,
      secondsLeft: 0,
      isRegistrationClosed: event?.status === 'cancelled' || event?.status === 'completed',
    };
  }
  const startMs = start.getTime();
  const closeMs = close.getTime();
  const isInactive = event?.status === 'cancelled' || event?.status === 'completed';
  const isLateOpen = !isInactive && nowMs >= startMs && nowMs <= closeMs;
  const isClosed = isInactive || nowMs > closeMs;
  const remainingMs = Math.max(0, closeMs - nowMs);

  return {
    registrationCloseTime: closeMs,
    isLateRegistrationOpen: isLateOpen,
    lateRegistrationMinutesLeft: isLateOpen ? Math.ceil(remainingMs / 60000) : 0,
    secondsLeft: isLateOpen ? Math.ceil(remainingMs / 1000) : 0,
    isRegistrationClosed: isClosed,
  };
}
