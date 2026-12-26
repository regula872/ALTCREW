import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { colors, radius, typography, spacing, borders } from '../../theme/headliner';
import { MiniPoster, MiniPosterColor } from './MiniPoster';

export interface EventCardProps {
  title: string;
  date: string;
  location: string;
  price?: string;
  posterColor?: MiniPosterColor;
  onPress?: () => void;
  style?: ViewStyle;
}

export const EventCard: React.FC<EventCardProps> = ({
  title,
  date,
  location,
  price,
  posterColor = 'cobalt',
  onPress,
  style,
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[styles.card, style]}
    >
      <View style={styles.contentRow}>
        <MiniPoster color={posterColor} width={76} height={84} />
        <View style={styles.detailsCol}>
          <Text style={styles.dateMeta}>{date.toUpperCase()}</Text>
          <Text numberOfLines={2} style={styles.title}>
            {title.toUpperCase()}
          </Text>
          <Text numberOfLines={1} style={styles.location}>
            {location}
          </Text>
        </View>
      </View>

      {price ? (
        <View style={styles.footerRow}>
          <View style={styles.pricePill}>
            <Text style={styles.priceText}>{price}</Text>
          </View>
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cream,
    borderRadius: radius.card,
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  detailsCol: {
    flex: 1,
  },
  dateMeta: {
    ...typography.meta,
    color: colors.labelOnCream,
    marginBottom: 4,
  },
  title: {
    ...typography.cardTitle,
    color: colors.black,
    marginBottom: 4,
  },
  location: {
    ...typography.info,
    color: colors.labelOnCream,
  },
  footerRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  pricePill: {
    backgroundColor: colors.orange,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: borders.standard,
    borderColor: colors.black,
  },
  priceText: {
    ...typography.chip,
    color: colors.black,
  },
});

export default EventCard;
