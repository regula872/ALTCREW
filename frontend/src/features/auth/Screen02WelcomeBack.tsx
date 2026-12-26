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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  AuthOnboardingHeader,
  ONBOARDING_COLORS,
  ONBOARDING_FONTS,
} from './AuthOnboardingHeader';
import { OnboardingReveal, useDelayedFocus } from './OnboardingMotion';
import { formatIndianMobileDisplay, validateIndianMobile } from '../../utils/phoneValidation';

export interface Screen02WelcomeBackProps {
  initialPhone?: string;
  onBack: () => void;
  onSubmit: (formattedPhone: string, rawDigits: string) => void;
  onCreateAccount?: () => void;
  onWhatsAppHelp?: () => void;
}

export const Screen02WelcomeBack: React.FC<Screen02WelcomeBackProps> = ({
  initialPhone = '',
  onBack,
  onSubmit,
  onCreateAccount,
}) => {
  const [phone, setPhone] = useState(() => formatIndianMobileDisplay(initialPhone));
  const [isFocused, setIsFocused] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<any>(null);
  useDelayedFocus(inputRef, 320);

  const phoneCheck = validateIndianMobile(phone);
  const isValid = phoneCheck.valid;

  const handleTextChange = (text: string) => {
    setPhone(formatIndianMobileDisplay(text));
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleContinue = () => {
    const check = validateIndianMobile(phone);
    if (!check.valid) {
      setErrorMessage(check.error || 'Enter a valid 10-digit Indian mobile number (+91).');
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
        style={styles.keyboardView}
      >
        <AuthOnboardingHeader onBack={onBack} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <OnboardingReveal index={0}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>
              Enter the number you signed up with. We&apos;ll send a code.
            </Text>
          </OnboardingReveal>

          <OnboardingReveal index={1}>
            <Text style={styles.fieldLabel}>Mobile number</Text>

            <View
              style={[
                styles.inputBox,
                isFocused && !errorMessage && styles.inputBoxFocused,
                errorMessage ? styles.inputBoxError : null,
              ]}
            >
              <Text style={styles.countryPrefix}>+91</Text>
              <TextInput
                ref={inputRef}
                style={styles.textInput}
                keyboardType="number-pad"
                maxLength={14}
                placeholder="Enter 10-digit number"
                placeholderTextColor={ONBOARDING_COLORS.textMuted}
                value={phone}
                onChangeText={handleTextChange}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                returnKeyType="done"
                onSubmitEditing={handleContinue}
              />
            </View>

            {errorMessage ? (
              <View style={styles.errorRow}>
                <Ionicons
                  name="warning-outline"
                  size={14}
                  color="#E06C65"
                  style={styles.errorIcon}
                />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : (
              <Text style={styles.helperText}>
                Only hosts of events you book can see it.
              </Text>
            )}

            <View style={styles.createAccountRow}>
              <Text style={styles.createAccountPrompt}>New here? </Text>
              <TouchableOpacity
                onPress={onCreateAccount || onBack}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Create an account"
              >
                <Text style={styles.createAccountLink}>Create an account</Text>
              </TouchableOpacity>
            </View>
          </OnboardingReveal>

          <View style={styles.bottomSpacer} />

          <OnboardingReveal index={2}>
            <TouchableOpacity
              onPress={handleContinue}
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
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  title: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: ONBOARDING_COLORS.textSecondary,
    marginBottom: 24,
  },
  fieldLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 8,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    height: 54,
    paddingHorizontal: 16,
  },
  inputBoxFocused: {
    borderColor: ONBOARDING_COLORS.borderFocus,
  },
  inputBoxError: {
    borderColor: '#A65450',
  },
  countryPrefix: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: ONBOARDING_COLORS.textPrimary,
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 15,
    color: ONBOARDING_COLORS.textPrimary,
    padding: 0,
  },
  helperText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: ONBOARDING_COLORS.textMuted,
    marginTop: 10,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 10,
  },
  errorIcon: {
    marginTop: 1,
    marginRight: 6,
  },
  errorText: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    lineHeight: 17,
    color: '#E06C65',
  },
  createAccountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 22,
  },
  createAccountPrompt: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: ONBOARDING_COLORS.textSecondary,
  },
  createAccountLink: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: ONBOARDING_COLORS.textPrimary,
    textDecorationLine: 'underline',
  },
  bottomSpacer: {
    flex: 1,
    minHeight: 40,
  },
  primaryPill: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPillDisabled: {
    backgroundColor: '#1E2025',
  },
  primaryPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: ONBOARDING_COLORS.pillWhiteText,
  },
  primaryPillTextDisabled: {
    color: '#7A7E87',
  },
});
