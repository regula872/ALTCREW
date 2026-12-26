import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';

/**
 * AltCrew Host Mode Design System
 * Dark editorial canvas (#0A0A0B) + warm paper cards (#F3F4F2) + full pill CTAs.
 */
export const HOST_COLORS = {
  black: '#0A0A0B',
  paper: '#F3F4F2',
  paperAlt: '#E9EAE6',
  card: '#1D1D1F',
  cardBorder: '#2C2D30',
  dividerOnDark: '#26272B',
  dividerOnPaper: '#DCDDD8',
  grey: '#B9BCBF',
  greyDim: '#7C8084',
  greyOnPaper: '#5A5D61',
  errorOnBlack: '#FF9A8F',
  errorOnPaper: '#B3261E',
  success: '#6EE7B7',
  successOnPaper: '#14532D',
  eventTintRed: '#2A0B0E',
  white: '#FFFFFF',
  swatches: ['#0A0A0B', '#3E4246', '#9B1C1C', '#9D2D67', '#5B1226'] as const,
} as const;

export const HOST_FONTS = {
  heading: ONBOARDING_FONTS.heading,
  regular: ONBOARDING_FONTS.regular,
  medium: ONBOARDING_FONTS.medium,
  semibold: ONBOARDING_FONTS.semibold,
  bold: ONBOARDING_FONTS.bold,
  extrabold: ONBOARDING_FONTS.extrabold,
} as const;

export const HOST_METRICS = {
  buttonHeight: 56,
  buttonRadius: 999,
  cardRadius: 24,
  screenPaddingX: 20,
} as const;

/**
 * Mask an Indian PAN card string, e.g. "ABCDE1234K" -> "AB••••••4K".
 */
export function maskPan(pan?: string | null): string {
  const clean = (pan || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!clean) return '•• •••••• ••';
  if (clean.length <= 4) return clean;
  const start = clean.slice(0, 2);
  const end = clean.slice(-2);
  const hiddenCount = Math.max(4, clean.length - 4);
  return `${start}${'•'.repeat(hiddenCount)}${end}`;
}

/**
 * Mask a bank account number with optional bank name,
 * e.g. ("123456784417", "HDFC Bank") -> "HDFC Bank, ending 4417".
 */
export function maskAccount(account?: string | null, bankName?: string | null): string {
  const digits = (account || '').replace(/\D/g, '');
  const last4 = digits.slice(-4) || '••••';
  const cleanBank = (bankName || '').trim();
  return cleanBank ? `${cleanBank}, ending ${last4}` : `Account ending ${last4}`;
}

/**
 * Returns true if the 4th character of the PAN indicates a non-individual/company entity.
 */
export function isCompanyPan(pan?: string | null): boolean {
  const clean = (pan || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length < 4) return false;
  return clean[3] !== 'P';
}
