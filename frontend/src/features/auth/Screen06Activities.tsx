import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  AuthOnboardingHeader,
  ONBOARDING_FONTS,
} from './AuthOnboardingHeader';
import { OnboardingReveal } from './OnboardingMotion';

export interface Screen06ActivitiesProps {
  initialSelected?: string[];
  onBack: () => void;
  onSubmit: (activities: string[]) => void;
}

export const ACTIVITY_OPTIONS: Array<{ label: string; emoji: string }> = [
  { label: 'Running', emoji: '🏃' },
  { label: 'Walking', emoji: '🚶' },
  { label: 'Cycling', emoji: '🚴' },
  { label: 'Trail Running', emoji: '🌲' },
  { label: 'Trekking', emoji: '🥾' },
  { label: 'Yoga', emoji: '🧘' },
  { label: 'Strength', emoji: '🏋️' },
  { label: 'Lifting', emoji: '💪' },
  { label: 'Pilates', emoji: '🤸' },
  { label: 'Swimming', emoji: '🏊' },
  { label: 'HIIT', emoji: '⚡' },
  { label: 'Pickleball', emoji: '🏓' },
  { label: 'Badminton', emoji: '🏸' },
  { label: 'Dance', emoji: '💃' },
  { label: 'Breathwork', emoji: '🌬️' },
  { label: 'Meditation', emoji: '🪷' },
  { label: 'Ice bath', emoji: '🧊' },
  { label: 'Food', emoji: '🥐' },
  { label: 'Social', emoji: '🥂' },
  { label: 'Women only', emoji: '👯‍♀️' },
  { label: 'Young professionals', emoji: '💼' },
  { label: 'Cricket', emoji: '🏏' },
  { label: 'Tennis', emoji: '🎾' },
  { label: 'Volleyball', emoji: '🏐' },
  { label: 'Boxing', emoji: '🥊' },
  { label: 'Sober', emoji: '🥤' },
  { label: 'Climbing', emoji: '🧗' },
  { label: 'Football', emoji: '⚽' },
  { label: 'Hiking', emoji: '⛰️' },
  { label: 'Triathlon', emoji: '🏅' },
  { label: 'Combat', emoji: '🥋' },
];

export const getActivityEmoji = (label: string): string => {
  const found = ACTIVITY_OPTIONS.find(
    (a) => a.label.toLowerCase() === (label || '').trim().toLowerCase()
  );
  return found?.emoji || '✨';
};

const normalizeInitialActivities = (raw: string[]): string[] => {
  return raw
    .map((item) => {
      const match = ACTIVITY_OPTIONS.find((a) => a.label.toLowerCase() === item.trim().toLowerCase());
      return match ? match.label : item;
    })
    .filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx);
};

export const Screen06Activities: React.FC<Screen06ActivitiesProps> = ({
  initialSelected = ['Running', 'Trekking', 'Yoga'],
  onBack,
  onSubmit,
}) => {
  const [selected, setSelected] = useState<string[]>(() =>
    normalizeInitialActivities(initialSelected)
  );
  const [query, setQuery] = useState('');

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ACTIVITY_OPTIONS;
    return ACTIVITY_OPTIONS.filter((a) => a.label.toLowerCase().includes(q));
  }, [query]);

  const toggleActivity = (act: string) => {
    if (selected.includes(act)) {
      setSelected(selected.filter((item) => item !== act));
    } else {
      setSelected([...selected, act]);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        <AuthOnboardingHeader
          currentStep={5}
          totalSteps={6}
          onBack={onBack}
          rightText="Skip"
          onRightPress={() => onSubmit(selected.length > 0 ? selected : ['Running'])}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <OnboardingReveal index={0}>
            <Text style={styles.title}>What moves you?</Text>
            <Text style={styles.subtitle}>We&apos;ll suggest events you&apos;ll like.</Text>
          </OnboardingReveal>

          <OnboardingReveal index={1}>
            <View style={styles.searchPill}>
              <Ionicons name="search" size={16} color="#8E929B" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search"
                placeholderTextColor="#5F6470"
                value={query}
                onChangeText={setQuery}
              />
            </View>
          </OnboardingReveal>

          <OnboardingReveal index={2}>
            <View style={styles.chipsWrap}>
              {filteredOptions.map((item) => {
                const isSelected = selected.includes(item.label);
                return (
                  <TouchableOpacity
                    key={item.label}
                    onPress={() => toggleActivity(item.label)}
                    activeOpacity={0.85}
                    style={[
                      styles.chip,
                      isSelected ? styles.chipSelected : styles.chipUnselected,
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text style={styles.chipEmoji}>{item.emoji}</Text>
                    <Text
                      style={[
                        styles.chipText,
                        isSelected ? styles.chipTextSelected : styles.chipTextUnselected,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </OnboardingReveal>

          <View style={styles.bottomSpacer} />
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => onSubmit(selected.length > 0 ? selected : ['Running'])}
            activeOpacity={0.88}
            style={styles.primaryPill}
            accessibilityRole="button"
            accessibilityLabel="Next"
          >
            <Text style={styles.primaryPillText}>Next</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  container: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  title: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    color: '#8E929B',
    textAlign: 'center',
    marginBottom: 18,
  },
  searchPill: {
    height: 44,
    borderRadius: 999,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#242730',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 18,
  },
  searchInput: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    color: '#FFFFFF',
    padding: 0,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipSelected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  chipUnselected: {
    backgroundColor: '#15171C',
    borderColor: '#262A34',
  },
  chipEmoji: {
    fontSize: 15,
  },
  chipText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
  },
  chipTextSelected: {
    color: '#0A0A0B',
  },
  chipTextUnselected: {
    color: '#FFFFFF',
  },
  bottomSpacer: {
    height: 16,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  primaryPill: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#0A0A0B',
  },
});
