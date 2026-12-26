import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { EventBuilderHeader, STONE_BG } from './EventBuilderHeader';
import { HostDraftSheet } from './HostDraftSheet';

export interface HostEventDescScreenProps {
  initialDescription?: string;
  eventName?: string;
  onBack: () => void;
  onExitBuilder?: () => void;
  onDeleteDraft?: () => void;
  onNext: (description: string) => void;
  onOpenDraftSheet?: () => void;
}

export const HostEventDescScreen: React.FC<HostEventDescScreenProps> = ({
  initialDescription = '',
  eventName,
  onBack,
  onExitBuilder,
  onDeleteDraft,
  onNext,
  onOpenDraftSheet,
}) => {
  const [description, setDescription] = useState(initialDescription || '');
  const [draftSheetVisible, setDraftSheetVisible] = useState(false);

  const handleWriteForMe = () => {
    if (onOpenDraftSheet) {
      onOpenDraftSheet();
    } else {
      setDraftSheetVisible(true);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        <EventBuilderHeader
          currentStep={3}
          totalSteps={8}
          onBack={onBack}
          onExitBuilder={onExitBuilder}
          onDeleteDraft={onDeleteDraft}
          eventName={eventName}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.heading}>What will happen?</Text>

          <Text style={styles.fieldLabel}>Description</Text>
          <View style={styles.textAreaCard}>
            <TextInput
              style={styles.textAreaInput}
              value={description}
              onChangeText={(txt) => setDescription(txt.slice(0, 600))}
              placeholder="Tell people what to expect..."
              placeholderTextColor="#9A9994"
              multiline
              textAlignVertical="top"
              maxLength={600}
            />
          </View>

          <Text style={styles.charCount}>{description.length} of 600</Text>

          <TouchableOpacity
            onPress={handleWriteForMe}
            activeOpacity={0.85}
            style={styles.writeForMePill}
          >
            <Ionicons name="sparkles-outline" size={16} color="#111214" />
            <Text style={styles.writeForMeText}>Write it for me</Text>
          </TouchableOpacity>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => onNext(description.trim())}
            activeOpacity={0.88}
            style={styles.blackPillBtn}
          >
            <Text style={styles.blackPillText}>Next</Text>
          </TouchableOpacity>
        </View>

        <HostDraftSheet
          visible={draftSheetVisible}
          eventName={eventName}
          onClose={() => setDraftSheetVisible(false)}
          onUseDraft={(draft) => {
            setDescription(draft.slice(0, 600));
            setDraftSheetVisible(false);
          }}
        />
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
    marginBottom: 18,
  },
  fieldLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#B9BCBF',
    marginBottom: 8,
  },
  textAreaCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    minHeight: 144,
  },
  textAreaInput: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14.5,
    lineHeight: 21,
    color: '#111214',
    minHeight: 112,
    padding: 0,
  },
  charCount: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#B9BCBF',
    marginTop: 8,
    marginBottom: 14,
  },
  writeForMePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
    gap: 7,
  },
  writeForMeText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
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
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15.5,
    color: '#0A0A0B',
  },
});
