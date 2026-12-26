import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { PacePal } from '../../types';
import { colors, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface PacePalCardProps {
  pacePal: PacePal;
  isSelected: boolean;
  onSelect: () => void;
  showAttendeeNames?: boolean;
}

export const PacePalCard: React.FC<PacePalCardProps> = ({
  pacePal,
  isSelected,
  onSelect,
  showAttendeeNames = true,
}) => {
  const visibleParticipants = pacePal.participants.filter(p => p.isVisible);
  const anonymousCount = pacePal.participants.filter(p => !p.isVisible).length;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onSelect}
      style={[styles.card, isSelected && styles.cardSelected]}
    >
      <View style={styles.headerRow}>
        <View style={styles.pacerInfo}>
          {pacePal.pacerAvatar ? (
            <Image source={{ uri: pacePal.pacerAvatar }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Ionicons name="person" size={16} color={colors.primary} />
            </View>
          )}
          <View>
            <Text style={styles.pacerName}>{pacePal.pacerName}</Text>
            <Text style={styles.pacerRole}>{pacePal.pacerRole}</Text>
          </View>
        </View>

        <View style={styles.levelTag}>
          <Text style={styles.levelText}>{pacePal.levelName}</Text>
        </View>
      </View>

      <Text style={styles.paceDescription}>{pacePal.description}</Text>

      <View style={styles.targetPaceBadge}>
        <Ionicons name="speedometer-outline" size={13} color={colors.primary} />
        <Text style={styles.targetPaceText}>
          Pace Target: {pacePal.targetPaceOrDescription}
        </Text>
      </View>

      {/* Participants & Visibility Breakdown */}
      <View style={styles.participantsSection}>
        <View style={styles.countRow}>
          <Ionicons name="people-outline" size={13} color={colors.textSecondary} />
          <Text style={styles.countText}>
            <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
              {pacePal.currentParticipantCount}
            </Text>{' '}
            runners in this pace group
          </Text>
        </View>

        {showAttendeeNames && (
          <View style={styles.namesWrap}>
            {visibleParticipants.map(p => (
              <View key={p.id} style={styles.namePill}>
                <Text style={styles.namePillText}>{p.name}</Text>
              </View>
            ))}
            {anonymousCount > 0 && (
              <View style={[styles.namePill, styles.anonymousPill]}>
                <Ionicons name="eye-off-outline" size={10} color={colors.textMuted} />
                <Text style={styles.anonymousText}>
                  +{anonymousCount} private
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Selection Indicator */}
      <View style={styles.selectRow}>
        <View style={[styles.checkCircle, isSelected && styles.checkCircleSelected]}>
          {isSelected && <Ionicons name="checkmark" size={14} color={colors.textInverse} />}
        </View>
        <Text style={[styles.selectLabel, isSelected && styles.selectLabelSelected]}>
          {isSelected ? 'Selected PacePal' : 'Choose this PacePal'}
        </Text>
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
    padding: 16,
    marginBottom: 12,
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(0, 229, 153, 0.05)',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  pacerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  avatarFallback: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pacerName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  pacerRole: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  levelTag: {
    backgroundColor: colors.surfaceHighlight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  levelText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  paceDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 10,
  },
  targetPaceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
    gap: 6,
    marginBottom: 12,
  },
  targetPaceText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  participantsSection: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginBottom: 12,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  countText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  namesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  namePill: {
    backgroundColor: colors.surfaceHighlight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  namePillText: {
    fontSize: 11,
    color: colors.textPrimary,
  },
  anonymousPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  anonymousText: {
    fontSize: 10,
    color: colors.textMuted,
  },
  selectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  selectLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  selectLabelSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
});
