import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  TextInputInstance,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import {
  AuthOnboardingHeader,
  ONBOARDING_FONTS,
} from './AuthOnboardingHeader';
import { OnboardingReveal } from './OnboardingMotion';

const RunnerHeroBg = require('../../../assets/runner_sunrise_bg.jpg');

export interface Screen03CodeProps {
  phone: string;
  initialCode?: string;
  isReturning?: boolean;
  onBack: () => void;
  onChangeNumber: () => void;
  onVerifySuccess: (code: string) => void | Promise<void>;
  onResend?: () => void;
  onWhatsAppHelp?: () => void;
}

export const Screen03Code: React.FC<Screen03CodeProps> = ({
  phone,
  initialCode = '',
  isReturning = false,
  onBack,
  onChangeNumber,
  onVerifySuccess,
  onResend,
}) => {
  const expectedCode = (initialCode || '').replace(/\D/g, '').slice(0, 6);
  const [digits, setDigits] = useState<string[]>(() =>
    expectedCode.length === 6 ? expectedCode.split('') : ['', '', '', '', '', '']
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [triesLeft, setTriesLeft] = useState(3);
  const [resendTimer, setResendTimer] = useState(24);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [isChecking, setIsChecking] = useState(false);

  const inputsRef = useRef<Array<TextInputInstance | null>>([]);
  const submittedCodeRef = useRef<string | null>(null);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  const formatDisplayPhone = (rawPhone: string) => {
    const digitsOnly = (rawPhone || '').replace(/\D/g, '').slice(-10);
    if (digitsOnly.length === 10) {
      return `+91 ${digitsOnly.slice(0, 5)} ${digitsOnly.slice(5)}`;
    }
    return rawPhone ? `+91 ${rawPhone}` : '';
  };

  const submitCode = useCallback(
    async (fullCode: string) => {
      if (isChecking || submittedCodeRef.current === fullCode) return;
      if (triesLeft <= 0) {
        setErrorMessage('Too many incorrect tries. Tap Send again to get a fresh code.');
        return;
      }
      if (expectedCode.length === 6 && fullCode !== expectedCode) {
        const nextTries = Math.max(0, triesLeft - 1);
        setTriesLeft(nextTries);
        setErrorMessage(
          nextTries > 0
            ? `That code doesn't match. ${nextTries} ${nextTries === 1 ? 'try' : 'tries'} left.`
            : 'Too many incorrect tries. Tap Send again to get a fresh code.'
        );
        return;
      }

      submittedCodeRef.current = fullCode;
      setIsChecking(true);
      try {
        await onVerifySuccess(fullCode);
      } catch (err: any) {
        submittedCodeRef.current = null;
        const nextTries = Math.max(0, triesLeft - 1);
        setTriesLeft(nextTries);
        setErrorMessage(
          nextTries > 0
            ? `${err?.message || "That code doesn't match."} ${nextTries} ${nextTries === 1 ? 'try' : 'tries'} left.`
            : 'Too many incorrect tries. Tap Send again to get a fresh code.'
        );
      } finally {
        setIsChecking(false);
      }
    },
    [isChecking, triesLeft, expectedCode, onVerifySuccess]
  );

  useEffect(() => {
    const joined = digits.join('');
    if (joined.length === 6 && !errorMessage) {
      void submitCode(joined);
    }
  }, [digits, errorMessage, submitCode]);

  const handleDigitChange = (val: string, index: number) => {
    const clean = val.replace(/[^0-9]/g, '');
    submittedCodeRef.current = null;
    if (clean.length > 1) {
      const newDigits = clean.slice(0, 6).split('');
      while (newDigits.length < 6) newDigits.push('');
      setDigits(newDigits);
      if (errorMessage) setErrorMessage(null);
      return;
    }

    const singleDigit = clean.slice(-1);
    const updated = [...digits];
    updated[index] = singleDigit;
    setDigits(updated);
    if (errorMessage && triesLeft > 0) setErrorMessage(null);

    if (singleDigit && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleResend = () => {
    if (resendTimer > 0) return;
    submittedCodeRef.current = null;
    setResendTimer(24);
    setTriesLeft(3);
    setErrorMessage(null);
    setDigits(expectedCode.length === 6 ? expectedCode.split('') : ['', '', '', '', '', '']);
    if (onResend) {
      onResend();
    } else {
      Alert.alert('Code Sent', 'A new 6-digit verification code has been sent.');
    }
  };

  const renderSlot = (idx: number) => {
    const isBoxFocused = focusedIndex === idx;
    return (
      <View
        key={idx}
        style={[
          styles.underlineSlot,
          isBoxFocused && !errorMessage && styles.underlineSlotFocused,
          errorMessage ? styles.underlineSlotError : null,
        ]}
      >
        <TextInput
          ref={(ref) => {
            inputsRef.current[idx] = ref;
          }}
          style={styles.digitInput}
          keyboardType="number-pad"
          maxLength={1}
          value={digits[idx]}
          onChangeText={(val) => handleDigitChange(val, idx)}
          onKeyPress={(e) => handleKeyPress(e, idx)}
          onFocus={() => setFocusedIndex(idx)}
          selectTextOnFocus
        />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexOne}
      >
        <View style={styles.heroWrap}>
          <Image source={RunnerHeroBg} style={styles.heroImage} resizeMode="cover" />
          <Svg
            width="100%"
            height="100%"
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            pointerEvents="none"
          >
            <Defs>
              <LinearGradient id="codeHeroFade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#0A0A0B" stopOpacity="0.45" />
                <Stop offset="60%" stopColor="#0A0A0B" stopOpacity="0.65" />
                <Stop offset="100%" stopColor="#0A0A0B" stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#codeHeroFade)" />
          </Svg>
          <AuthOnboardingHeader
            currentStep={isReturning ? undefined : 2}
            totalSteps={isReturning ? undefined : 6}
            onBack={onBack}
          />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <OnboardingReveal index={0}>
            <Text style={styles.title}>Enter the code</Text>
            <TouchableOpacity
              onPress={onChangeNumber}
              activeOpacity={0.75}
              style={styles.sentRow}
              accessibilityRole="button"
              accessibilityLabel="Change phone number"
            >
              <Text style={styles.subtitle}>Sent to {formatDisplayPhone(phone)}</Text>
              <Ionicons name="pencil" size={14} color="#8E929B" style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          </OnboardingReveal>

          <OnboardingReveal index={1}>
            {/* 6 Underline OTP Slots grouped 3 + gap + 3 */}
            <View style={styles.otpRow}>
              <View style={styles.otpGroup}>{[0, 1, 2].map(renderSlot)}</View>
              <View style={styles.otpGroupGap} />
              <View style={styles.otpGroup}>{[3, 4, 5].map(renderSlot)}</View>
            </View>

            {isChecking ? (
              <View style={styles.checkingRow}>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={styles.checkingText}>Checking</Text>
              </View>
            ) : errorMessage ? (
              <View style={styles.errorRow}>
                <Ionicons name="warning-outline" size={14} color="#E06C65" style={styles.errorIcon} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : (
              <Text style={styles.helperText}>It usually takes a few seconds.</Text>
            )}
          </OnboardingReveal>

          <View style={styles.bottomSpacer} />

          <OnboardingReveal index={2}>
            <TouchableOpacity
              onPress={handleResend}
              disabled={resendTimer > 0}
              activeOpacity={0.8}
              style={styles.resendWrap}
            >
              <Text style={[styles.resendText, resendTimer === 0 && styles.resendTextActive]}>
                {resendTimer > 0
                  ? `Send again in 0:${resendTimer < 10 ? `0${resendTimer}` : resendTimer}`
                  : 'Send again'}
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
    marginBottom: 8,
  },
  sentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    color: '#8E929B',
  },
  otpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpGroup: {
    flexDirection: 'row',
    gap: 10,
  },
  otpGroupGap: {
    width: 18,
  },
  underlineSlot: {
    width: 40,
    height: 54,
    borderBottomWidth: 2,
    borderBottomColor: '#2E313A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  underlineSlotFocused: {
    borderBottomColor: '#FFFFFF',
  },
  underlineSlotError: {
    borderBottomColor: '#E06C65',
  },
  digitInput: {
    width: '100%',
    height: '100%',
    textAlign: 'center',
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 26,
    color: '#FFFFFF',
    padding: 0,
  },
  checkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 22,
  },
  checkingText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 14,
    color: '#FFFFFF',
  },
  helperText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    color: '#8E929B',
    textAlign: 'center',
    marginTop: 20,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  errorIcon: {
    marginRight: 6,
  },
  errorText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    color: '#E06C65',
  },
  bottomSpacer: {
    flex: 1,
    minHeight: 36,
  },
  resendWrap: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  resendText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 14,
    color: '#5F6470',
  },
  resendTextActive: {
    color: '#FFFFFF',
    textDecorationLine: 'underline',
  },
});
