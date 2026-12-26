import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { ActivityType, DiscoveryFilterState } from '../../types';
import { colors, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface FilterBarProps {
  filters: DiscoveryFilterState;
  onChangeFilters: (filters: DiscoveryFilterState) => void;
  onOpenDetailedFilter: () => void;
  activeFilterCount: number;
}

const ACTIVITIES: ActivityType[] = [
  'Running',
  'Walking',
  'Cycling',
  'Trail Running',
  'Hiking',
];

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onChangeFilters,
  onOpenDetailedFilter,
  activeFilterCount,
}) => {
  const toggleActivity = (act: ActivityType) => {
    if (filters.activity === act) {
      onChangeFilters({ ...filters, activity: undefined });
    } else {
      onChangeFilters({ ...filters, activity: act });
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Full Filter button */}
        <TouchableOpacity
          onPress={onOpenDetailedFilter}
          style={[styles.filterButton, activeFilterCount > 0 && styles.filterButtonActive]}
          activeOpacity={0.7}
        >
          <Ionicons
            name="options-outline"
            size={15}
            color={activeFilterCount > 0 ? colors.textInverse : colors.primary}
          />
          <Text
            style={[
              styles.filterButtonText,
              activeFilterCount > 0 && styles.filterButtonTextActive,
            ]}
          >
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </Text>
        </TouchableOpacity>

        {/* Distance Quick Pills */}
        <TouchableOpacity
          onPress={() =>
            onChangeFilters({
              ...filters,
              maxDistanceKm: filters.maxDistanceKm === 5 ? undefined : 5,
            })
          }
          style={[
            styles.chip,
            filters.maxDistanceKm === 5 && styles.chipSelected,
          ]}
          activeOpacity={0.7}
        >
          <Ionicons
            name="navigate-outline"
            size={12}
            color={filters.maxDistanceKm === 5 ? colors.textInverse : colors.textSecondary}
          />
          <Text
            style={[
              styles.chipText,
              filters.maxDistanceKm === 5 && styles.chipTextSelected,
            ]}
          >
            &lt; 5 km
          </Text>
        </TouchableOpacity>

        {/* Date Quick Pills */}
        <TouchableOpacity
          onPress={() =>
            onChangeFilters({
              ...filters,
              dateFilter: filters.dateFilter === 'weekend' ? 'all' : 'weekend',
            })
          }
          style={[
            styles.chip,
            filters.dateFilter === 'weekend' && styles.chipSelected,
          ]}
          activeOpacity={0.7}
        >
          <Ionicons
            name="calendar-outline"
            size={12}
            color={filters.dateFilter === 'weekend' ? colors.textInverse : colors.textSecondary}
          />
          <Text
            style={[
              styles.chipText,
              filters.dateFilter === 'weekend' && styles.chipTextSelected,
            ]}
          >
            This Weekend
          </Text>
        </TouchableOpacity>

        {/* Activity Quick Pills */}
        {ACTIVITIES.map(act => {
          const isSelected = filters.activity === act;
          return (
            <TouchableOpacity
              key={act}
              onPress={() => toggleActivity(act)}
              style={[styles.chip, isSelected && styles.chipSelected]}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.chipText,
                  isSelected && styles.chipTextSelected,
                ]}
              >
                {act}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  scrollContent: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.surfaceHighlight,
    gap: 6,
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  filterButtonTextActive: {
    color: colors.textInverse,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 5,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.textInverse,
    fontWeight: '800',
  },
});
