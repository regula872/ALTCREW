import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GenderOption } from '../../types';
import {
  AuthOnboardingHeader,
  ONBOARDING_FONTS,
} from './AuthOnboardingHeader';
import { OnboardingReveal, useDelayedFocus } from './OnboardingMotion';

export interface Screen04NameProps {
  initialName?: string;
  initialGender?: GenderOption;
  initialDateOfBirth?: string;
  initialEmail?: string;
  onBack: () => void;
  onSavePassDetails?: (details: {
    gender?: GenderOption;
    dateOfBirth?: string;
    email?: string;
  }) => void | Promise<void>;
  onSubmit: (name: string) => void;
}

type PassSubStep = 'name' | 'gender' | 'birthday' | 'email';

const GENDER_OPTIONS: Array<{
  value: GenderOption;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { value: 'woman', label: 'Woman', icon: 'female-outline' },
  { value: 'man', label: 'Man', icon: 'male-outline' },
  { value: 'non_binary', label: 'Non-binary', icon: 'male-female-outline' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say', icon: 'remove-circle-outline' },
];

const parseInitialDob = (dob?: string) => {
  const m = (dob || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return { dd: '', mm: '', yyyy: '' };
  return { dd: m[3], mm: m[2], yyyy: m[1] };
};

const formatDobDisplay = (dd: string, mm: string, yyyy: string) => {
  if (!dd && !mm && !yyyy) return 'DD MM YYYY';
  return `${dd || 'DD'} ${mm || 'MM'} ${yyyy || 'YYYY'}`;
};

const validateBirthday = (dd: string, mm: string, yyyy: string): { valid: boolean; iso?: string; error?: string } => {
  if (dd.length < 2 || mm.length < 2 || yyyy.length < 4) {
    return { valid: false };
  }
  const d = parseInt(dd, 10);
  const m = parseInt(mm, 10);
  const y = parseInt(yyyy, 10);
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1920 || y > new Date().getFullYear()) {
    return { valid: false, error: 'Enter a valid date.' };
  }
  const birth = new Date(y, m - 1, d);
  if (birth.getFullYear() !== y || birth.getMonth() !== m - 1 || birth.getDate() !== d) {
    return { valid: false, error: 'Enter a valid date.' };
  }
  const today = new Date();
  let age = today.getFullYear() - y;
  const mDiff = today.getMonth() - (m - 1);
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < d)) age--;
  if (age < 18) {
    return { valid: false, error: 'You must be at least 18 years old.' };
  }
  return {
    valid: true,
    iso: `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`,
  };
};

