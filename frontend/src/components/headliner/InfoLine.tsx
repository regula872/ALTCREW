import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, typography, borders, spacing } from '../../theme/headliner';
import { Icon, IconName } from './Icon';

export interface InfoLineProps {
  label: string;
  value: string;
  icon?: IconName;
  borderBottom?: boolean;
  style?: ViewStyle;
}

export const InfoLine: React.FC<InfoLineProps> = ({
  label,
  value,
  icon,
  borderBottom = true,
  style,
}) => {
  return (
    <View style={[styles.container, borderBottom && styles.borderBottom, style]}>
      <View style={styles.leftRow}>
        {icon ? (
          <Icon name={icon} size={16} color={colors.labelOnCream} style={styles.icon} />
        ) : null}
        <Text style={styles.label}>{label.toUpperCase()}</Text>
      </View>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  borderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: borders.ruleOnCream,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: 6,
  },
  label: {
    ...typography.meta,
    color: colors.labelOnCream,
  },
  value: {
    ...typography.bodyStrong,
    color: colors.black,
  },
});
