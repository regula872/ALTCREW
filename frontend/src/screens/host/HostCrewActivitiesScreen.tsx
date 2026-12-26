import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton } from './HostUI';

const ACTIVITIES = [
  'Running',
  'Trekking',
  'Cycling',
  'Yoga',
  'Swimming',
  'Strength',
  'Pickleball',
  'Dance',
  'Walking',
  'Climbing',
  'Badminton',
  'Football',
];

export interface HostCrewActivitiesScreenProps {
  initialActivities?: string[];
  onBack: () => void;
  onNext: (selectedActivities: string[]) => void;
}

const normalizeActivities = (raw?: string[]): string[] => {
  if (!raw || raw.length === 0) return ['Running', 'Trekking'];
  const mapped = raw
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const matched = ACTIVITIES.find((a) => a.toLowerCase() === item.toLowerCase());
      return matched || item.charAt(0).toUpperCase() + item.slice(1).toLowerCase();
    });
  return Array.from(new Set(mapped));
};

export const HostCrewActivitiesScreen: React.FC<HostCrewActivitiesScreenProps> = ({
  initialActivities,
  onBack,
  onNext,
}) => {
  const [selected, setSelected] = useState<string[]>(() => normalizeActivities(initialActivities));
  const [query, setQuery] = useState('');
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [customActivity, setCustomActivity] = useState('');

  const toggleActivity = (item: string) => {
    setSelected((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : Array.from(new Set([...prev, item]))
    );
  };

  const handleAddCustom = () => {
    const trimmed = customActivity.trim();
    if (!trimmed) return;
    setSelected((prev) => Array.from(new Set([...prev, trimmed])));
    setCustomActivity('');
    setShowAddSheet(false);
  };

  const allOptions = Array.from(new Set([...ACTIVITIES, ...selected]));
  const filtered = allOptions.filter((a) => a.toLowerCase().includes(query.trim().toLowerCase()));
  const isComplete = selected.length > 0;

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader currentStep={3} totalSteps={4} onBack={onBack} />

        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Mini poster preview showing first 3 selected activities */}
          <View style={styles.miniPoster}>
            <Text style={styles.miniPosterLabel}>CREW FOCUS</Text>
            <View style={styles.miniTagsRow}>
              {selected.slice(0, 3).map((act) => (
                <View key={act} style={styles.miniTag}>
                  <Text style={styles.miniTagText}>{act}</Text>
                </View>
              ))}
              {selected.length === 0 && (
                <Text style={styles.miniPosterEmpty}>Pick at least one activity below</Text>
              )}
            </View>
          </View>

          <Text style={styles.heading}>What does the crew do?</Text>
          <Text style={styles.subtitle}>Pick all that apply so the right people find you.</Text>

          <View style={styles.searchWrap}>
            <Ionicons name="search" size={16} color={HOST_COLORS.greyDim} />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search activities"
              placeholderTextColor={HOST_COLORS.greyDim}
            />
          </View>

          <View style={styles.chipsWrap}>
            {filtered.map((item) => {
              const active = selected.includes(item);
              return (
                <TouchableOpacity
                  key={item}
                  style={[styles.pillChip, active && styles.pillChipActive]}
                  onPress={() => toggleActivity(item)}
                  activeOpacity={0.82}
                >
                  <Text style={[styles.pillChipText, active && styles.pillChipTextActive]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={styles.addOwnChip}
              onPress={() => setShowAddSheet(true)}
              activeOpacity={0.82}
            >
              <Ionicons name="add" size={15} color={HOST_COLORS.paper} />
              <Text style={styles.addOwnText}>Add your own</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <HostPillButton
            label={`Continue (${selected.length} picked)`}
            variant="paper"
            disabled={!isComplete}
            onPress={() => onNext(selected)}
          />
        </View>
      </SafeAreaView>

      <Modal
        visible={showAddSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddSheet(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setShowAddSheet(false)} />
          <View style={styles.sheetCard}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Add your own activity</Text>
            <TextInput
              style={styles.sheetInput}
              value={customActivity}
              onChangeText={setCustomActivity}
              placeholder="e.g. Kayaking, Ultimate Frisbee"
              placeholderTextColor={HOST_COLORS.greyDim}
              autoFocus
            />
            <HostPillButton
              label="Add activity"
              variant="paper"
              disabled={!customActivity.trim()}
              onPress={handleAddCustom}
              style={{ marginTop: 14 }}
            />
          </View>
        </View>
      </Modal>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 },
  miniPoster: {
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
  },
  miniPosterLabel: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: HOST_COLORS.greyOnPaper,
    marginBottom: 10,
  },
  miniTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  miniTag: {
    backgroundColor: HOST_COLORS.black,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  miniTagText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 12.5,
    color: HOST_COLORS.paper,
  },
  miniPosterEmpty: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13,
    color: HOST_COLORS.greyOnPaper,
  },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 32,
    color: HOST_COLORS.paper,
    lineHeight: 36,
  },
  subtitle: {
    fontSize: 13.5,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.regular,
    marginTop: 4,
    marginBottom: 16,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 46,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    color: HOST_COLORS.paper,
    fontFamily: HOST_FONTS.medium,
    fontSize: 14,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pillChip: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  pillChipActive: {
    backgroundColor: HOST_COLORS.paper,
    borderColor: HOST_COLORS.paper,
  },
  pillChipText: {
    fontSize: 13.5,
    color: HOST_COLORS.paper,
    fontFamily: HOST_FONTS.medium,
  },
  pillChipTextActive: {
    color: HOST_COLORS.black,
    fontFamily: HOST_FONTS.bold,
  },
  addOwnChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: HOST_COLORS.greyDim,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  addOwnText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 13.5,
    color: HOST_COLORS.paper,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingBottom: 22,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#141518',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A3B40',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 24,
    color: HOST_COLORS.paper,
    marginBottom: 12,
  },
  sheetInput: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 16,
    height: 52,
    paddingHorizontal: 16,
    fontSize: 15,
    color: HOST_COLORS.paper,
    fontFamily: HOST_FONTS.medium,
  },
});
