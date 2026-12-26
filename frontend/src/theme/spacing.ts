import { Platform } from 'react-native';

/**
 * Standard Spacing Scale (4 / 8 / 12 / 16 / 24 / 32)
 */
export const spacing = {
  // Numeric scale
  0: 0,
  4: 4,
  8: 8,
  12: 12,
  16: 16,
  24: 24,
  32: 32,
  40: 40,
  48: 48,

  // Semantic aliases
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,

  // Responsive side margin constants
  sideMarginPhone: 16,
  sideMarginTablet: 24,
};

/**
 * Standard Border Radii
 */
export const borderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

/**
 * Minimum touch target dimensions compliant with HIG and Material Design:
 * - iOS: 44pt
 * - Android: 48dp
 */
export const touchTarget = {
  min: Platform.select({ ios: 44, android: 48, default: 44 }),
  minIos: 44,
  minAndroid: 48,
};

/**
 * Responsive Breakpoints & Container Constraints
 */
export const layout = {
  breakpoints: {
    phone: 390,
    tablet: 600,
    largeTablet: 840,
  },
  baseDimensions: {
    width: 390,
    height: 844,
  },
  tabletMaxWidth: 760, // Clamped between 600 and 840
  minTabletWidth: 600,
  maxTabletWidth: 840,
  sideMarginPhone: 16,
  sideMarginTablet: 24,
};
