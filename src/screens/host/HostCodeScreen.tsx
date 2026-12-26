import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TextInputInstance,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton, HostErrorLine } from './HostUI';

const HeroPhoto = require('../../../assets/host_welcome_hero.jpg');

export interface HostCodeScreenProps {
  phone?: string;
  initialCode?: string;
  onBack: () => void;
  onChangeNumber: () => void;
  onVerifySuccess: (code?: string) => void | Promise<void>;
  onResend?: () => void | Promise<void>;
  onWhatsAppPress?: () => void;
}

export const HostCodeScreen: React.FC<HostCodeScreenProps> = ({
  phone = '',
  initialCode = '',
  onBack,
  onChangeNumber,
  onVerifySuccess,
  onResend,
  onWhatsAppPress,
}) => {
  const [code, setCode] = useState(() => (initialCode || '').replace(/\D/g, '').slice(0, 6));
  const [countdown, setCountdown] = useState(24);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [triesLeft, setTriesLeft] = useState(3);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [verifying, setVerifying] = useState(false);

  const inputRef = useRef<TextInputInstance | null>(null);
  const verifyingRef = useRef(false);
  const lastAutoSubmittedRef = useRef('');

  useEffect(() => {
    const cleanInit = (initialCode || '').replace(/\D/g, '').slice(0, 6);
    if (cleanInit.length === 6 && !code) {
      setCode(cleanInit);
    }
  }, [initialCode]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  useEffect(() => {
    if (lockoutSeconds > 0) {
      const timer = setTimeout(() => setLockoutSeconds((s) => Math.max(0, s - 1)), 1000);
      return () => clearTimeout(timer);
    }
  }, [lockoutSeconds]);

  const cleanDigits = phone.replace(/\D/g, '').slice(-10);
  const formattedPhone =
    cleanDigits.length === 10
      ? `${cleanDigits.slice(0, 5)} ${cleanDigits.slice(5)}`
      : phone;

  const digits = Array.from({ length: 6 }, (_, i) => code[i] || '');
  const isComplete = code.length === 6;
  const isLockedOut = lockoutSeconds > 0;

  const submitCode = useCallback(
    async (valueToVerify: string) => {
      if (verifyingRef.current || isLockedOut || valueToVerify.length !== 6) return;
      verifyingRef.current = true;
      setVerifying(true);
      setErrorMessage(null);
      try {
        await onVerifySuccess(valueToVerify);
      } catch (err: any) {
        const nextTries = Math.max(0, triesLeft - 1);
        setTriesLeft(nextTries);
        const backendMsg =
          err?.response?.data?.message ||
          err?.message ||
          'That code is wrong. Please try again.';
        if (nextTries <= 0) {
          setLockoutSeconds(600);
          setErrorMessage('Too many wrong tries. Wait 10 minutes before trying again.');
        } else {
          setErrorMessage(`${backendMsg} (${nextTries} ${nextTries === 1 ? 'try' : 'tries'} left)`);
        }
      } finally {
        verifyingRef.current = false;
        setVerifying(false);
      }
    },
    [isLockedOut, onVerifySuccess, triesLeft]
  );

  // Auto-submit when 6th digit arrives (including initialCode/devCode), guarded by verifyingRef
  useEffect(() => {
    if (
      code.length === 6 &&
      !isLockedOut &&
      !verifyingRef.current &&
      lastAutoSubmittedRef.current !== code
    ) {
      lastAutoSubmittedRef.current = code;
      submitCode(code);
    }
  }, [code, isLockedOut, submitCode]);

  const handleCodeChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 6);
    setCode(clean);
    if (clean.length < 6) {
      lastAutoSubmittedRef.current = '';
    }
    if (errorMessage && !isLockedOut) {
      setErrorMessage(null);
    }
  };

  const handleResend = async () => {
    setCountdown(24);
    setErrorMessage(null);
    setTriesLeft(3);
    setLockoutSeconds(0);
    lastAutoSubmittedRef.current = '';
    setCode('');
    if (onResend) {
      try {
        await onResend();
      } catch (err: any) {
        setErrorMessage(err?.message || 'Could not resend code. Please try again.');
      }
    }
    inputRef.current?.focus();
  };

  const formatLockout = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? `0${s}` : s}`;
  };

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />

      <View style={styles.heroWrap} pointerEvents="none">
        <Image source={HeroPhoto} style={styles.heroImg} resizeMode="cover" />
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="hostCodeScrim" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#0A0A0B" stopOpacity="0.45" />
              <Stop offset="65%" stopColor="#0A0A0B" stopOpacity="0.9" />
              <Stop offset="100%" stopColor="#0A0A0B" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#hostCodeScrim)" />
        </Svg>
      </View>

      <SafeAreaView style={styles.flexOne}>
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <HostTopHeader currentStep={2} totalSteps={4} onBack={onBack} />

          <View style={styles.content}>
            <Text style={styles.heading}>Enter the code</Text>
            <TouchableOpacity
              onPress={onChangeNumber}
              activeOpacity={0.75}
              style={styles.sentRow}
            >
              <Text style={styles.subtitle}>Sent to +91 {formattedPhone}</Text>
              <Ionicons name="pencil" size={13} color={HOST_COLORS.grey} />
            </TouchableOpacity>

            {/* 6 underline OTP slots grouped 3 + gap + 3 */}
            <Pressable style={styles.otpRow} onPress={() => inputRef.current?.focus()}>
              {digits.map((digit, idx) => (
                <View
                  key={`otp-${idx}`}
                  style={[
                    styles.otpSlot,
                    idx === 2 && { marginRight: 16 },
                    digit ? styles.otpSlotFilled : null,
                    errorMessage ? styles.otpSlotError : null,
                  ]}
                >
                  <Text style={styles.otpDigit}>{digit}</Text>
                </View>
              ))}
            </Pressable>

            <TextInput
              ref={inputRef}
              value={code}
              onChangeText={handleCodeChange}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.hiddenInput}
              autoFocus={Platform.OS !== 'web'}
            />

            <HostErrorLine message={errorMessage} />

            {!errorMessage && (
              <View style={styles.timerRow}>
                <Ionicons name="time-outline" size={14} color={HOST_COLORS.greyDim} />
                <Text style={styles.timerText}>
                  {isLockedOut
                    ? `Try again in ${formatLockout(lockoutSeconds)}`
                    : countdown > 0
                    ? `Send again in 0:${countdown < 10 ? `0${countdown}` : countdown}`
                    : 'Didn’t get it? Send a new code.'}
                </Text>
              </View>
            )}

            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.helperPill}
                onPress={handleResend}
                disabled={isLockedOut}
                activeOpacity={0.82}
              >
                <Text style={styles.helperPillText}>Send a new code</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.helperPill}
                onPress={() => {
                  if (onWhatsAppPress) onWhatsAppPress();
                  handleResend();
                }}
                disabled={isLockedOut}
                activeOpacity={0.82}
              >
                <Ionicons name="logo-whatsapp" size={15} color={HOST_COLORS.paper} />
                <Text style={styles.helperPillText}>Use WhatsApp</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.bottomBar}>
            <HostPillButton
              label={verifying ? 'Checking...' : 'Continue'}
              variant="paper"
              loading={verifying}
              disabled={!isComplete || isLockedOut}
              onPress={() => submitCode(code)}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: HOST_COLORS.black,
  },
  flexOne: {
    flex: 1,
  },
  heroWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 220,
  },
  heroImg: {
    width: '100%',
    height: '100%',
    opacity: 0.58,
  },
  content: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 52,
  },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 34,
    color: HOST_COLORS.paper,
    lineHeight: 38,
  },
  sentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    marginBottom: 28,
  },
  subtitle: {
    fontSize: 14,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.regular,
  },
  otpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  otpSlot: {
    flex: 1,
    height: 54,
    borderBottomWidth: 2,
    borderBottomColor: HOST_COLORS.dividerOnDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpSlotFilled: {
    borderBottomColor: HOST_COLORS.paper,
  },
  otpSlotError: {
    borderBottomColor: HOST_COLORS.errorOnBlack,
  },
  otpDigit: {
    fontSize: 28,
    color: HOST_COLORS.paper,
    fontFamily: HOST_FONTS.bold,
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  timerText: {
    fontSize: 12.5,
    color: HOST_COLORS.greyDim,
    fontFamily: HOST_FONTS.regular,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },
  helperPill: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  helperPillText: {
    color: HOST_COLORS.paper,
    fontSize: 13.5,
    fontFamily: HOST_FONTS.bold,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingBottom: 22,
  },
});
