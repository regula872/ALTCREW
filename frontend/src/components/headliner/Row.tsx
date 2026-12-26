import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { colors, typography, borders, spacing } from '../../theme/headliner';
import { Icon, IconName } from './Icon';

export interface RowProps {
  title: string;
  subtitle?: string;
  leftIcon?: IconName;
  rightText?: string;
  showChevron?: boolean;
  borderBottom?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
}

export const Row: React.FC<RowProps> = ({
  title,
  subtitle,
  leftIcon,
  rightText,
  showChevron = true,
  borderBottom = true,
  onPress,
  style,
}) => {
  const content = (
    <View style={[styles.container, borderBottom && styles.borderBottom, style]}>
      <View style={styles.leftCol}>
        {leftIcon ? (
          <Icon name={leftIcon} size={20} color={colors.black} style={styles.leftIcon} />
        ) : null}
        <View style={styles.textCol}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>

      <View style={styles.rightCol}>
        {rightText ? <Text style={styles.rightText}>{rightText}</Text> : null}
        {showChevron ? (
          <Icon name="chevron" size={18} color={colors.labelOnCream} style={styles.chevron} />
        ) : null}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  borderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: borders.ruleOnCream,
  },
  leftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  leftIcon: {
    marginRight: 12,
  },
  textCol: {
    flex: 1,
  },
  title: {
    ...typography.bodyStrong,
    color: colors.black,
  },
  subtitle: {
    ...typography.meta,
    color: colors.labelOnCream,
    marginTop: 2,
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rightText: {
    ...typography.meta,
    color: colors.labelOnCream,
  },
  chevron: {
    marginLeft: 4,
  },
});

export default Row;
