import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  Image,
} from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton, HostErrorLine } from './HostUI';
import {
  extractIndianMobileDigits,
  formatIndianMobileDisplay,
  validateIndianMobile,
} from '../../utils/phoneValidation';

const HeroPhoto = require('../../../assets/host_welcome_hero.jpg');

export interface HostPhoneScreenProps {
  onBack: () => void;
  onSendCode: (phone: string) => void | Promise<void>;
  initialPhone?: string;
  isLoginMode?: boolean;
}

export const HostPhoneScreen: React.FC<HostPhoneScreenProps> = ({
  onBack,
  onSendCode,
  initialPhone = '',
  isLoginMode = false,
}) => {
  const [phone, setPhone] = useState(() => extractIndianMobileDigits(initialPhone));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const phoneCheck = validateIndianMobile(phone);
  const isComplete = phoneCheck.valid && /^[6-9]\d{9}$/.test(phone);
  const formattedPhone = formatIndianMobileDisplay(phone);

  const handleChangeText = (text: string) => {
    const raw = extractIndianMobileDigits(text);
    setPhone(raw);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handleSubmit = async () => {
    if (sending) return;
    if (!/^[6-9]\d{9}$/.test(phone) || !phoneCheck.valid) {
      setErrorMessage(
        phoneCheck.error || 'Enter a valid 10-digit Indian mobile number starting with 6–9.'
      );
      return;
    }
    setErrorMessage(null);
    setSending(true);
    try {
      await onSendCode(`+91 ${phoneCheck.display}`);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not send code right now. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Top dark hero scrim */}
      <View style={styles.heroWrap} pointerEvents="none">
        <Image source={HeroPhoto} style={styles.heroImg} resizeMode="cover" />
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="hostPhoneScrim" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#0A0A0B" stopOpacity="0.45" />
              <Stop offset="65%" stopColor="#0A0A0B" stopOpacity="0.88" />
              <Stop offset="100%" stopColor="#0A0A0B" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#hostPhoneScrim)" />
        </Svg>
      </View>

      <SafeAreaView style={styles.flexOne}>
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <HostTopHeader currentStep={1} totalSteps={4} onBack={onBack} />

          <ScrollView
            style={styles.flexOne}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <Text style={styles.heading}>
              {isLoginMode ? 'Welcome back' : 'Your phone number'}
            </Text>
            <Text style={styles.subtitle}>
              We&apos;ll text you a 6-digit code to {isLoginMode ? 'log in.' : 'start hosting.'}
            </Text>

            <View style={[styles.inputRow, errorMessage ? styles.inputRowError : null]}>
              <Text style={styles.countryPrefix}>+91</Text>
              <TextInput
                style={styles.phoneInput}
                value={formattedPhone}
                onChangeText={handleChangeText}
                keyboardType="phone-pad"
                placeholder="00000 00000"
                placeholderTextColor={HOST_COLORS.greyDim}
                maxLength={14}
                autoFocus={Platform.OS !== 'web'}
              />
            </View>

            <HostErrorLine message={errorMessage} />

            {!errorMessage && (
              <Text style={styles.helperText}>
                Only guests who book your events can see your contact details.
              </Text>
            )}
          </ScrollView>

          <View style={styles.bottomBar}>
            <HostPillButton
              label="Send code"
              variant="paper"
              loading={sending}
              disabled={!isComplete}
              onPress={handleSubmit}
            />

            <Text style={styles.legalText}>
              By going on you agree to the terms and privacy policy.
            </Text>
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
    height: 240,
  },
  heroImg: {
    width: '100%',
    height: '100%',
    opacity: 0.65,
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 58,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 34,
    color: HOST_COLORS.paper,
    lineHeight: 38,
  },
  subtitle: {
    fontSize: 14,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.regular,
    marginTop: 6,
    marginBottom: 28,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: HOST_COLORS.dividerOnDark,
    paddingVertical: 10,
    gap: 12,
  },
  inputRowError: {
    borderBottomColor: HOST_COLORS.errorOnBlack,
  },
  countryPrefix: {
    fontSize: 28,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.bold,
  },
  phoneInput: {
    flex: 1,
    fontSize: 28,
    color: HOST_COLORS.paper,
    fontFamily: HOST_FONTS.bold,
    letterSpacing: 0.8,
  },
  helperText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: HOST_COLORS.greyDim,
    fontFamily: HOST_FONTS.regular,
    marginTop: 12,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingBottom: 22,
  },
  legalText: {
    fontSize: 11.5,
    color: HOST_COLORS.greyDim,
    fontFamily: HOST_FONTS.regular,
    textAlign: 'center',
    marginTop: 12,
  },
});