export const Screen04Name: React.FC<Screen04NameProps> = ({
  initialName = '',
  initialGender,
  initialDateOfBirth,
  initialEmail = '',
  onBack,
  onSavePassDetails,
  onSubmit,
}) => {
  const initialDob = parseInitialDob(initialDateOfBirth);
  const [subStep, setSubStep] = useState<PassSubStep>('name');
  const [name, setName] = useState(initialName);
  const [gender, setGender] = useState<GenderOption | undefined>(initialGender);
  const [dobDay, setDobDay] = useState(initialDob.dd);
  const [dobMonth, setDobMonth] = useState(initialDob.mm);
  const [dobYear, setDobYear] = useState(initialDob.yyyy);
  const [email, setEmail] = useState(initialEmail);

  const flipAnim = useRef(new Animated.Value(0)).current;
  const nameInputRef = useRef<any>(null);
  const dobMonthRef = useRef<any>(null);
  const dobYearRef = useRef<any>(null);
  const emailInputRef = useRef<any>(null);

  useDelayedFocus(nameInputRef, 320, subStep === 'name');

  const flipTo = (target: PassSubStep) => {
    const toBack = target !== 'name';
    setSubStep(target);
    Animated.spring(flipAnim, {
      toValue: toBack ? 1 : 0,
      friction: 8,
      tension: 65,
      useNativeDriver: true,
    }).start();
  };

  const handleBackPress = () => {
    if (subStep === 'email') {
      setSubStep('birthday');
      return;
    }
    if (subStep === 'birthday') {
      setSubStep('gender');
      return;
    }
    if (subStep === 'gender') {
      flipTo('name');
      return;
    }
    onBack();
  };

  const dobCheck = validateBirthday(dobDay, dobMonth, dobYear);
  const trimmedEmail = email.trim().toLowerCase();
  const isEmailValid = !trimmedEmail || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
  const isNameValid = name.trim().length > 0;

  const genderLabel =
    GENDER_OPTIONS.find((g) => g.value === gender)?.label || 'Select';

  const handleComplete = async (skipEmail = false) => {
    if (!isNameValid) return;
    if (onSavePassDetails) {
      try {
        await onSavePassDetails({
          ...(gender ? { gender } : {}),
          ...(dobCheck.valid && dobCheck.iso ? { dateOfBirth: dobCheck.iso } : {}),
          ...(!skipEmail && trimmedEmail && isEmailValid ? { email: trimmedEmail } : {}),
        });
      } catch {
        // continue onboarding if offline
      }
    }
    onSubmit(name.trim());
  };

  const frontRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });
  const backRotate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });
  const frontOpacity = flipAnim.interpolate({
    inputRange: [0, 0.45, 0.5, 1],
    outputRange: [1, 1, 0, 0],
  });
  const backOpacity = flipAnim.interpolate({
    inputRange: [0, 0.5, 0.55, 1],
    outputRange: [0, 0, 1, 1],
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexOne}
      >
        {/* Vertical Hanging Lanyard Strap behind header */}
        <View style={styles.lanyardStrapWrap} pointerEvents="none">
          <View style={styles.lanyardStrap} />
        </View>

        <AuthOnboardingHeader
          currentStep={subStep === 'name' ? 3 : 4}
          totalSteps={6}
          onBack={handleBackPress}
          rightText={subStep === 'email' ? 'Skip' : undefined}
          onRightPress={subStep === 'email' ? () => handleComplete(true) : undefined}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Flipping Hanging Pass Card */}
          <View style={styles.passStage}>
            {/* Front of Pass */}
            <Animated.View
              pointerEvents={subStep === 'name' ? 'auto' : 'none'}
              style={[
                styles.passFrontCard,
                {
                  opacity: frontOpacity,
                  transform: [{ perspective: 1000 }, { rotateY: frontRotate }],
                },
              ]}
            >
              <View style={styles.lanyardSlotCutout} />
              <View style={styles.passTopBrandRow}>
                <Text style={styles.passWordmark}>altcrew</Text>
                <Text style={styles.passGuestLabel}>Guest</Text>
              </View>

              <View style={styles.passFrontNameArea}>
                <TextInput
                  ref={nameInputRef}
                  style={styles.passFrontNameInput}
                  placeholder="Your name"
                  placeholderTextColor="#B5B4AE"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    if (isNameValid) flipTo('gender');
                  }}
                />
              </View>
            </Animated.View>

            {/* Back of Pass */}
            <Animated.View
              pointerEvents={subStep !== 'name' ? 'auto' : 'none'}
              style={[
                styles.passBackCard,
                {
                  opacity: backOpacity,
                  transform: [{ perspective: 1000 }, { rotateY: backRotate }],
                },
              ]}
            >
              <View style={styles.lanyardSlotCutoutDark} />
              <View style={styles.lockNoteRow}>
                <Ionicons name="lock-closed-outline" size={12} color="#8E929B" />
                <Text style={styles.lockNoteText}>
                  Back of your pass. Only you see this side.
                </Text>
              </View>

              <View style={styles.backRows}>
                <TouchableOpacity
                  onPress={() => setSubStep('gender')}
                  activeOpacity={0.8}
                  style={[styles.backFieldRow, subStep === 'gender' && styles.backFieldRowActive]}
                >
                  <Text style={styles.backFieldLabel}>I am</Text>
                  <Text style={[styles.backFieldValue, gender && styles.backFieldValueSet]}>
                    {genderLabel}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setSubStep('birthday')}
                  activeOpacity={0.8}
                  style={[styles.backFieldRow, subStep === 'birthday' && styles.backFieldRowActive]}
                >
                  <Text style={styles.backFieldLabel}>Born</Text>
                  <Text
                    style={[
                      styles.backFieldValue,
                      dobCheck.valid && { color: '#6EE7B7' },
                    ]}
                  >
                    {formatDobDisplay(dobDay, dobMonth, dobYear)}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setSubStep('email')}
                  activeOpacity={0.8}
                  style={[styles.backFieldRow, subStep === 'email' && styles.backFieldRowActive]}
                >
                  <Text style={styles.backFieldLabel}>Email</Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.backFieldValue, trimmedEmail && styles.backFieldValueSet]}
                  >
                    {trimmedEmail || 'you@email.com'}
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </View>

          {/* Sub-step Controls */}
          {subStep === 'name' && (
            <OnboardingReveal index={0}>
              <Text style={styles.title}>What should we call you?</Text>
              <Text style={styles.subtitle}>
                Hosts and people at your pace see your name on the guest list.
              </Text>
            </OnboardingReveal>
          )}

          {subStep === 'gender' && (
            <View style={styles.stepSection}>
              <Text style={styles.title}>How do you identify?</Text>
              <View style={styles.genderGrid}>
                {GENDER_OPTIONS.map((opt) => {
                  const selected = gender === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      onPress={() => {
                        setGender(opt.value);
                        setTimeout(() => setSubStep('birthday'), 160);
                      }}
                      activeOpacity={0.85}
                      style={[styles.genderCard, selected && styles.genderCardSelected]}
                    >
                      <Ionicons
                        name={opt.icon}
                        size={18}
                        color={selected ? '#0A0A0B' : '#FFFFFF'}
                      />
                      <Text
                        style={[styles.genderLabel, selected && styles.genderLabelSelected]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {subStep === 'birthday' && (
            <View style={styles.stepSection}>
              <Text style={styles.title}>When&apos;s your birthday?</Text>
              <Text style={styles.subtitle}>
                You must be 18 or older to join AltCrew events.
              </Text>

              <View style={styles.dobRow}>
                <TextInput
                  style={[styles.dobBox, dobCheck.valid && styles.dobBoxValid]}
                  placeholder="DD"
                  placeholderTextColor="#5F6470"
                  keyboardType="number-pad"
                  maxLength={2}
                  value={dobDay}
                  onChangeText={(txt) => {
                    const clean = txt.replace(/\D/g, '').slice(0, 2);
                    setDobDay(clean);
                    if (clean.length === 2) dobMonthRef.current?.focus();
                  }}
                />
                <TextInput
                  ref={dobMonthRef}
                  style={[styles.dobBox, dobCheck.valid && styles.dobBoxValid]}
                  placeholder="MM"
                  placeholderTextColor="#5F6470"
                  keyboardType="number-pad"
                  maxLength={2}
                  value={dobMonth}
                  onChangeText={(txt) => {
                    const clean = txt.replace(/\D/g, '').slice(0, 2);
                    setDobMonth(clean);
                    if (clean.length === 2) dobYearRef.current?.focus();
                  }}
                />
                <TextInput
                  ref={dobYearRef}
                  style={[styles.dobBox, styles.dobYearBox, dobCheck.valid && styles.dobBoxValid]}
                  placeholder="YYYY"
                  placeholderTextColor="#5F6470"
                  keyboardType="number-pad"
                  maxLength={4}
                  value={dobYear}
                  onChangeText={(txt) => setDobYear(txt.replace(/\D/g, '').slice(0, 4))}
                />
              </View>

              {dobCheck.valid ? (
                <View style={styles.validRow}>
                  <Ionicons name="checkmark-circle" size={16} color="#6EE7B7" />
                  <Text style={styles.validText}>Thanks, all good</Text>
                </View>
              ) : dobCheck.error ? (
                <Text style={styles.errorText}>{dobCheck.error}</Text>
              ) : null}
            </View>
          )}

          {subStep === 'email' && (
            <View style={styles.stepSection}>
              <Text style={styles.title}>Where should tickets go?</Text>
              <Text style={styles.subtitle}>
                Tickets and event changes only. No spam.
              </Text>

              <TextInput
                ref={emailInputRef}
                style={styles.emailInput}
                placeholder="you@email.com"
                placeholderTextColor="#5F6470"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                returnKeyType="done"
                onSubmitEditing={() => {
                  if (isEmailValid) void handleComplete(false);
                }}
              />
              {!isEmailValid && (
                <Text style={styles.errorText}>Enter a valid email address.</Text>
              )}
            </View>
          )}

          <View style={styles.bottomSpacer} />

          {subStep === 'name' && (
            <TouchableOpacity
              onPress={() => {
                if (isNameValid) flipTo('gender');
              }}
              disabled={!isNameValid}
              activeOpacity={0.88}
              style={[styles.primaryPill, !isNameValid && styles.primaryPillDisabled]}
            >
              <Text style={[styles.primaryPillText, !isNameValid && styles.primaryPillTextDisabled]}>
                Continue
              </Text>
            </TouchableOpacity>
          )}

          {subStep === 'birthday' && (
            <TouchableOpacity
              onPress={() => {
                if (dobCheck.valid) setSubStep('email');
              }}
              disabled={!dobCheck.valid}
              activeOpacity={0.88}
              style={[styles.primaryPill, !dobCheck.valid && styles.primaryPillDisabled]}
            >
              <Text style={[styles.primaryPillText, !dobCheck.valid && styles.primaryPillTextDisabled]}>
                Continue
              </Text>
            </TouchableOpacity>
          )}

          {subStep === 'email' && (
            <TouchableOpacity
              onPress={() => void handleComplete(false)}
              disabled={!isEmailValid}
              activeOpacity={0.88}
              style={[styles.primaryPill, !isEmailValid && styles.primaryPillDisabled]}
            >
              <Text style={[styles.primaryPillText, !isEmailValid && styles.primaryPillTextDisabled]}>
                Continue
              </Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  flexOne: {
    flex: 1,
  },
  lanyardStrapWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 0,
  },
  lanyardStrap: {
    width: 24,
    height: 92,
    backgroundColor: '#1B1D24',
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  passStage: {
    height: 204,
    marginBottom: 24,
    position: 'relative',
  },
  passFrontCard: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 204,
    backgroundColor: '#F6F5F2',
    borderRadius: 22,
    padding: 18,
    justifyContent: 'space-between',
    backfaceVisibility: 'hidden',
  },
  passBackCard: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 204,
    backgroundColor: '#16181D',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#262932',
    padding: 18,
    justifyContent: 'space-between',
    backfaceVisibility: 'hidden',
  },
  lanyardSlotCutout: {
    alignSelf: 'center',
    width: 44,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0A0A0B',
    marginBottom: 4,
  },
  lanyardSlotCutoutDark: {
    alignSelf: 'center',
    width: 44,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0A0A0B',
    marginBottom: 2,
  },
  passTopBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  passWordmark: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 18,
    color: '#0A0A0B',
  },
  passGuestLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12,
    color: '#6D6C67',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  passFrontNameArea: {
    flex: 1,
    justifyContent: 'center',
  },
  passFrontNameInput: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 34,
    color: '#0A0A0B',
    padding: 0,
  },
  lockNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockNoteText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: '#8E929B',
  },
  backRows: {
    gap: 8,
  },
  backFieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#13151A',
  },
  backFieldRowActive: {
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  backFieldLabel: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 12.5,
    color: '#8E929B',
  },
  backFieldValue: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: '#5F6470',
    maxWidth: '72%',
  },
  backFieldValueSet: {
    color: '#FFFFFF',
  },
  stepSection: {
    marginTop: 2,
  },
  title: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 30,
    lineHeight: 34,
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: '#8E929B',
    marginBottom: 18,
  },
  genderGrid: {
    gap: 10,
    marginTop: 6,
  },
  genderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#15171C',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#242730',
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  genderCardSelected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  genderLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  genderLabelSelected: {
    color: '#0A0A0B',
  },
  dobRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dobBox: {
    width: 74,
    height: 54,
    borderRadius: 14,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#242730',
    textAlign: 'center',
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 18,
    color: '#FFFFFF',
  },
  dobYearBox: {
    flex: 1,
  },
  dobBoxValid: {
    borderColor: '#6EE7B7',
  },
  validRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  validText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: '#6EE7B7',
  },
  emailInput: {
    height: 54,
    borderRadius: 14,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#242730',
    paddingHorizontal: 16,
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 15.5,
    color: '#FFFFFF',
  },
  errorText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: '#E06C65',
    marginTop: 10,
  },
  bottomSpacer: {
    flex: 1,
    minHeight: 28,
  },
  primaryPill: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPillDisabled: {
    backgroundColor: '#1E2026',
  },
  primaryPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#0A0A0B',
  },
  primaryPillTextDisabled: {
    color: '#5F6470',
  },
});
