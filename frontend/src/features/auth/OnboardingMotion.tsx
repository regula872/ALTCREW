import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleProp,
  ViewStyle,
} from 'react-native';

export const EDITORIAL_EASING = Easing.bezier(0.22, 1, 0.36, 1);

export function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (enabled) => {
      if (mounted) setReduceMotion(Boolean(enabled));
    });

    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);

  return reduceMotion;
}

export interface OnboardingRevealProps {
  index?: number;
  delayStep?: number;
  distanceY?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export const OnboardingReveal: React.FC<OnboardingRevealProps> = ({
  index = 0,
  delayStep = 46,
  distanceY = 16,
  duration = 320,
  style,
  children,
}) => {
  const reduceMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(reduceMotion ? 0 : distanceY)).current;
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0.985)).current;

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      scale.setValue(1);
      return;
    }

    const delay = index * delayStep;
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: EDITORIAL_EASING,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: duration + 20,
        delay,
        easing: EDITORIAL_EASING,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: duration + 20,
        delay,
        easing: EDITORIAL_EASING,
        useNativeDriver: true,
      }),
    ]);

    anim.start();
    return () => anim.stop();
  }, [index, delayStep, duration, reduceMotion, opacity, translateY, scale]);

  const animatedStyle = useMemo(
    () =>
      reduceMotion
        ? undefined
        : {
            opacity,
            transform: [{ translateY }, { scale }],
          },
    [reduceMotion, opacity, translateY, scale]
  );

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
};

/**
 * Focuses an input after the screen transition settles so the Android soft keyboard
 * resize does not collide with and stutter the navigation animation.
 */
export function useDelayedFocus(
  inputRef: React.RefObject<any>,
  delayMs = 310,
  enabled = true
): void {
  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => {
      inputRef.current?.focus?.();
    }, delayMs);
    return () => clearTimeout(timer);
  }, [inputRef, delayMs, enabled]);
}
