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
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG, StoneProgressHeader } from '../../features/tickets/BookingConfirmationViews';

export interface HostMembershipNameScreenProps {
  initialName?: string;
  onClose: () => void;
  onNext: (membershipName: string) => void;
}

const IDEAS = ['Regulars', 'Inner circle', 'Early birds', 'Day ones'];

export const HostMembershipNameScreen: React.FC<HostMembershipNameScreenProps> = ({
  initialName = '',
  onClose,
  onNext,
}) => {
  const [membershipName, setMembershipName] = useState(initialName || '');

  const isValid = membershipName.trim().length > 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        <StoneProgressHeader step={1} totalSteps={3} onBack={onClose} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.heading}>Name your membership</Text>
          <Text style={styles.subtitle}>
            Members see it on their ticket. Keep it short.
          </Text>

          <Text style={styles.fieldLabel}>Membership name</Text>
          <View style={styles.inputCard}>
            <TextInput
              style={styles.textInput}
              value={membershipName}
              onChangeText={setMembershipName}
              placeholder="Enter membership name"
              placeholderTextColor="#9A9994"
              returnKeyType="done"
            />
          </View>

          <Text style={styles.ideasLabel}>Ideas</Text>
          <View style={styles.ideasWrap}>
            {IDEAS.map((idea) => (
              <TouchableOpacity
                key={idea}
                onPress={() => setMembershipName(idea)}
                activeOpacity={0.82}
                style={styles.ideaPill}
              >
                <Text style={styles.ideaPillText}>{idea}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => {
              if (isValid) onNext(membershipName.trim());
            }}
            disabled={!isValid}
            activeOpacity={0.88}
            style={[styles.blackPillBtn, !isValid && styles.blackPillBtnDisabled]}
          >
            <Text style={[styles.blackPillText, !isValid && styles.blackPillTextDisabled]}>
              Next
            </Text>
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
    color: '#111214',
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: '#6D6C67',
    marginTop: 6,
    marginBottom: 18,
  },
  fieldLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#6D6C67',
    marginBottom: 8,
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 54,
    justifyContent: 'center',
  },
  textInput: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 15,
    color: '#111214',
    padding: 0,
  },
  ideasLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
    marginTop: 22,
    marginBottom: 10,
  },
  ideasWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ideaPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  ideaPillText: {
    fontFamily: ONBOARDING_FONTS.medium,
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
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillBtnDisabled: {
    backgroundColor: '#DCDAD2',
  },
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15.5,
    color: '#FFFFFF',
  },
  blackPillTextDisabled: {
    color: '#8E8D87',
  },
});
