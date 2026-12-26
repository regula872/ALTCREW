import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  TextInput,
  TextInputInstance,
  TextInputKeyPressEvent,
  Alert,
  Platform,
} from 'react-native';
import { borderRadius, spacing, touchTarget } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { TwoStepsSeal } from '../../components/common/AltCrewGraphics';
import { authService } from '../../services/authService';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppText } from '../../components/common/AppText';
import { useResponsive } from '../../utils/responsive';
import { SmoothBackButton } from '../../components/common/SmoothBackButton';
import { formatIndianMobileDisplay, validateIndianMobile } from '../../utils/phoneValidation';

interface Screen02SignInProps {
  initialMode?: 'phone' | 'email';
  onBack: () => void;
  onCodeVerified: (name: string, contact: string, type: 'phone' | 'email') => void;
}

export const Screen02SignIn: React.FC<Screen02SignInProps> = ({
  initialMode = 'phone',
  onBack,
  onCodeVerified,
}) => {
  const { vs, ms } = useResponsive();
  const [mode, setMode] = useState<'phone' | 'email'>(initialMode);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [name, setName] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [codeSent, setCodeSent] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const [isContactFocused, setIsContactFocused] = useState(false);
  const [isNameFocused, setIsNameFocused] = useState(false);

  const phoneInputRef = useRef<TextInputInstance | null>(null);
  const emailInputRef = useRef<TextInputInstance | null>(null);
  const nameInputRef = useRef<TextInputInstance | null>(null);
  const otpInputs = useRef<Array<TextInputInstance | null>>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setMode(initialMode);
    setCodeSent(false);
    setResendTimer(0);
    setOtp(['', '', '', '', '', '']);
  }, [initialMode]);

  useEffect(() => {
    if (resendTimer > 0) {
      timerRef.current = setTimeout(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [resendTimer]);

  const phoneCheck = validateIndianMobile(phone);
  const cleanPhone = phoneCheck.digits;

  const handlePhoneChange = (val: string) => {
    setPhone(formatIndianMobileDisplay(val));
  };

  const handleSendCode = () => {
    if (mode === 'phone') {
      const check = validateIndianMobile(phone);
      if (!check.valid) {
        Alert.alert('Invalid Mobile Number', check.error || 'Please enter a valid 10-digit Indian mobile number (+91).');
        return;
      }
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email.trim() || !emailRegex.test(email.trim())) {
        Alert.alert('Email Required', 'Please enter a valid email address.');
        return;
      }
    }

    const contact = mode === 'phone' ? `+91 ${cleanPhone}` : email.trim().toLowerCase();
    setCodeSent(true);
    setResendTimer(30);
    setOtp(['', '', '', '', '', '']);
    if (!name.trim()) {
      setName(mode === 'phone' ? '' : (email.split('@')[0] || ''));
    }
    // Request code from backend service (auto-fills devCode only when backend returns it in dev mode)
    authService.requestOtp(contact, mode).then((res) => {
      if (res?.devCode && res.devCode.length === 6) {
        setOtp(res.devCode.split(''));
      }
    }).catch((err: any) => {
      setCodeSent(false);
      Alert.alert('OTP Request Failed', err?.message || 'Unable to send verification code. Please try again.');
    });
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    focusTimerRef.current = setTimeout(() => {
      otpInputs.current[0]?.focus();
    }, 150);
  };

  const handleOtpChange = (val: string, index: number) => {
    const digitsOnly = val.replace(/[^0-9]/g, '');

    // Case 1: Pasted full/partial OTP
    if (digitsOnly.length > 2) {
      const newOtp = [...otp];
      for (let i = 0; i < 6; i++) {
        if (digitsOnly[i]) {
          newOtp[i] = digitsOnly[i];
        }
      }
      setOtp(newOtp);
      const targetFocus = Math.min(digitsOnly.length, 5);
      otpInputs.current[targetFocus]?.focus();
      return;
    }

    // Case 2: User typed digit into an already filled box (length 2)
    if (digitsOnly.length === 2) {
      const nextChar = digitsOnly.slice(-1);
      const newOtp = [...otp];
      newOtp[index] = nextChar;
      setOtp(newOtp);
      if (index < 5) {
        otpInputs.current[index + 1]?.focus();
      }
      return;
    }

    // Case 3: Single digit typed
    if (digitsOnly.length === 1) {
      const newOtp = [...otp];
      newOtp[index] = digitsOnly;
      setOtp(newOtp);
      if (index < 5) {
        otpInputs.current[index + 1]?.focus();
      }
      return;
    }

    // Case 4: Backspace or cleared
    if (digitsOnly.length === 0) {
      const newOtp = [...otp];
      newOtp[index] = '';
      setOtp(newOtp);
    }
  };

  const handleOtpKeyPress = (
    e: TextInputKeyPressEvent,
    index: number
  ) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      otpInputs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const enteredOtp = otp.join('').trim();
    if (enteredOtp.length !== 6) {
      Alert.alert('Verification Code Required', 'Please enter the full 6-digit verification code.');
      return;
    }
    if (mode === 'phone') {
      const check = validateIndianMobile(phone);
      if (!check.valid) {
        Alert.alert('Invalid Mobile Number', check.error || 'Please enter a valid 10-digit Indian mobile number (+91).');
        return;
      }
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email.trim() || !emailRegex.test(email.trim())) {
        Alert.alert('Invalid Email', 'Please enter a valid email address.');
        return;
      }
    }
    const contact = mode === 'phone' ? (cleanPhone ? `+91 ${cleanPhone}` : '') : email.trim().toLowerCase();
    const finalName = name.trim();

    try {
      await authService.verifyOtp(contact, mode, enteredOtp, finalName);
      onCodeVerified(finalName, contact, mode);
    } catch (err: any) {
      Alert.alert('Verification Failed', err?.message || 'Incorrect or expired verification code.');
    }
  };

  return (
    <ScreenContainer
      scrollable={true}
      backgroundColor="#08090C"
      keyboardAvoiding={true}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Top bar: Circular back button and 01 / 02 step indicator */}
      <View style={styles.topBar}>
        <SmoothBackButton
          onPress={onBack}
          size={ms(20)}
          iconName="chevron-back"
          variant="cream"
          accessibilityLabel="Back to welcome"
        />

        <View style={styles.stepIndicator}>
          <AppText style={styles.stepOrange}>01</AppText>
          <AppText style={styles.stepSlash}> / </AppText>
          <AppText style={styles.stepMuted}>02</AppText>
        </View>
      </View>

      {/* Headline + TWO STEPS Seal */}
      <View style={styles.headlineContainer}>
        <View style={styles.headlineTextCol}>
          <AppText style={styles.headlineWhite}>
            {mode === 'phone' ? 'YOUR NUMBER' : 'YOUR EMAIL'}
          </AppText>
          <AppText style={styles.headlineWhite}>IS THE WHOLE</AppText>
          <AppText style={styles.headlineOrange}>SIGN-UP.</AppText>
        </View>

        <View style={styles.sealWrapper} pointerEvents="none">
          <TwoStepsSeal />
        </View>
      </View>

      {/* Contact Input Card: Cream Capsule with Phone or Email input and SEND / SENT button */}
      <Pressable
        onPress={() => {
          if (mode === 'phone') {
            phoneInputRef.current?.focus();
          } else {
            emailInputRef.current?.focus();
          }
        }}
        style={[
          styles.phonePillCard,
          { minHeight: Math.max(touchTarget.min, vs(54, 48, 60)) },
          isContactFocused && styles.inputCardFocused,
        ]}
      >
        {mode === 'phone' ? (
          <View style={styles.phoneTextRow}>
            <AppText style={styles.countryCodeText}>+91</AppText>
            <TextInput
              ref={phoneInputRef}
              value={phone}
              onChangeText={handlePhoneChange}
              onFocus={() => setIsContactFocused(true)}
              onBlur={() => setIsContactFocused(false)}
              keyboardType="phone-pad"
              placeholder="Enter your mobile number"
              placeholderTextColor="#A8A29E"
              maxLength={14}
              style={styles.phoneInput}
            />
          </View>
        ) : (
          <View style={styles.emailTextRow}>
            <Ionicons name="mail-outline" size={ms(20)} color="#08090C" style={styles.emailIcon} />
            <TextInput
              ref={emailInputRef}
              value={email}
              onChangeText={setEmail}
              onFocus={() => setIsContactFocused(true)}
              onBlur={() => setIsContactFocused(false)}
              keyboardType="email-address"
              placeholder="Enter your email"
              placeholderTextColor="#A8A29E"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.emailInput}
            />
          </View>
        )}

        <TouchableOpacity
          style={[styles.sentPill, !codeSent && styles.sendPillActive, { minHeight: touchTarget.min - 10 }]}
          activeOpacity={0.8}
          onPress={handleSendCode}
        >
          <AppText numberOfLines={1} style={[styles.sentPillText, !codeSent && styles.sendPillActiveText]}>
            {codeSent ? 'SENT' : 'SEND'}
          </AppText>
        </TouchableOpacity>
      </Pressable>

      {/* Mode switcher toggle */}
      <TouchableOpacity
        onPress={() => {
          const nextMode = mode === 'phone' ? 'email' : 'phone';
          setMode(nextMode);
          setCodeSent(false);
          setResendTimer(0);
          setOtp(['', '', '', '', '', '']);
        }}
        style={[styles.switchModeRow, { minHeight: touchTarget.min - 8 }]}
        activeOpacity={0.7}
      >
        <AppText numberOfLines={1} style={styles.switchModeText}>
          {mode === 'phone' ? 'Use email address instead →' : 'Use mobile number (+91) instead →'}
        </AppText>
      </TouchableOpacity>

      {/* Code from SMS / Email section with manual 6-digit entry */}
      <View style={styles.codeSection}>
        <AppText style={styles.codeFromSmsLabel}>
          {mode === 'phone' ? 'CODE FROM SMS' : 'CODE FROM EMAIL'}
        </AppText>

        {/* 6 Square Rounded Digit Boxes with manual interactive input */}
        <View style={styles.otpRow}>
          {[0, 1, 2, 3, 4, 5].map((index) => {
            const isFocused = focusedIndex === index;
            return (
              <View
                key={index}
                style={[
                  styles.otpCell,
                  { minHeight: vs(52, 46, 56) },
                  isFocused ? styles.otpCellActive : undefined,
                ]}
              >
                <TextInput
                  ref={(ref) => {
                    otpInputs.current[index] = ref;
                  }}
                  value={otp[index]}
                  onChangeText={(val) => handleOtpChange(val, index)}
                  onKeyPress={(e) => handleOtpKeyPress(e, index)}
                  onFocus={() => setFocusedIndex(index)}
                  onBlur={() => setFocusedIndex((curr) => (curr === index ? -1 : curr))}
                  keyboardType="number-pad"
                  maxLength={6}
                  selectTextOnFocus
                  textAlign="center"
                  placeholder="·"
                  placeholderTextColor="#4B5563"
                  style={styles.otpBox}
                />
              </View>
            );
          })}
        </View>

        {codeSent ? (
          <AppText style={styles.messagesSubtext}>
            {resendTimer > 0 ? (
              `${mode === 'phone' ? 'From Messages' : 'Check inbox / spam'} · resend in 0:${resendTimer < 10 ? `0${resendTimer}` : resendTimer}`
            ) : (
              <AppText style={styles.resendLink} onPress={handleSendCode}>
                Didn't get code? Tap to Resend
              </AppText>
            )}
          </AppText>
        ) : (
          <AppText style={styles.messagesSubtext}>
            {mode === 'phone'
              ? 'Tap SEND to receive your verification SMS'
              : 'Tap SEND to receive your verification email code'}
          </AppText>
        )}
      </View>

      {/* Name input card */}
      <Pressable
        onPress={() => nameInputRef.current?.focus()}
        style={[
          styles.nameCard,
          { minHeight: Math.max(touchTarget.min, vs(54, 48, 60)) },
          isNameFocused && styles.inputCardFocused,
        ]}
      >
        <AppText style={styles.nameLabel}>Name</AppText>
        <TextInput
          ref={nameInputRef}
          value={name}
          onChangeText={setName}
          onFocus={() => setIsNameFocused(true)}
          onBlur={() => setIsNameFocused(false)}
          placeholder="Enter your name"
          placeholderTextColor="#A8A29E"
          style={styles.nameInputText}
          autoCapitalize="words"
        />
      </Pressable>

      {/* Bottom Verify Cream Capsule Button */}
      <View style={styles.footerSection}>
        <TouchableOpacity
          onPress={handleVerify}
          activeOpacity={0.88}
          style={[styles.verifyPill, { minHeight: Math.max(touchTarget.min, vs(54, 48, 60)) }]}
        >
          <AppText numberOfLines={1} style={styles.verifyPillText}>VERIFY  →</AppText>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingVertical: spacing[12],
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[16],
  },
  backButton: {
    borderRadius: borderRadius.full,
    backgroundColor: '#FFF2DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepOrange: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FF5500',
    fontFamily: 'sans-serif-condensed',
  },
  stepSlash: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '700',
  },
  stepMuted: {
    fontSize: 18,
    fontWeight: '800',
    color: '#6B7280',
    fontFamily: 'sans-serif-condensed',
  },
  headlineContainer: {
    position: 'relative',
    marginBottom: spacing[16],
  },
  headlineTextCol: {
    zIndex: 1,
  },
  headlineWhite: {
    fontSize: 42,
    fontWeight: '900',
    color: '#FFF2DC',
    lineHeight: 44,
    letterSpacing: -1,
    fontFamily: 'sans-serif-condensed',
  },
  headlineOrange: {
    fontSize: 42,
    fontWeight: '900',
    color: '#FF5500',
    lineHeight: 44,
    letterSpacing: -1,
    fontFamily: 'sans-serif-condensed',
  },
  sealWrapper: {
    position: 'absolute',
    right: spacing[8],
    bottom: -spacing[4],
    zIndex: 2,
  },
  phonePillCard: {
    backgroundColor: '#FFF2DC',
    borderRadius: borderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[16],
    marginBottom: spacing[8],
    borderWidth: 2,
    borderColor: '#E8DEC8',
  },
  phoneTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  countryCodeText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#08090C',
    marginRight: spacing[8],
    fontFamily: 'sans-serif-condensed',
  },
  phoneInput: {
    fontSize: 18,
    fontWeight: '800',
    color: '#08090C',
    flex: 1,
    height: 48,
    paddingVertical: 8,
    paddingHorizontal: 0,
    ...(Platform.OS === 'web'
      ? ({
          outlineStyle: 'none',
          outlineWidth: 0,
          borderStyle: 'none',
          borderWidth: 0,
        } as any)
      : {}),
  },
  emailTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing[8],
  },
  emailIcon: {
    marginRight: spacing[8],
  },
  emailInput: {
    fontSize: 16,
    fontWeight: '800',
    color: '#08090C',
    flex: 1,
    height: 48,
    paddingVertical: 8,
    paddingHorizontal: 0,
    ...(Platform.OS === 'web'
      ? ({
          outlineStyle: 'none',
          outlineWidth: 0,
          borderStyle: 'none',
          borderWidth: 0,
        } as any)
      : {}),
  },
  sentPill: {
    backgroundColor: '#08090C',
    paddingHorizontal: spacing[12],
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendPillActive: {
    backgroundColor: '#FF5500',
  },
  sentPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.6,
    fontFamily: 'sans-serif-condensed',
  },
  sendPillActiveText: {
    color: '#FFFFFF',
  },
  switchModeRow: {
    marginBottom: spacing[16],
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  switchModeText: {
    color: '#FF5500',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  codeSection: {
    marginBottom: spacing[16],
  },
  codeFromSmsLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: spacing[8],
    fontFamily: 'sans-serif-condensed',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing[8],
    marginBottom: spacing[8],
    width: '100%',
    minWidth: 0,
  },
  otpBox: {
    flex: 1,
    width: '100%',
    minWidth: 0,
    color: '#08090C',
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '900',
    fontFamily: 'sans-serif-condensed',
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  otpCell: {
    flex: 1,
    width: 0,
    minWidth: 0,
    borderRadius: borderRadius.sm,
    backgroundColor: '#FFF2DC',
    borderWidth: 1.5,
    borderColor: '#E8DEC8',
  },
  otpCellActive: {
    borderWidth: 2,
    borderColor: '#FF5500',
  },
  messagesSubtext: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: spacing[4],
  },
  resendLink: {
    color: '#FF5500',
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  nameCard: {
    backgroundColor: '#FFF2DC',
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing[16],
    paddingVertical: spacing[8],
    marginBottom: spacing[8],
    borderWidth: 2,
    borderColor: '#E8DEC8',
  },
  inputCardFocused: {
    borderColor: '#FF5500',
    borderWidth: 2,
    backgroundColor: '#FFF8EE',
    ...Platform.select({
      ios: {
        shadowColor: '#FF5500',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  nameLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#78716C',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nameInputText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#08090C',
    height: 44,
    marginTop: 2,
    paddingVertical: 4,
    paddingHorizontal: 0,
    ...(Platform.OS === 'web'
      ? ({
          outlineStyle: 'none',
          outlineWidth: 0,
          borderStyle: 'none',
          borderWidth: 0,
        } as any)
      : {}),
  },
  footerSection: {
    marginTop: spacing[4],
  },
  verifyPill: {
    backgroundColor: '#FFF2DC',
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  verifyPillText: {
    color: '#08090C',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.6,
    fontFamily: 'sans-serif-condensed',
  },
});
