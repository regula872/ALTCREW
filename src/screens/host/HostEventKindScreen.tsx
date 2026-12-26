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
} from 'react-native';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { EventBuilderHeader, STONE_BG } from './EventBuilderHeader';

export type EventKind = 'RUN' | 'RIDE' | 'TREK' | 'YOGA' | 'TRACK RUN' | 'OTHER' | string;

export interface HostEventKindScreenProps {
  initialKind?: EventKind;
  onClose: () => void;
  onNext: (kind: EventKind) => void;
}

const KIND_OPTIONS: { label: string; emoji: string; value: EventKind }[] = [
  { label: 'Run', emoji: '🏃', value: 'RUN' },
  { label: 'Trek', emoji: '🥾', value: 'TREK' },
  { label: 'Ride', emoji: '🚴', value: 'RIDE' },
  { label: 'Yoga', emoji: '🧘', value: 'YOGA' },
  { label: 'Swim', emoji: '🏊', value: 'SWIM' },
  { label: 'Strength', emoji: '🏋️', value: 'STRENGTH' },
  { label: 'Pickleball', emoji: '🏓', value: 'PICKLEBALL' },
  { label: 'Dance', emoji: '💃', value: 'DANCE' },
  { label: 'Walk', emoji: '🚶', value: 'WALK' },
  { label: 'Climb', emoji: '🧗', value: 'CLIMB' },
  { label: 'Other', emoji: '✨', value: 'OTHER' },
];

const PRESET_VALUES = new Set(
  KIND_OPTIONS.filter((item) => item.value !== 'OTHER').map((item) => item.value.toUpperCase())
);

export const HostEventKindScreen: React.FC<HostEventKindScreenProps> = ({
  initialKind = 'TREK',
  onClose,
  onNext,
}) => {
  const initialUpper = (initialKind || '').trim().toUpperCase();
  const isInitialCustom =
    Boolean(initialKind && initialKind.trim()) &&
    initialUpper !== 'OTHER' &&
    !PRESET_VALUES.has(initialUpper);

  const [selectedKind, setSelectedKind] = useState<EventKind>(
    isInitialCustom ? 'OTHER' : initialKind || 'TREK'
  );
  const [customKind, setCustomKind] = useState<string>(
    isInitialCustom ? initialKind.trim() : ''
  );

  const isOtherSelected = selectedKind.toUpperCase() === 'OTHER';
  const canProceed = !isOtherSelected || customKind.trim().length > 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        <EventBuilderHeader
          currentStep={1}
          totalSteps={8}
          onBack={onClose}
          onExitBuilder={onClose}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.heading}>What kind of event?</Text>

          <View style={styles.pillsWrap}>
            {KIND_OPTIONS.map((item) => {
              const isSelected = selectedKind.toUpperCase() === item.value.toUpperCase();
              return (
                <TouchableOpacity
                  key={item.value}
                  onPress={() => setSelectedKind(item.value)}
                  activeOpacity={0.84}
                  style={[styles.pillChip, isSelected && styles.pillChipSelected]}
                >
                  <Text style={[styles.pillEmoji, isSelected && styles.pillEmojiSelected]}>
                    {item.emoji}
                  </Text>
                  <Text style={[styles.pillText, isSelected && styles.pillTextSelected]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {isOtherSelected && (
            <View style={styles.customInputWrap}>
              <Text style={styles.customInputLabel}>Specify event type</Text>
              <TextInput
                style={styles.customInput}
                value={customKind}
                onChangeText={setCustomKind}
                placeholder="Enter your event type"
                placeholderTextColor="#9A9994"
                autoFocus
                returnKeyType="done"
              />
            </View>
          )}
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            disabled={!canProceed}
            onPress={() => {
              if (!canProceed) return;
              onNext(isOtherSelected ? customKind.trim() : selectedKind);
            }}
            activeOpacity={0.88}
            style={[styles.blackPillBtn, !canProceed && styles.blackPillBtnDisabled]}
          >
            <Text style={styles.blackPillText}>Next</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  container: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: '#F3F4F2',
    marginBottom: 20,
  },
  pillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  pillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: '#1D1D1F',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  pillChipSelected: {
    backgroundColor: '#F3F4F2',
    borderColor: '#F3F4F2',
  },
  pillEmoji: {
    fontSize: 18,
    lineHeight: 22,
    color: '#F3F4F2',
  },
  pillEmojiSelected: {
    color: '#0A0A0B',
  },
  pillText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14,
    color: '#F3F4F2',
  },
  pillTextSelected: {
    fontFamily: ONBOARDING_FONTS.bold,
    color: '#0A0A0B',
  },
  customInputWrap: {
    marginTop: 18,
  },
  customInputLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#F3F4F2',
    marginBottom: 8,
  },
  customInput: {
    backgroundColor: '#1D1D1F',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 14,
    height: 50,
    paddingHorizontal: 14,
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 14.5,
    color: '#F3F4F2',
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
  },
  blackPillBtn: {
    height: 56,
    borderRadius: 999,
    backgroundColor: '#F3F4F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillBtnDisabled: {
    opacity: 0.4,
  },
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15.5,
    color: '#0A0A0B',
  },
});
