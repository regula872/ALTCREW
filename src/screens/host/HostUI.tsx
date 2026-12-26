import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
  ActivityIndicator,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { HOST_COLORS, HOST_FONTS, HOST_METRICS } from './hostDesign';

/**
 * 3D depth-settle entrance wrapper for Host Mode screens (useNativeDriver: true).
 */
export const HostFadeScreen: React.FC<{
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  duration?: number;
}> = ({ children, style, duration = 260 }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(14)).current;
  const scale = useRef(new Animated.Value(0.985)).current;
  const rotateX = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(14);
    scale.setValue(0.985);
    rotateX.setValue(1);
    const ease = Easing.bezier(0.16, 1, 0.3, 1);
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        easing: ease,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        easing: ease,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration,
        easing: ease,
        useNativeDriver: true,
      }),
      Animated.timing(rotateX, {
        toValue: 0,
        duration,
        easing: ease,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [duration, opacity, rotateX, scale, translateY]);

  const tiltDeg = rotateX.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '5deg'],
  });

  return (
    <Animated.View
      style={[
        styles.fadeWrap,
        style,
        {
          opacity,
          transform: [
            { perspective: 1100 },
            { translateY },
            { rotateX: tiltDeg },
            { scale },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

export type HostPillVariant = 'paper' | 'dark' | 'card' | 'outline' | 'danger';

export interface HostPillButtonProps {
  label: string;
  onPress: () => void;
  variant?: HostPillVariant;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

/**
 * 56px fully-round Host Mode pill button with tactile press scale (1 -> 0.975)
 * and opacity (1 -> 0.9). `style` is applied to the outer Animated.View so flex
 * row layouts work reliably.
 */
export const HostPillButton: React.FC<HostPillButtonProps> = ({
  label,
  onPress,
  variant = 'paper',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  style,
  textStyle,
  accessibilityLabel,
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const pressDepth = useRef(new Animated.Value(0)).current;
  const isDisabled = disabled || loading;

  const animateIn = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 0.962,
        useNativeDriver: true,
        speed: 45,
        bounciness: 0,
      }),
      Animated.timing(pressDepth, {
        toValue: 1,
        duration: 85,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0.9,
        duration: 80,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const animateOut = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 34,
        bounciness: 4,
      }),
      Animated.timing(pressDepth, {
        toValue: 0,
        duration: 130,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const pressRotateX = pressDepth.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '7deg'],
  });
  const pressTranslateY = pressDepth.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1.5],
  });

  const bgColor =
    variant === 'paper'
      ? HOST_COLORS.paper
      : variant === 'dark'
      ? HOST_COLORS.black
      : variant === 'card'
      ? HOST_COLORS.card
      : variant === 'danger'
      ? '#DC2626'
      : 'transparent';

  const fgColor =
    variant === 'paper'
      ? HOST_COLORS.black
      : variant === 'outline'
      ? HOST_COLORS.paper
      : HOST_COLORS.paper;

  const borderWidth = variant === 'outline' || variant === 'card' || variant === 'dark' ? 1 : 0;
  const borderColor =
    variant === 'outline'
      ? 'rgba(243,244,242,0.28)'
      : variant === 'card' || variant === 'dark'
      ? HOST_COLORS.cardBorder
      : 'transparent';

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: isDisabled ? Animated.multiply(opacity, 0.45) : opacity,
          transform: [
            { perspective: 600 },
            { rotateX: pressRotateX },
            { translateY: pressTranslateY },
            { scale },
          ],
        },
      ]}
    >
      <TouchableOpacity
        onPress={onPress}
        onPressIn={animateIn}
        onPressOut={animateOut}
        disabled={isDisabled}
        activeOpacity={0.95}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || label}
        style={[
          styles.pillBtn,
          {
            backgroundColor: bgColor,
            borderWidth,
            borderColor,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={fgColor} />
        ) : (
          <View style={styles.pillRow}>
            {leftIcon && <Ionicons name={leftIcon} size={18} color={fgColor} style={styles.pillIcon} />}
            <Text style={[styles.pillText, { color: fgColor }, textStyle]} numberOfLines={1}>
              {label}
            </Text>
            {rightIcon && <Ionicons name={rightIcon} size={18} color={fgColor} style={styles.pillIcon} />}
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

export interface HostTopHeaderProps {
  onBack?: () => void;
  onClose?: () => void;
  currentStep?: number;
  totalSteps?: number;
  title?: string;
  rightText?: string;
  onRightPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Circular back/close controls with optional segmented progress bar.
 */
export const HostTopHeader: React.FC<HostTopHeaderProps> = ({
  onBack,
  onClose,
  currentStep,
  totalSteps = 0,
  title,
  rightText,
  onRightPress,
  style,
}) => {
  const showSegments = typeof currentStep === 'number' && totalSteps > 0;
  const clamped = showSegments ? Math.max(0, Math.min(totalSteps, currentStep || 0)) : 0;

  return (
    <View style={[styles.headerRow, style]}>
      {onBack ? (
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.8}
          style={styles.headerCircle}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={20} color={HOST_COLORS.paper} />
        </TouchableOpacity>
      ) : (
        <View style={styles.headerSpacer} />
      )}

      {showSegments ? (
        <View style={styles.segmentsRow}>
          {Array.from({ length: totalSteps }).map((_, idx) => (
            <View
              key={`h-seg-${idx}`}
              style={[styles.segment, idx < clamped && styles.segmentActive]}
            />
          ))}
        </View>
      ) : title ? (
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
      ) : (
        <View style={{ flex: 1 }} />
      )}

      {onClose ? (
        <TouchableOpacity
          onPress={onClose}
          activeOpacity={0.8}
          style={styles.headerCircle}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Ionicons name="close" size={20} color={HOST_COLORS.paper} />
        </TouchableOpacity>
      ) : rightText && onRightPress ? (
        <TouchableOpacity
          onPress={onRightPress}
          activeOpacity={0.75}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.headerRightText}>{rightText}</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.headerSpacer} />
      )}
    </View>
  );
};

/**
 * Inline validation / API error line for dark (#FF9A8F) or paper (#B3261E) surfaces.
 */
export const HostErrorLine: React.FC<{
  message?: string | null;
  onPaper?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({ message, onPaper = false, style }) => {
  if (!message) return null;
  const color = onPaper ? HOST_COLORS.errorOnPaper : HOST_COLORS.errorOnBlack;
  return (
    <View style={[styles.errorRow, style]}>
      <Ionicons name="alert-circle" size={15} color={color} />
      <Text style={[styles.errorText, { color }]}>{message}</Text>
    </View>
  );
};

/**
 * Paper payout slip card with dashed separator, optional angled rubber stamp,
 * and perforated triangular bottom teeth.
 */
export const HostPayoutSlip: React.FC<{
  children: React.ReactNode;
  stampLabel?: string;
  stampColor?: string;
  showDivider?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({
  children,
  stampLabel,
  stampColor = HOST_COLORS.successOnPaper,
  showDivider = true,
  style,
}) => {
  const teethCount = 18;
  const toothW = 340 / teethCount;
  let teethPath = 'M0,0 L340,0 L340,2 ';
  for (let i = teethCount - 1; i >= 0; i--) {
    const xRight = (i + 1) * toothW;
    const xMid = xRight - toothW / 2;
    const xLeft = i * toothW;
    teethPath += `L${xMid.toFixed(1)},12 L${xLeft.toFixed(1)},2 `;
  }
  teethPath += 'Z';

  return (
    <View style={[styles.slipOuter, style]}>
      <View style={styles.slipBody}>
        {stampLabel ? (
          <View style={[styles.stampBadge, { borderColor: stampColor }]}>
            <Text style={[styles.stampText, { color: stampColor }]}>
              {stampLabel.toUpperCase()}
            </Text>
          </View>
        ) : null}
        {children}
        {showDivider && <View style={styles.slipDashed} />}
      </View>
      <View style={styles.teethWrap} pointerEvents="none">
        <Svg width="100%" height={12} viewBox="0 0 340 12" preserveAspectRatio="none">
          <Path d={teethPath} fill={HOST_COLORS.paper} />
        </Svg>
      </View>
    </View>
  );
};

/**
 * Paper ticket stub card with top/bottom circular notches and vertical dashed divider.
 */
export const HostTicketStubCard: React.FC<{
  left: React.ReactNode;
  right: React.ReactNode;
  notchBg?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}> = ({
  left,
  right,
  notchBg = HOST_COLORS.black,
  onPress,
  style,
}) => {
  const content = (
    <View style={[styles.stubCard, style]}>
      <View style={styles.stubLeft}>{left}</View>
      <View style={styles.stubDividerWrap}>
        <View style={[styles.stubNotchTop, { backgroundColor: notchBg }]} />
        <View style={styles.stubDashedVert} />
        <View style={[styles.stubNotchBottom, { backgroundColor: notchBg }]} />
      </View>
      <View style={styles.stubRight}>{right}</View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.86}>
        {content}
      </TouchableOpacity>
    );
  }
  return content;
};

/**
 * Minimalist Host spinner.
 */
export const HostSpinner: React.FC<{
  size?: 'small' | 'large';
  color?: string;
  style?: StyleProp<ViewStyle>;
}> = ({ size = 'small', color = HOST_COLORS.paper, style }) => (
  <View style={[styles.spinnerWrap, style]}>
    <ActivityIndicator size={size} color={color} />
  </View>
);

/**
 * Spring circular checkmark pop badge with optional expanding ripple ring.
 */
export const HostCheckPop: React.FC<{
  size?: number;
  bgColor?: string;
  iconColor?: string;
  showRipple?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({
  size = 56,
  bgColor = HOST_COLORS.paper,
  iconColor = HOST_COLORS.black,
  showRipple = false,
  style,
}) => {
  const scale = useRef(new Animated.Value(0.35)).current;
  const flipY = useRef(new Animated.Value(1)).current;
  const rippleScale = useRef(new Animated.Value(0.85)).current;
  const rippleOpacity = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    scale.setValue(0.35);
    flipY.setValue(1);
    const anim = Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.timing(flipY, {
        toValue: 0,
        duration: 380,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
    ]);
    anim.start();

    if (showRipple) {
      const ripple = Animated.parallel([
        Animated.timing(rippleScale, {
          toValue: 1.75,
          duration: 700,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(rippleOpacity, {
          toValue: 0,
          duration: 700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]);
      ripple.start();
    }
  }, [flipY, rippleOpacity, rippleScale, scale, showRipple]);

  const rotateY = flipY.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-90deg'],
  });

  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      {showRipple && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 2,
            borderColor: bgColor,
            opacity: rippleOpacity,
            transform: [{ scale: rippleScale }],
          }}
        />
      )}
      <Animated.View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bgColor,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ perspective: 600 }, { rotateY }, { scale }],
        }}
      >
        <Ionicons name="checkmark" size={Math.round(size * 0.54)} color={iconColor} />
      </Animated.View>
    </View>
  );
};

