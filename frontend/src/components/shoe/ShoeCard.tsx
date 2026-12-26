import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Shoe } from '../../types';
import { colors, borderRadius } from '../../theme';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Ionicons } from '@expo/vector-icons';

interface ShoeCardProps {
  shoe: Shoe;
  onLogRun: () => void;
  onSetCurrent?: () => void;
}

export const ShoeCard: React.FC<ShoeCardProps> = ({
  shoe,
  onLogRun,
  onSetCurrent,
}) => {
  const percentWear = Math.min(100, Math.round((shoe.distanceKm / shoe.wearThresholdKm) * 100));
  const isNearLimit = percentWear >= 80;
  const isOverLimit = percentWear >= 100;

  const getMeterColor = () => {
    if (isOverLimit) return colors.error;
    if (isNearLimit) return colors.warning;
    return colors.primary;
  };

  return (
    <View style={[styles.card, shoe.isCurrent && styles.cardCurrent]}>
      {/* Header Row */}
      <View style={styles.topRow}>
        <View style={styles.brandInfo}>
          <Text style={styles.nickname}>{shoe.nickname}</Text>
          <Text style={styles.model}>
            {shoe.brand} {shoe.model}
          </Text>
        </View>

        {shoe.isCurrent ? (
          <Badge label="Active Rotation" variant="primary" size="sm" />
        ) : (
          onSetCurrent && (
            <TouchableOpacity onPress={onSetCurrent} style={styles.setBtn}>
              <Text style={styles.setBtnText}>Set Active</Text>
            </TouchableOpacity>
          )
        )}
      </View>

      {/* Wear & Distance Meter */}
      <View style={styles.statsContainer}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Current Distance</Text>
          <Text style={styles.statValue}>
            {shoe.distanceKm}{' '}
            <Text style={{ fontSize: 13, color: colors.textSecondary }}>KM</Text>
          </Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Wear Threshold</Text>
          <Text style={styles.statValue}>
            {shoe.wearThresholdKm}{' '}
            <Text style={{ fontSize: 13, color: colors.textSecondary }}>KM</Text>
          </Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressSection}>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressBar,
              { width: `${percentWear}%`, backgroundColor: getMeterColor() },
            ]}
          />
        </View>
        <View style={styles.progressLabelRow}>
          <Text style={styles.progressLabel}>{percentWear}% Life Consumed</Text>
          <Text
            style={[
              styles.progressRemaining,
              { color: isOverLimit ? colors.error : colors.textSecondary },
            ]}
          >
            {isOverLimit
              ? 'Exceeded Threshold - Retire Soon'
              : `${Math.max(0, Math.round(shoe.wearThresholdKm - shoe.distanceKm))} KM Remaining`}
          </Text>
        </View>
      </View>

      {/* Recent runs summary */}
      {shoe.runs && shoe.runs.length > 0 && (
        <View style={styles.recentRunBox}>
          <Ionicons name="time-outline" size={13} color={colors.textSecondary} />
          <Text style={styles.recentRunText}>
            Last run: {shoe.runs[0].distance} {shoe.runs[0].unit} on {shoe.runs[0].date}
          </Text>
        </View>
      )}

      {/* Log Run Button */}
      <Button
        title="Log Run"
        onPress={onLogRun}
        variant="secondary"
        size="sm"
        style={styles.logBtn}
        leftIcon={<Ionicons name="add-circle-outline" size={16} color={colors.primary} />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 16,
  },
  cardCurrent: {
    borderColor: 'rgba(0, 229, 153, 0.5)',
    backgroundColor: 'rgba(20, 23, 31, 0.95)',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  brandInfo: {
    flex: 1,
    marginRight: 10,
  },
  nickname: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  model: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  setBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.surfaceHighlight,
  },
  setBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    padding: 12,
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.border,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  progressSection: {
    marginBottom: 14,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceHighlight,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  progressRemaining: {
    fontSize: 11,
    fontWeight: '600',
  },
  recentRunBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
    backgroundColor: colors.surfaceHighlight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  recentRunText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  logBtn: {
    width: '100%',
  },
});
