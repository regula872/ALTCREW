/**
 * Indian Mobile Number Validation & Formatting (+91 + 10-digit mobile number).
 * Valid numbers have exactly 10 digits starting with 6, 7, 8, or 9,
 * and reject dummy sequences (all same digits or sequential patterns like 9876543210).
 */

const BLOCKED_DUMMY_NUMBERS = new Set([
  '1234567890',
  '0123456789',
  '9876543210',
  '6789012345',
]);

/** Extracts up to 10 local digits, stripping optional leading +91/91 country prefix on paste. */
export function extractIndianMobileDigits(raw: string): string {
  const digitsOnly = (raw || '').replace(/\D/g, '');
  if (digitsOnly.length > 10 && digitsOnly.startsWith('91')) {
    return digitsOnly.slice(2, 12);
  }
  if (digitsOnly.length > 10 && digitsOnly.startsWith('0')) {
    return digitsOnly.slice(1, 11);
  }
  return digitsOnly.slice(0, 10);
}

/** Formats 10 local digits as `XXXXX XXXXX` for display next to `+91`. */
export function formatIndianMobileDisplay(raw: string): string {
  const digits = extractIndianMobileDigits(raw);
  return digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
}

/** Validates an Indian mobile number (10 digits starting with 6-9, non-repetitive, non-sequential). */
export function validateIndianMobile(raw: string): {
  valid: boolean;
  digits: string;
  e164: string;
  display: string;
  error: string | null;
} {
  const digits = extractIndianMobileDigits(raw);

  if (digits.length < 10) {
    return {
      valid: false,
      digits,
      e164: '',
      display: formatIndianMobileDisplay(digits),
      error: 'Enter a valid 10-digit Indian mobile number after +91.',
    };
  }

  if (!/^[6-9]\d{9}$/.test(digits) || /^(\d)\1{9}$/.test(digits) || BLOCKED_DUMMY_NUMBERS.has(digits)) {
    return {
      valid: false,
      digits,
      e164: '',
      display: formatIndianMobileDisplay(digits),
      error: 'Enter a valid Indian mobile number (+91) starting with 6, 7, 8, or 9.',
    };
  }

  return {
    valid: true,
    digits,
    e164: `+91${digits}`,
    display: formatIndianMobileDisplay(digits),
    error: null,
  };
}
