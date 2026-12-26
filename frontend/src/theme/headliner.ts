/**
 * Headliner Design System Tokens
 * Source of truth for AltCrew Host Mode.
 * NEVER hard-code a value that exists in this file.
 */

export const colors = {
  black: '#000000', // Every screen background, and text on cream/orange
  cream: '#FFF6E3', // Cards, buttons, chips; text on black
  orange: '#F26B1D', // Accent, selected chips/toggles, stickers; ONLY black text on it
  blueGrey: '#BFCBD0',
  ribbonGrey: '#C9D6DC',
  pink: '#F7A3B5', // Stamps
  cobalt: '#2447F5',
  green: '#2DB56A', // Good status, always with a word
  red: '#E0362C', // Destructive only
  labelOnCream: '#746D5F',
  mutedOnBlack: '#C9C1AE',
  dimOnBlack: '#968F7F',
  ruleOnCream: 'rgba(0,0,0,0.16)',
} as const;

export const fonts = {
  display: 'Anton_400Regular',
  displayFallback: 'System',
  text400: 'Archivo_400Regular',
  text500: 'Archivo_500Medium',
  text600: 'Archivo_600SemiBold',
  text700: 'Archivo_700Bold',
  text800: 'Archivo_800ExtraBold',
} as const;

export const typography = {
  posterXl: {
    fontFamily: fonts.display,
    fontSize: 84,
    lineHeight: 77, // 84 * 0.92
    letterSpacing: 0.2,
    textTransform: 'uppercase' as const,
  },
  posterLg: {
    fontFamily: fonts.display,
    fontSize: 56,
    lineHeight: 54, // 56 * 0.96
    letterSpacing: 0.2,
    textTransform: 'uppercase' as const,
  },
  posterMd: {
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 30, // 30 * 1.0
    letterSpacing: 0.2,
    textTransform: 'uppercase' as const,
  },
  cardTitle: {
    fontFamily: fonts.display,
    fontSize: 25,
    lineHeight: 25, // 25 * 1.0
    letterSpacing: 0.2,
    textTransform: 'uppercase' as const,
  },
  button: {
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 20, // 20 * 1.0
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
  },
  chip: {
    fontFamily: fonts.display,
    fontSize: 14,
    lineHeight: 15, // 14 * 1.1
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
  },
  numeral: {
    fontFamily: fonts.display,
    fontSize: 96,
    lineHeight: 86, // 96 * 0.9
    letterSpacing: 0.2,
  },
  body: {
    fontFamily: fonts.text400,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400' as const,
  },
  bodyStrong: {
    fontFamily: fonts.text700,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700' as const,
  },
  meta: {
    fontFamily: fonts.text500,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500' as const,
  },
  info: {
    fontFamily: fonts.text500,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
  },
  caption: {
    fontFamily: fonts.text500,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '500' as const,
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  gutter: 20,
  xxl: 28,
  topInset: 56,
  tabBarHeight: 100,
  minTouchTarget: 44,
} as const;

export const radius = {
  card: 14,
  sheet: 22,
  pill: 999,
  miniPoster: 6,
} as const;

export const borders = {
  standard: 2,
  ink: 2,
  ruleOnCream: 'rgba(0,0,0,0.16)',
} as const;

export const rotations = {
  sticker: '-4deg',
  ribbon: '-7deg',
  stamp: '-8deg',
  starburst: '-10deg',
} as const;

export const headliner = {
  colors,
  fonts,
  typography,
  spacing,
  radius,
  borders,
  rotations,
};

export default headliner;
