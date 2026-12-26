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
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import {
  AuthOnboardingHeader,
  ONBOARDING_FONTS,
} from './AuthOnboardingHeader';
import { OnboardingReveal, useDelayedFocus } from './OnboardingMotion';
import { formatIndianMobileDisplay, validateIndianMobile } from '../../utils/phoneValidation';

const RunnerHeroBg = require('../../../assets/runner_sunrise_bg.jpg');

export interface Screen02PhoneProps {
  initialPhone?: string;
  onBack: () => void;
  onSubmit: (formattedPhone: string, rawDigits: string) => void;
}

export const Screen02Phone: React.FC<Screen02PhoneProps> = ({
  initialPhone = '',
  onBack,
  onSubmit,
}) => {
  const [phone, setPhone] = useState(() => formatIndianMobileDisplay(initialPhone));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<any>(null);
  useDelayedFocus(inputRef, 320);

  const phoneCheck = validateIndianMobile(phone);
  const isValid = phoneCheck.valid;

  const handleTextChange = (text: string) => {
    setPhone(formatIndianMobileDisplay(text));
    if (errorMessage) setErrorMessage(null);
  };

  const handleContinue = () => {
    const check = validateIndianMobile(phone);
    if (!check.valid) {
      setErrorMessage(check.error || 'Enter a valid 10-digit mobile number.');
      return;
    }
    setErrorMessage(null);
    onSubmit(`+91 ${check.display}`, check.digits);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexOne}
      >
        {/* Top Hero Image with Dark Fade */}
        <View style={styles.heroWrap}>
          <Image source={RunnerHeroBg} style={styles.heroImage} resizeMode="cover" />
          <Svg
            width="100%"
            height="100%"
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            pointerEvents="none"
          >
            <Defs>
              <LinearGradient id="phoneHeroFade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#0A0A0B" stopOpacity="0.45" />
                <Stop offset="60%" stopColor="#0A0A0B" stopOpacity="0.65" />
                <Stop offset="100%" stopColor="#0A0A0B" stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#phoneHeroFade)" />
          </Svg>
          <AuthOnboardingHeader currentStep={1} totalSteps={6} onBack={onBack} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <OnboardingReveal index={0}>
            <Text style={styles.title}>What&apos;s your number?</Text>
          </OnboardingReveal>

          <OnboardingReveal index={1}>
            <View style={styles.largeNumberRow}>
              <Text style={styles.prefixText}>+91</Text>
              <TextInput
                ref={inputRef}
                style={styles.largeInput}
                keyboardType="number-pad"
                maxLength={14}
                placeholder="00000 00000"
                placeholderTextColor="#2E313A"
                value={phone}
                onChangeText={handleTextChange}
                returnKeyType="done"
                onSubmitEditing={handleContinue}
              />
            </View>

            {errorMessage ? (
              <View style={styles.errorRow}>
                <Ionicons name="warning-outline" size={14} color="#E06C65" style={styles.errorIcon} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : (
              <Text style={styles.helperText}>
                We&apos;ll text you a 6-digit code. Only hosts of events you book can see your number.
              </Text>
            )}
          </OnboardingReveal>

          <View style={styles.bottomSpacer} />

          <OnboardingReveal index={2}>
            <TouchableOpacity
              onPress={handleContinue}
              disabled={!isValid}
              activeOpacity={0.88}
              style={[styles.primaryPill, !isValid && styles.primaryPillDisabled]}
              accessibilityRole="button"
              accessibilityLabel="Send code"
            >
              <Text style={[styles.primaryPillText, !isValid && styles.primaryPillTextDisabled]}>
                Send code
              </Text>
            </TouchableOpacity>
          </OnboardingReveal>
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
  heroWrap: {
    height: 158,
    position: 'relative',
    justifyContent: 'flex-start',
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 26,
  },
  title: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: '#FFFFFF',
    marginBottom: 22,
  },
  largeNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  prefixText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 28,
    color: '#FFFFFF',
    marginRight: 12,
  },
  largeInput: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 28,
    color: '#FFFFFF',
    padding: 0,
    letterSpacing: 0.5,
  },
  helperText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: '#8E929B',
    marginTop: 14,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 12,
  },
  errorIcon: {
    marginTop: 2,
    marginRight: 6,
  },
  errorText: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    lineHeight: 18,
    color: '#E06C65',
  },
  bottomSpacer: {
    flex: 1,
    minHeight: 36,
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
