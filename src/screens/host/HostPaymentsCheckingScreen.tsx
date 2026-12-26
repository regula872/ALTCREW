import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS, maskAccount } from './hostDesign';
import {
  HostFadeScreen,
  HostTopHeader,
  HostPillButton,
  HostPayoutSlip,
  HostRunningLine,
  HostCheckPop,
} from './HostUI';

export interface HostPaymentsCheckingScreenProps {
  onClose: () => void;
  onGoHome: () => void;
  onGetHelp?: () => void;
  isVerified?: boolean;
  submittedAtLabel?: string;
  onVerifyNow?: () => void;
  onSimulateMismatch?: () => void;
  bankDetails?: {
    accountNumber?: string;
    ifsc?: string;
    accountHolderName?: string;
    bankName?: string;
  };
}

export const HostPaymentsCheckingScreen: React.FC<HostPaymentsCheckingScreenProps> = ({
  onClose,
  onGoHome,
  onGetHelp,
  isVerified: initialVerified = false,
  submittedAtLabel = 'Submitted just now',
  onVerifyNow,
  onSimulateMismatch,
  bankDetails,
}) => {
  const [verified, setVerified] = useState(initialVerified);

  const handleToggleVerify = () => {
    if (!verified) {
      setVerified(true);
      onVerifyNow?.();
    }
  };

  const handleProblemLink = () => {
    if (onSimulateMismatch) {
      onSimulateMismatch();
    } else if (onGetHelp) {
      onGetHelp();
    } else {
      Alert.alert(
        'Host Support',
        'Need help with Razorpay verification? Contact host-support@altcrew.club.',
        [{ text: 'OK' }]
      );
    }
  };

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader onClose={onClose} />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.heroStatus}>
            {verified ? (
              <HostCheckPop size={68} showRipple style={{ marginBottom: 16 }} />
            ) : (
              <HostRunningLine width={180} style={{ marginBottom: 22 }} />
            )}
            <Text style={styles.heading}>
              {verified ? 'Ready to sell tickets' : "We're checking your details"}
            </Text>
            <Text style={styles.subtitle}>
              {verified
                ? 'Razorpay approved your ID and bank account.'
                : "Razorpay is checking your ID and bank. We'll notify you as soon as it's done."}
            </Text>
          </View>

          <HostPayoutSlip
            stampLabel={verified ? 'VERIFIED' : 'CHECKING'}
            stampColor={verified ? HOST_COLORS.successOnPaper : '#854D0E'}
            style={{ marginTop: 22 }}
          >
            <Text style={styles.slipKicker}>PAYOUT ACCOUNT</Text>
            <Text style={styles.slipTitle}>
              {bankDetails?.accountHolderName || 'Host Account'}
            </Text>
            <Text style={styles.slipMeta}>
              {maskAccount(bankDetails?.accountNumber, bankDetails?.bankName)}
            </Text>
            <Text style={styles.slipMeta}>{submittedAtLabel}</Text>
          </HostPayoutSlip>

          {/* 3-Step Vertical Timeline */}
          <View style={styles.timelineCard}>
            <View style={styles.stepRow}>
              <View style={styles.dotDone}>
                <Ionicons name="checkmark" size={13} color={HOST_COLORS.black} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stepTitle}>Details sent</Text>
                <Text style={styles.stepSub}>{submittedAtLabel}</Text>
              </View>
            </View>

            <TouchableOpacity onPress={handleToggleVerify} activeOpacity={0.85} style={styles.stepRow}>
              <View style={verified ? styles.dotDone : styles.dotActive}>
                {verified && <Ionicons name="checkmark" size={13} color={HOST_COLORS.black} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stepTitle}>
                  {verified ? 'Verified by Razorpay' : 'Razorpay is checking'}
                </Text>
                <Text style={styles.stepSub}>
                  {verified ? 'ID and bank account confirmed' : 'Usually finishes within a day'}
                </Text>
              </View>
            </TouchableOpacity>

            <View style={styles.stepRow}>
              <View style={verified ? styles.dotDone : styles.dotPending}>
                {verified && <Ionicons name="checkmark" size={13} color={HOST_COLORS.black} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.stepTitle, !verified && { color: HOST_COLORS.greyDim }]}>
                  Sell paid tickets
                </Text>
                <Text style={styles.stepSub}>Your paid events open for booking</Text>
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <HostPillButton label="Back to Home" variant="paper" onPress={onGoHome} />
          <TouchableOpacity onPress={handleProblemLink} activeOpacity={0.75} style={styles.problemBtn}>
            <Text style={styles.problemLinkText}>Razorpay found a problem? See the fix</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 },
  heroStatus: { alignItems: 'center', marginTop: 10 },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 30,
    lineHeight: 34,
    color: HOST_COLORS.paper,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: HOST_COLORS.grey,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 10,
  },
  slipKicker: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: HOST_COLORS.greyOnPaper,
  },
  slipTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 24,
    color: HOST_COLORS.black,
    marginTop: 4,
  },
  slipMeta: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 13,
    color: HOST_COLORS.greyOnPaper,
    marginTop: 3,
  },
  timelineCard: {
    marginTop: 18,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 20,
    padding: 18,
    gap: 16,
  },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dotDone: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: HOST_COLORS.paper,
    backgroundColor: 'transparent',
  },
  dotPending: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: HOST_COLORS.greyDim,
  },
  stepTitle: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  stepSub: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 1 },
  bottomBar: { paddingHorizontal: 20, paddingBottom: 22 },
  problemBtn: { alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 14, marginTop: 4 },
  problemLinkText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 13.5,
    color: HOST_COLORS.grey,
    textDecorationLine: 'underline',
  },
});
