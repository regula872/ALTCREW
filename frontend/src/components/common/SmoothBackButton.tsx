import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  ViewStyle,
  StyleProp,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme';

interface SmoothBackButtonProps {
  onPress: () => void;
  color?: string;
  size?: number;
  iconName?: 'chevron-back' | 'arrow-back' | 'close';
  style?: StyleProp<ViewStyle>;
  variant?: 'cream' | 'dark' | 'transparent';
  accessibilityLabel?: string;
}

/**
 * High-performance smooth back button with physics-based spring feedback
 * and generous hit slop for frictionless mobile touch control.
 */
export const SmoothBackButton: React.FC<SmoothBackButtonProps> = ({
  onPress,
  color,
  size = 20,
  iconName = 'chevron-back',
  style,
  variant = 'cream',
  accessibilityLabel = 'Go back',
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 0.88,
        friction: 6,
        tension: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0.75,
        duration: 90,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 240,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const defaultColor =
    color ||
    (variant === 'cream'
      ? '#08090C'
      : variant === 'dark'
      ? '#FFF2DC'
      : colors.textPrimary);

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      style={({ pressed }) => [styles.wrapper]}
    >
      <Animated.View
        style={[
          styles.base,
          variant === 'cream' && styles.variantCream,
          variant === 'dark' && styles.variantDark,
          variant === 'transparent' && styles.variantTransparent,
          {
            transform: [{ scale: scaleAnim }],
            opacity: opacityAnim,
          },
          style,
        ]}
      >
        <Ionicons name={iconName} size={size} color={defaultColor} />
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  base: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  variantCream: {
    backgroundColor: '#FFF2DC',
    borderWidth: 1,
    borderColor: '#E8DEC8',
  },
  variantDark: {
    backgroundColor: '#1E222D',
    borderWidth: 1,
    borderColor: '#2F3545',
  },
  variantTransparent: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    elevation: 0,
    shadowOpacity: 0,
  },
});
