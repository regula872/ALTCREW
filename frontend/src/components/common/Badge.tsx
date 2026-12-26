import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, borderRadius, typography } from '../../theme';

interface BadgeProps {
  label: string;
  variant?: 'primary' | 'secondary' | 'accent' | 'outline' | 'neutral' | 'success' | 'warning' | 'error';
  size?: 'sm' | 'md';
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  size = 'md',
  style,
  textStyle,
  icon,
}) => {
  const getContainerStyle = () => {
    const list: ViewStyle[] = [styles.badge];

    if (size === 'sm') list.push(styles.sizeSm);
    else list.push(styles.sizeMd);

    switch (variant) {
      case 'primary':
        list.push(styles.primary);
        break;
      case 'secondary':
        list.push(styles.secondary);
        break;
      case 'accent':
        list.push(styles.accent);
        break;
      case 'outline':
        list.push(styles.outline);
        break;
      case 'neutral':
        list.push(styles.neutral);
        break;
      case 'success':
        list.push(styles.success);
        break;
      case 'warning':
        list.push(styles.warning);
        break;
      case 'error':
        list.push(styles.error);
        break;
    }

    if (style) list.push(style);
    return list;
  };

  const getLabelStyle = () => {
    const list: TextStyle[] = [styles.label];

    if (size === 'sm') list.push(styles.labelSm);
    else list.push(styles.labelMd);

    switch (variant) {
      case 'primary':
        list.push(styles.labelPrimary);
        break;
      case 'secondary':
        list.push(styles.labelSecondary);
        break;
      case 'accent':
        list.push(styles.labelAccent);
        break;
      case 'outline':
        list.push(styles.labelOutline);
        break;
      case 'neutral':
        list.push(styles.labelNeutral);
        break;
      case 'success':
        list.push(styles.labelSuccess);
        break;
      case 'warning':
        list.push(styles.labelWarning);
        break;
      case 'error':
        list.push(styles.labelError);
        break;
    }

    if (textStyle) list.push(textStyle);
    return list;
  };

  return (
    <View style={getContainerStyle()}>
      {icon && <View style={styles.icon}>{icon}</View>}
      <Text style={getLabelStyle()}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  sizeSm: {
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  sizeMd: {
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  icon: {
    marginRight: 4,
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  labelSm: {
    fontSize: 10,
  },
  labelMd: {
    fontSize: 12,
  },
  primary: {
    backgroundColor: colors.primaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 153, 0.4)',
  },
  labelPrimary: {
    color: colors.primary,
  },
  secondary: {
    backgroundColor: colors.secondaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(255, 87, 51, 0.4)',
  },
  labelSecondary: {
    color: colors.secondary,
  },
  accent: {
    backgroundColor: colors.accentBlueMuted,
    borderWidth: 1,
    borderColor: 'rgba(0, 180, 216, 0.4)',
  },
  labelAccent: {
    color: colors.accentBlue,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  labelOutline: {
    color: colors.textSecondary,
  },
  neutral: {
    backgroundColor: colors.surfaceHighlight,
  },
  labelNeutral: {
    color: colors.textPrimary,
  },
  success: {
    backgroundColor: colors.successMuted,
  },
  labelSuccess: {
    color: colors.success,
  },
  warning: {
    backgroundColor: colors.warningMuted,
  },
  labelWarning: {
    color: colors.warning,
  },
  error: {
    backgroundColor: colors.errorMuted,
  },
  labelError: {
    color: colors.error,
  },
});
