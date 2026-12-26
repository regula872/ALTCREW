import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { EventLevel } from '../../types';
import { colors, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface LevelSelectorProps {
  levels: EventLevel[];
  selectedLevelId: string;
  onSelectLevel: (level: EventLevel) => void;
}

export const LevelSelector: React.FC<LevelSelectorProps> = ({
  levels,
  selectedLevelId,
  onSelectLevel,
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Select Event Level</Text>
      <Text style={styles.hintText}>
        Level belongs to this ticket only and applies to event pacing.
      </Text>

      <View style={styles.list}>
        {levels.map(lvl => {
          const isSelected = lvl.id === selectedLevelId;
          return (
            <TouchableOpacity
              key={lvl.id}
              activeOpacity={0.75}
              onPress={() => onSelectLevel(lvl)}
              style={[styles.levelItem, isSelected && styles.levelItemSelected]}
            >
              <View style={styles.radioIndicator}>
                <View
                  style={[
                    styles.radioOuter,
                    isSelected && styles.radioOuterSelected,
                  ]}
                >
                  {isSelected && <View style={styles.radioInner} />}
                </View>
              </View>

              <View style={styles.textWrap}>
                <Text
                  style={[
                    styles.levelName,
                    isSelected && styles.levelNameSelected,
                  ]}
                >
                  {lvl.name}
                </Text>
                {lvl.description && (
                  <Text style={styles.levelDesc}>{lvl.description}</Text>
                )}
              </View>

              {isSelected && (
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  hintText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  list: {
    gap: 8,
  },
  levelItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  levelItemSelected: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(0, 229, 153, 0.06)',
  },
  radioIndicator: {
    marginRight: 12,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: colors.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  textWrap: {
    flex: 1,
  },
  levelName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  levelNameSelected: {
    color: colors.primary,
  },
  levelDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
