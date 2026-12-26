import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { colors, radius, typography, spacing, borders } from '../../theme/headliner';
import { Button } from './Button';

export interface PromoCardProps {
  title: string;
  subtitle: string;
  ctaLabel?: string;
  onPressCTA?: () => void;
  style?: ViewStyle;
}

export const PromoCard: React.FC<PromoCardProps> = ({
  title,
  subtitle,
  ctaLabel = 'LEARN MORE',
  onPressCTA,
  style,
}) => {
  return (
    <View style={[styles.card, style]}>
      <Text style={styles.title}>{title.toUpperCase()}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      {onPressCTA ? (
        <Button
          label={ctaLabel}
          onPress={onPressCTA}
          variant="black"
          arrow={true}
          style={styles.btn}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cream,
    borderRadius: radius.card,
    padding: spacing.gutter,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.cardTitle,
    color: colors.black,
    marginBottom: 8,
  },
  subtitle: {
    ...typography.body,
    color: colors.labelOnCream,
    marginBottom: 16,
  },
  btn: {
    height: 48,
  },
});
