import React from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { colors, radius, spacing, borders } from '../../theme/headliner';
import { Icon, IconName } from './Icon';

export interface IconButtonProps {
  icon: IconName;
  onPress: () => void;
  size?: number;
  iconSize?: number;
  variant?: 'cream' | 'black' | 'orange' | 'outline' | 'clear';
  accessibilityLabel: string;
  style?: ViewStyle;
  disabled?: boolean;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  onPress,
  size = 44,
  iconSize = 20,
  variant = 'cream',
  accessibilityLabel,
  style,
  disabled = false,
}) => {
  const getContainerStyle = (): ViewStyle => {
    switch (variant) {
      case 'cream':
        return {
          backgroundColor: colors.cream,
        };
      case 'black':
        return {
          backgroundColor: colors.black,
        };
      case 'orange':
        return {
          backgroundColor: colors.orange,
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderWidth: borders.standard,
          borderColor: colors.cream,
        };
      case 'clear':
        return {
          backgroundColor: 'transparent',
        };
      default:
        return {
          backgroundColor: colors.cream,
        };
    }
  };

  const getIconColor = (): string => {
    switch (variant) {
      case 'cream':
      case 'orange':
        return colors.black;
      case 'black':
      case 'outline':
      case 'clear':
        return colors.cream;
      default:
        return colors.black;
    }
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        getContainerStyle(),
        style,
      ]}
    >
      <Icon name={icon} size={iconSize} color={getIconColor()} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: spacing.minTouchTarget,
    minHeight: spacing.minTouchTarget,
  },
});
