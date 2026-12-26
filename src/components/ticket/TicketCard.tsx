import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ticket } from '../../types';
import { colors, borderRadius } from '../../theme';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Ionicons } from '@expo/vector-icons';

interface TicketCardProps {
  ticket: Ticket;
  onViewTicket: () => void;
  onCheckIn?: () => void;
}

export const TicketCard: React.FC<TicketCardProps> = ({
  ticket,
  onViewTicket,
  onCheckIn,
}) => {
  const isCheckedIn = ticket.status === 'checked_in';

  return (
    <View style={styles.card}>
      {/* Top Banner with Event Cover & Title */}
      <View style={styles.header}>
        <Image
          source={{
            uri: ticket.eventCoverImage || 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=600',
          }}
          style={styles.coverImage}
        />
        <View style={styles.headerInfo}>
          <View style={styles.statusBadgeRow}>
            {isCheckedIn ? (
              <Badge label="Checked In ✓" variant="success" size="sm" />
            ) : (
              <Badge label="Upcoming" variant="primary" size="sm" />
            )}
            <Text style={styles.ticketId}>{ticket.id}</Text>
          </View>
          <Text style={styles.title} numberOfLines={2}>
            {ticket.eventTitle}
          </Text>
          <Text style={styles.tierName}>{ticket.ticketTypeName} • {ticket.selectedLevel}</Text>
        </View>
      </View>

      {/* Ticket Details Body */}
      <View style={styles.body}>
        <View style={styles.metaRow}>
          <Ionicons name="calendar-outline" size={14} color={colors.primary} />
          <Text style={styles.metaText}>{ticket.eventDateDisplay} • {ticket.eventTime}</Text>
        </View>
        <View style={styles.metaRow}>
          <Ionicons name="location-outline" size={14} color={colors.primary} />
          <Text style={styles.metaText} numberOfLines={1}>
            {ticket.eventLocation}
          </Text>
        </View>
        {ticket.pacePalName && (
          <View style={styles.metaRow}>
            <Ionicons name="walk-outline" size={14} color={colors.secondary} />
            <Text style={styles.metaText}>
              PacePal: <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{ticket.pacePalName}</Text>
            </Text>
          </View>
        )}
      </View>

      {/* Ticket Actions */}
      <View style={styles.actionRow}>
        <Button
          title="View Ticket"
          onPress={onViewTicket}
          variant="outline"
          size="sm"
          style={styles.actionBtn}
          leftIcon={<Ionicons name="qr-code-outline" size={14} color={colors.primary} />}
        />

        {!isCheckedIn && onCheckIn && (
          <Button
            title="Check In"
            onPress={onCheckIn}
            variant="primary"
            size="sm"
            style={styles.actionBtn}
            leftIcon={<Ionicons name="checkmark-circle-outline" size={14} color={colors.textInverse} />}
          />
        )}
      </View>
    </View>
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
  header: {
    flexDirection: 'row',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    gap: 12,
  },
  coverImage: {
    width: 60,
    height: 75,
    borderRadius: borderRadius.md,
  },
  headerInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  statusBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  ticketId: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    lineHeight: 20,
  },
  tierName: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  body: {
    padding: 14,
    gap: 6,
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
  actionRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    minHeight: 38,
  },
});
