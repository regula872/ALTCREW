import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleProp,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';

/**
 * Shared silky 60fps easing curve used across AltCrew transitions.
 */
export const MOTION_EASE = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Directional slide-to-slide / step-to-step transition keyed by `stepKey`.
 */
export const AnimatedStepSlide: React.FC<{
  stepKey: string | number;
  direction?: 'forward' | 'back';
  duration?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}> = ({
  stepKey,
  direction = 'forward',
  duration = 260,
  distance = 28,
  style,
  children,
}) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(direction === 'back' ? -distance : distance)).current;
  const scale = useRef(new Animated.Value(direction === 'back' ? 0.99 : 0.98)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateX.setValue(direction === 'back' ? -distance : distance);
    scale.setValue(direction === 'back' ? 0.99 : 0.98);

    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        easing: MOTION_EASE,
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: 0,
        duration,
        easing: MOTION_EASE,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration,
        easing: MOTION_EASE,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [direction, distance, duration, opacity, scale, stepKey, translateX]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [{ translateX }, { scale }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

/**
 * Subtle staggered opacity + translateY entrance for list rows, option cards, and chips.
 */
export const AnimatedStagger: React.FC<{
  index?: number;
  delayStep?: number;
  duration?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}> = ({
  index = 0,
  delayStep = 40,
  duration = 280,
  distance = 12,
  style,
  children,
}) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(distance)).current;

  useEffect(() => {
    const delay = Math.min(index, 10) * delayStep;
    opacity.setValue(0);
    translateY.setValue(distance);

    const anim = Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration,
          easing: MOTION_EASE,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration,
          easing: MOTION_EASE,
          useNativeDriver: true,
        }),
      ]),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delayStep, distance, duration, index, opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};

/**
 * Spring pop entrance for badges, checkmark icons, and selected indicators.
 */
export const AnimatedPop: React.FC<{
  triggerKey?: string | number | boolean;
  initialScale?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}> = ({ triggerKey = 'pop', initialScale = 0.55, style, children }) => {
  const scale = useRef(new Animated.Value(initialScale)).current;

  useEffect(() => {
    scale.setValue(initialScale);
    const anim = Animated.spring(scale, {
      toValue: 1,
      friction: 6,
      tension: 135,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [initialScale, scale, triggerKey]);

  return (
    <Animated.View style={[style, { transform: [{ scale }] }]}>
      {children}
    </Animated.View>
  );
};

/**
 * Universal tactile spring-press wrapper (scale + opacity).
 */
export const AnimatedPress: React.FC<{
  onPress?: () => void;
  disabled?: boolean;
  scaleTo?: number;
  opacityTo?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  accessibilityRole?: 'button' | 'tab' | 'link' | 'none';
  accessibilityLabel?: string;
  children: React.ReactNode;
}> = ({
  onPress,
  disabled = false,
  scaleTo = 0.975,
  opacityTo = 0.9,
  style,
  contentStyle,
  accessibilityRole = 'button',
  accessibilityLabel,
  children,
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: scaleTo,
        speed: 45,
        bounciness: 0,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: opacityTo,
        duration: 80,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        speed: 34,
        bounciness: 4,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        activeOpacity={0.96}
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        style={contentStyle}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
};
