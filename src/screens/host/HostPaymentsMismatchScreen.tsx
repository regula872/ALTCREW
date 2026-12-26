import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Alert,
} from 'react-native';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton, HostPayoutSlip } from './HostUI';

export interface HostPaymentsMismatchScreenProps {
  onClose: () => void;
  onFix?: () => void;
  onUploadLetter?: () => void;
  onChatWhatsApp?: () => void;
  panName?: string;
  bankName?: string;
}

export const HostPaymentsMismatchScreen: React.FC<HostPaymentsMismatchScreenProps> = ({
  onClose,
  onFix,
  onUploadLetter,
  panName = '',
  bankName = '',
}) => {
  const handleFix = () => {
    if (onFix) onFix();
    else {
      Alert.alert('Fix my details', 'Update your bank account details to match your PAN name.', [
        { text: 'Continue', onPress: onClose },
      ]);
    }
  };

  const handleUploadLetter = () => {
    if (onUploadLetter) {
      onUploadLetter();
      return;
    }
    Alert.alert(
      'Bank letter uploaded',
      'Your bank statement showing your full name has been submitted to Razorpay for review.',
      [{ text: 'OK', onPress: onClose }]
    );
  };

  const resolvedPanName = panName.trim() || 'Not provided';
  const resolvedBankName = bankName.trim() || 'Not provided';

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader onClose={onClose} />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.heading}>One detail didn&apos;t match</Text>
          <Text style={styles.subtitle}>
            Razorpay couldn&apos;t finish the check. The name on your bank account differs from your PAN.
          </Text>

          <HostPayoutSlip
            stampLabel="MISMATCH"
            stampColor={HOST_COLORS.errorOnPaper}
            style={{ marginTop: 22 }}
          >
            <Text style={styles.slipKicker}>NAME CHECK</Text>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>PAN name</Text>
              <Text style={styles.detailValue}>{resolvedPanName}</Text>
            </View>
            <View style={[styles.detailRow, { marginTop: 10 }]}>
              <Text style={styles.detailLabel}>Bank account name</Text>
              <Text style={styles.detailValueError}>{resolvedBankName}</Text>
            </View>
          </HostPayoutSlip>

          <Text style={styles.sectionLabel}>How to fix it</Text>
          <View style={styles.stepsCard}>
            <View style={styles.stepRow}>
              <View style={styles.stepNumBadge}>
                <Text style={styles.stepNumText}>1</Text>
              </View>
              <Text style={styles.stepTitle}>Use a bank account in your full PAN name</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.stepRow}>
              <View style={styles.stepNumBadge}>
                <Text style={styles.stepNumText}>2</Text>
              </View>
              <Text style={styles.stepTitle}>Or upload a bank letter showing your full name</Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <HostPillButton label="Fix my details" variant="paper" onPress={handleFix} />
          <HostPillButton
            label="Upload a bank letter"
            variant="outline"
            leftIcon="share-outline"
            onPress={handleUploadLetter}
            style={{ marginTop: 10 }}
          />
        </View>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: HOST_COLORS.paper,
  },
  subtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: HOST_COLORS.grey,
    marginTop: 8,
  },
  slipKicker: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: HOST_COLORS.greyOnPaper,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  detailLabel: { fontFamily: HOST_FONTS.regular, fontSize: 13.5, color: HOST_COLORS.greyOnPaper },
  detailValue: { fontFamily: HOST_FONTS.bold, fontSize: 14, color: HOST_COLORS.black },
  detailValueError: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14,
    color: HOST_COLORS.errorOnPaper,
  },
  sectionLabel: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14,
    color: HOST_COLORS.paper,
    marginTop: 22,
    marginBottom: 10,
  },
  stepsCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 20,
    paddingHorizontal: 16,
  },
  stepRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, gap: 12 },
  stepNumBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { fontFamily: HOST_FONTS.bold, fontSize: 13, color: HOST_COLORS.black },
  stepTitle: { flex: 1, fontFamily: HOST_FONTS.semibold, fontSize: 14, color: HOST_COLORS.paper },
  divider: { height: 1, backgroundColor: HOST_COLORS.dividerOnDark },
  bottomBar: { paddingHorizontal: 20, paddingBottom: 22 },
});
