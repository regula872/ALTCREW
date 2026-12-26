import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { AltEvent } from '../../types';
import { colors, borderRadius } from '../../theme';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Ionicons } from '@expo/vector-icons';

interface EventCardProps {
  event: AltEvent;
  onPress: () => void;
}

export const EventCard: React.FC<EventCardProps> = ({ event, onPress }) => {
  const minPrice = Math.min(...event.ticketTypes.map(t => t.price));
  const priceDisplay = minPrice === 0 ? 'Free' : `₹${minPrice}`;

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={styles.card}
    >
      {/* 4:5 Aspect Cover Image */}
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: event.coverImage || 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=600' }}
          style={styles.coverImage}
          resizeMode="cover"
        />

        {/* Distance Pill — STRICT CLOSEST-FIRST HIGHLIGHT */}
        <View style={styles.distanceBadge}>
          <Ionicons name="navigate" size={11} color={colors.textInverse} />
          <Text style={styles.distanceText}>{event.distanceKm} km away</Text>
        </View>

        {/* Activity & Date badges */}
        <View style={styles.badgeRow}>
          <Badge
            label={event.activity}
            variant="neutral"
            size="sm"
            style={styles.activityBadge}
          />
        </View>

        {/* Price tag */}
        <View style={styles.priceBadge}>
          <Text style={styles.priceText}>{priceDisplay}</Text>
        </View>
      </View>

      {/* Event Details Content */}
      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {event.title}
        </Text>

        <View style={styles.communityRow}>
          <Ionicons name="people" size={13} color={colors.primary} />
          <Text style={styles.communityName} numberOfLines={1}>
            {event.communityName}
          </Text>
        </View>

        {/* Date, Time, Location rows */}
        <View style={styles.metaContainer}>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
            <Text style={styles.metaText}>{event.dateDisplay} • {event.time}</Text>
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
            <Text style={styles.metaText} numberOfLines={1}>
              {event.meetingPoint}
            </Text>
          </View>
        </View>

        {/* Footer: Attendee Count + [View Event] */}
        <View style={styles.footerRow}>
          <View style={styles.attendeeCountBox}>
            <View style={styles.attendeeDots}>
              <View style={[styles.avatarDot, { backgroundColor: '#00E599' }]} />
              <View style={[styles.avatarDot, { backgroundColor: '#00B4D8', marginLeft: -6 }]} />
              <View style={[styles.avatarDot, { backgroundColor: '#FF5733', marginLeft: -6 }]} />
            </View>
            <Text style={styles.attendeeText}>
              <Text style={{ fontWeight: '800', color: colors.textPrimary }}>
                {event.attendeeCount}
              </Text>{' '}
              attending
            </Text>
          </View>

          <Button
            title="View Event"
            onPress={onPress}
            size="sm"
            variant="outline"
            style={styles.viewBtn}
            textStyle={{ fontSize: 13 }}
            rightIcon={<Ionicons name="chevron-forward" size={14} color={colors.primary} />}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: 16,
    overflow: 'hidden',
  },
  imageContainer: {
    width: '100%',
    height: 240, // Elegant vertical presence
    backgroundColor: colors.surfaceHighlight,
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  distanceBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  distanceText: {
    color: colors.textInverse,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  badgeRow: {
    position: 'absolute',
    bottom: 12,
    left: 12,
  },
  activityBadge: {
    backgroundColor: 'rgba(11, 13, 17, 0.75)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
  },
  priceBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(11, 13, 17, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  priceText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 12,
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    lineHeight: 24,
    marginBottom: 4,
  },
  communityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  communityName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  metaContainer: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    padding: 10,
    gap: 6,
    marginBottom: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    fontSize: 12,
    color: colors.textSecondary,
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  attendeeCountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  attendeeDots: {
    flexDirection: 'row',
  },
  avatarDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  attendeeText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  viewBtn: {
    minHeight: 34,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
});