/**
 * Smooth continuous horizontal running progress line.
 */
export const HostRunningLine: React.FC<{
  width?: number;
  height?: number;
  trackColor?: string;
  barColor?: string;
  style?: StyleProp<ViewStyle>;
}> = ({
  width = 160,
  height = 3,
  trackColor = 'rgba(243,244,242,0.16)',
  barColor = HOST_COLORS.paper,
  style,
}) => {
  const translateX = useRef(new Animated.Value(-width * 0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(translateX, {
          toValue: width,
          duration: 1050,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(translateX, {
          toValue: -width * 0.45,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [translateX, width]);

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: height / 2,
          backgroundColor: trackColor,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Animated.View
        style={{
          width: width * 0.45,
          height,
          borderRadius: height / 2,
          backgroundColor: barColor,
          transform: [{ translateX }],
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  fadeWrap: {
    flex: 1,
  },
  pillBtn: {
    width: '100%',
    height: HOST_METRICS.buttonHeight,
    borderRadius: HOST_METRICS.buttonRadius,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    overflow: 'hidden',
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    maxWidth: '100%',
  },
  pillIcon: {
    flexShrink: 0,
  },
  pillText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 15,
    letterSpacing: -0.1,
    flexShrink: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 12,
  },
  headerCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  segmentsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 4,
  },
  segment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#2A2B2F',
  },
  segmentActive: {
    backgroundColor: HOST_COLORS.paper,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: HOST_FONTS.bold,
    fontSize: 15,
    color: HOST_COLORS.paper,
  },
  headerRightText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 14,
    color: HOST_COLORS.paper,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  errorText: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 13,
    lineHeight: 18,
    flexShrink: 1,
  },
  slipOuter: {
    width: '100%',
  },
  slipBody: {
    backgroundColor: HOST_COLORS.paper,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  stampBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    borderWidth: 2,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    transform: [{ rotate: '-9deg' }],
    opacity: 0.9,
  },
  stampText: {
    fontFamily: HOST_FONTS.extrabold,
    fontSize: 10.5,
    letterSpacing: 1.2,
  },
  slipDashed: {
    marginTop: 16,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: HOST_COLORS.dividerOnPaper,
  },
  teethWrap: {
    height: 12,
    width: '100%',
    marginTop: -1,
  },
  stubCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 20,
    minHeight: 84,
    overflow: 'hidden',
  },
  stubLeft: {
    flex: 1,
    paddingVertical: 14,
    paddingLeft: 18,
    paddingRight: 10,
    justifyContent: 'center',
  },
  stubDividerWrap: {
    width: 18,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stubNotchTop: {
    width: 16,
    height: 8,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  stubNotchBottom: {
    width: 16,
    height: 8,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  stubDashedVert: {
    flex: 1,
    width: 1,
    borderLeftWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#C5C6C0',
    marginVertical: 4,
  },
  stubRight: {
    minWidth: 94,
    paddingVertical: 14,
    paddingRight: 16,
    paddingLeft: 8,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  spinnerWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
