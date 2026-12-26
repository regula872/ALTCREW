import { Dimensions, Platform, ScaledSize, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Base Reference Dimensions (iPhone 12/13/14 viewport standard)
export const BASE_WIDTH = 390;
export const BASE_HEIGHT = 844;

// Tablet Breakpoint
export const TABLET_BREAKPOINT = 600;
export const TABLET_MAX_CONTENT_WIDTH = 760; // Clamped within 600 - 840
export const TABLET_SIDE_MARGIN = 24;
export const PHONE_SIDE_MARGIN = 16;

// Desktop Breakpoint
export const DESKTOP_BREAKPOINT = 1024;
export const DESKTOP_MAX_CONTENT_WIDTH = 1200;
export const DESKTOP_SIDE_MARGIN = 32;

/**
 * Clamp a numeric value between a minimum and maximum threshold.
 */
export function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

/**
 * Gets current window dimensions safely across platforms & orientations.
 */
function getCurrentDimensions(): ScaledSize {
  return Dimensions.get('window');
}

/**
 * Horizontal Scaling: Scales a size based on screen width relative to BASE_WIDTH (390).
 * Clamps to prevent extreme shrinking on small devices or huge blowouts on tablets.
 *
 * @param size Base size in points/dp
 * @param min Optional minimum scale clamp (defaults to size * 0.8)
 * @param max Optional maximum scale clamp (defaults to size * 1.5)
 */
export function s(size: number, min?: number, max?: number): number {
  const { width } = getCurrentDimensions();
  const scaled = (width / BASE_WIDTH) * size;
  const lower = min !== undefined ? min : Math.round(size * 0.78);
  const upper = max !== undefined ? max : Math.round(size * 1.5);
  return Math.round(clamp(scaled, lower, upper));
}

/**
 * Vertical Scaling: Scales a size based on screen height relative to BASE_HEIGHT (844).
 * Clamps to prevent extreme vertical distortion.
 *
 * @param size Base size in points/dp
 * @param min Optional minimum scale clamp (defaults to size * 0.8)
 * @param max Optional maximum scale clamp (defaults to size * 1.45)
 */
export function vs(size: number, min?: number, max?: number): number {
  const { height } = getCurrentDimensions();
  const scaled = (height / BASE_HEIGHT) * size;
  const lower = min !== undefined ? min : Math.round(size * 0.78);
  const upper = max !== undefined ? max : Math.round(size * 1.45);
  return Math.round(clamp(scaled, lower, upper));
}

/**
 * Moderate Scaling: Blends unscaled size with horizontally scaled size using a moderating factor.
 * Ideal for fonts, icons, border-radii, and paddings where full linear scaling is too aggressive.
 *
 * @param size Base size in points/dp
 * @param factor Moderation factor between 0 (unscaled) and 1 (fully scaled). Default: 0.5
 * @param min Optional minimum clamp (defaults to size * 0.85)
 * @param max Optional maximum clamp (defaults to size * 1.35)
 */
export function ms(size: number, factor = 0.5, min?: number, max?: number): number {
  const { width } = getCurrentDimensions();
  const scaled = size + ((width / BASE_WIDTH) * size - size) * factor;
  const lower = min !== undefined ? min : Math.round(size * 0.82);
  const upper = max !== undefined ? max : Math.round(size * 1.35);
  return Math.round(clamp(scaled, lower, upper));
}

/**
 * Minimum touch target dimensions compliant with platform human interface guidelines:
 * - iOS: 44pt
 * - Android: 48dp
 */
export const MIN_TOUCH_TARGET = Platform.select({
  ios: 44,
  android: 48,
  default: 44,
});

/**
 * Hook providing dynamic, runtime responsive layout metrics and scaling functions.
 * Automatically updates on device rotation, window resize, or split-screen mode changes.
 */
export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isLandscape = width > height;
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  // Tablet check: shortest dimension >= 600 or current width >= 600 (and not desktop)
  const isTablet =
    !isDesktop && (width >= TABLET_BREAKPOINT || Math.min(width, height) >= TABLET_BREAKPOINT);
  const isSmallDevice = width < 375;
  const isLargeDevice = width >= 412 && !isTablet && !isDesktop;

  // Clamped responsive content width: desktop up to 1360, tablet up to 880, else mobile width
  const contentMaxWidth = isDesktop
    ? clamp(Math.round(width * 0.92), 960, 1360)
    : isTablet
    ? clamp(Math.round(width * 0.85), 600, 880)
    : width;

  // Responsive side margin (16 on phones, 24 on tablets, 32 on desktop)
  const sideMargin = isDesktop
    ? DESKTOP_SIDE_MARGIN
    : isTablet
    ? TABLET_SIDE_MARGIN
    : PHONE_SIDE_MARGIN;

  // Bound scaling helpers using latest reactive dimensions
  const scaleW = (size: number, min?: number, max?: number) => {
    const scaled = (width / BASE_WIDTH) * size;
    const lower = min !== undefined ? min : Math.round(size * 0.78);
    const upper = max !== undefined ? max : Math.round(size * 1.5);
    return Math.round(clamp(scaled, lower, upper));
  };

  const scaleH = (size: number, min?: number, max?: number) => {
    const scaled = (height / BASE_HEIGHT) * size;
    const lower = min !== undefined ? min : Math.round(size * 0.78);
    const upper = max !== undefined ? max : Math.round(size * 1.45);
    return Math.round(clamp(scaled, lower, upper));
  };

  const scaleM = (size: number, factor = 0.5, min?: number, max?: number) => {
    const scaled = size + ((width / BASE_WIDTH) * size - size) * factor;
    const lower = min !== undefined ? min : Math.round(size * 0.82);
    const upper = max !== undefined ? max : Math.round(size * 1.35);
    return Math.round(clamp(scaled, lower, upper));
  };

  return {
    width,
    height,
    insets,
    isLandscape,
    isDesktop,
    isTablet,
    isSmallDevice,
    isLargeDevice,
    contentMaxWidth,
    sideMargin,
    minTouchTarget: MIN_TOUCH_TARGET,
    s: scaleW,
    vs: scaleH,
    ms: scaleM,
  };
}
