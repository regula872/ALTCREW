import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
  View,
} from 'react-native';
import { colors, radius, typography, spacing, borders } from '../../theme/headliner';

export type ButtonVariant =
  | 'cream'
  | 'black'
  | 'orange'
  | 'outline'
  | 'outline-cream'
  | 'danger';

export interface ButtonProps {
  label?: string;
  title?: string;
  onPress: () => void;
  variant?: ButtonVariant;
  arrow?: boolean;
  full?: boolean;
  disabled?: boolean;
  loading?: boolean;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
  textStyle?: TextStyle;
  accessibilityLabel?: string;
  testID?: string;
}

export const Button: React.FC<ButtonProps> = ({
  label,
  title,
  onPress,
  variant = 'cream',
  arrow = false,
  full = true,
  disabled = false,
  loading = false,
  size,
  style,
  textStyle,
  accessibilityLabel,
  testID,
}) => {
  const resolvedLabel = label || title || '';

  const getContainerStyle = (): ViewStyle => {
    switch (variant) {
      case 'cream':
        return {
          backgroundColor: disabled ? colors.labelOnCream : colors.cream,
        };
      case 'black':
        return {
          backgroundColor: colors.black,
        };
      case 'orange':
        return {
          backgroundColor: disabled ? colors.labelOnCream : colors.orange,
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderWidth: borders.standard,
          borderColor: colors.black,
        };
      case 'outline-cream':
        return {
          backgroundColor: 'transparent',
          borderWidth: borders.standard,
          borderColor: colors.cream,
        };
      case 'danger':
        return {
          backgroundColor: colors.red,
        };
      default:
        return {
          backgroundColor: colors.cream,
        };
    }
  };

  const getTextStyle = (): TextStyle => {
    switch (variant) {
      case 'cream':
      case 'orange':
        return {
          color: colors.black,
        };
      case 'black':
      case 'outline-cream':
      case 'danger':
        return {
          color: colors.cream,
        };
      case 'outline':
        return {
          color: colors.black,
        };
      default:
        return {
          color: colors.black,
        };
    }
  };

  const isOutlineCream = variant === 'outline-cream';

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || resolvedLabel}
      testID={testID}
      style={[
        styles.base,
        full && styles.full,
        getContainerStyle(),
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'cream' || variant === 'orange' ? colors.black : colors.cream}
        />
      ) : (
        <View style={styles.contentRow}>
          <Text
            style={[
              isOutlineCream ? styles.outlineCreamText : styles.text,
              getTextStyle(),
              textStyle,
            ]}
          >
            {resolvedLabel}
            {arrow ? '  →' : ''}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    height: 56,
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.gutter,
  },
  full: {
    width: '100%',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    ...typography.button,
    color: colors.black, // explicit fallback so Android doesn't render white
  },
  outlineCreamText: {
    fontFamily: typography.bodyStrong.fontFamily,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0,
  },
  disabled: {
    opacity: 0.5,
  },
});
