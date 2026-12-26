import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  HOST_COLORS,
  HOST_FONTS,
  isCompanyPan,
  maskAccount,
  maskPan,
} from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton, HostPayoutSlip } from './HostUI';

export interface HostBankFormData {
  pan: string;
  accountNumber: string;
  ifsc: string;
  accountHolderName: string;
  bankName: string;
  address?: string;
  simulateMismatch?: boolean;
}

export interface HostSetupPaymentsScreenProps {
  onClose: () => void;
  onDoLater: () => void;
  onContinueRazorpay: (data?: HostBankFormData) => void;
  initialPan?: string;
  initialAccountNumber?: string;
  initialIfsc?: string;
  initialHolderName?: string;
  initialBankName?: string;
  isFixMode?: boolean;
}

export const HostSetupPaymentsScreen: React.FC<HostSetupPaymentsScreenProps> = ({
  onClose,
  onDoLater,
  onContinueRazorpay,
  initialPan = '',
  initialAccountNumber = '',
  initialIfsc = '',
  initialHolderName = '',
  initialBankName = '',
  isFixMode = false,
}) => {
  const [accountHolderName, setAccountHolderName] = useState(initialHolderName);
  const [pan, setPan] = useState(initialPan);
  const [accountNumber, setAccountNumber] = useState(initialAccountNumber);
  const [ifsc, setIfsc] = useState(initialIfsc);
  const [bankName, setBankName] = useState(initialBankName);
  const [address, setAddress] = useState('');

  const companyDetected = isCompanyPan(pan);
  const showMaskedSlip = pan.trim().length >= 4 || accountNumber.trim().length >= 4;

  const handleContinue = () => {
    const cleanName = accountHolderName.trim();
    const cleanPan = pan.trim().toUpperCase();
    const cleanAcc = accountNumber.replace(/\s+/g, '');
    const cleanIfsc = ifsc.trim().toUpperCase();
    const cleanBank = bankName.trim();
    const cleanAddr = address.trim();

    if (!cleanName) {
      Alert.alert('Full name required', 'Please enter your full name as it appears on your PAN card.');
      return;
    }
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
      Alert.alert('Valid PAN required', 'Please enter a valid 10-character PAN number (e.g. ABCDE1234K).');
      return;
    }
    if (!cleanAddr) {
      Alert.alert('Address required', 'Please enter your registered address (city, state & pincode).');
      return;
    }
    if (cleanAcc.length < 8) {
      Alert.alert('Account number required', 'Please enter a valid bank account number.');
      return;
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
      Alert.alert('Valid IFSC required', 'Please enter a valid 11-character IFSC code (e.g. HDFC0001234).');
      return;
    }
    if (!cleanBank) {
      Alert.alert('Bank name required', 'Please enter your bank name.');
      return;
    }

    onContinueRazorpay({
      pan: cleanPan,
      accountNumber: cleanAcc,
      ifsc: cleanIfsc,
      accountHolderName: cleanName,
      bankName: cleanBank,
      address: cleanAddr,
      simulateMismatch: false,
    });
  };

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <HostTopHeader onBack={onClose} rightText="About 5 min" onRightPress={onDoLater} />

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.heading}>
              {isFixMode ? 'Fix your payout details' : 'Get paid for tickets'}
            </Text>
            <Text style={styles.subtitle}>
              Razorpay verifies your PAN and bank account once. Then payouts land directly in your bank.
            </Text>

            {/* Intro ticket split card */}
            <View style={styles.splitCard}>
              <View style={styles.splitRow}>
                <Text style={styles.splitLabel}>Example ticket</Text>
                <Text style={styles.splitBig}>₹390</Text>
              </View>
              <View style={styles.splitDivider} />
              <View style={styles.splitRow}>
                <Text style={styles.splitLabel}>We keep</Text>
                <Text style={styles.splitZero}>₹0</Text>
              </View>
            </View>

            {/* Form Fields */}
            <View style={styles.formBlock}>
              <Text style={styles.inputLabel}>Full name (as on PAN)</Text>
              <TextInput
                style={styles.darkInput}
                value={accountHolderName}
                onChangeText={setAccountHolderName}
                placeholder="Enter full name"
                placeholderTextColor={HOST_COLORS.greyDim}
              />

              <Text style={styles.inputLabel}>PAN number</Text>
              <TextInput
                style={styles.darkInput}
                value={pan}
                onChangeText={(t) => setPan(t.toUpperCase())}
                placeholder="ABCDE1234K"
                placeholderTextColor={HOST_COLORS.greyDim}
                autoCapitalize="characters"
                maxLength={10}
              />
              {pan.trim().length >= 4 && (
                <View style={styles.panHintRow}>
                  <Ionicons
                    name={companyDetected ? 'business-outline' : 'person-outline'}
                    size={14}
                    color={HOST_COLORS.success}
                  />
                  <Text style={styles.panHintText}>
                    {companyDetected
                      ? 'Company / entity PAN detected (4th character ≠ P)'
                      : 'Individual PAN detected'}
                  </Text>
                </View>
              )}

              <Text style={styles.inputLabel}>Registered address</Text>
              <TextInput
                style={styles.darkInput}
                value={address}
                onChangeText={setAddress}
                placeholder="City, state & pincode"
                placeholderTextColor={HOST_COLORS.greyDim}
              />

              <Text style={styles.inputLabel}>Bank account number</Text>
              <TextInput
                style={styles.darkInput}
                value={accountNumber}
                onChangeText={setAccountNumber}
                placeholder="Enter account number"
                placeholderTextColor={HOST_COLORS.greyDim}
                keyboardType="numeric"
              />

              <View style={styles.inlineRow}>
                <View style={styles.inlineCol}>
                  <Text style={styles.inputLabel}>IFSC</Text>
                  <TextInput
                    style={styles.darkInput}
                    value={ifsc}
                    onChangeText={(t) => setIfsc(t.toUpperCase())}
                    placeholder="HDFC0001234"
                    placeholderTextColor={HOST_COLORS.greyDim}
                    autoCapitalize="characters"
                  />
                </View>
                <View style={styles.inlineCol}>
                  <Text style={styles.inputLabel}>Bank name</Text>
                  <TextInput
                    style={styles.darkInput}
                    value={bankName}
                    onChangeText={setBankName}
                    placeholder="HDFC Bank"
                    placeholderTextColor={HOST_COLORS.greyDim}
                  />
                </View>
              </View>
            </View>

            {/* Masked bank slip preview */}
            {showMaskedSlip && (
              <HostPayoutSlip
                stampLabel={companyDetected ? 'COMPANY' : 'INDIVIDUAL'}
                stampColor={HOST_COLORS.black}
                showDivider={false}
                style={{ marginTop: 18 }}
              >
                <Text style={styles.slipTitle}>Payout slip preview</Text>
                <Text style={styles.slipLine}>PAN: {maskPan(pan)}</Text>
                <Text style={styles.slipLine}>
                  Bank: {maskAccount(accountNumber, bankName || 'Bank')}
                </Text>
              </HostPayoutSlip>
            )}

            <Text style={styles.freeEventsNote}>Free events don&apos;t need payout setup.</Text>
          </ScrollView>

          <View style={styles.bottomBar}>
            <HostPillButton
              label="Continue to Razorpay"
              variant="paper"
              leftIcon="lock-closed-outline"
              onPress={handleContinue}
            />
            <HostPillButton
              label="I'll do it later"
              variant="outline"
              onPress={onDoLater}
              style={{ marginTop: 10 }}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: HOST_COLORS.paper,
  },
  subtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: HOST_COLORS.grey,
    marginTop: 6,
    marginBottom: 18,
  },
  splitCard: {
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 14,
    marginBottom: 18,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  splitLabel: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 13.5,
    color: HOST_COLORS.greyOnPaper,
  },
  splitBig: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 28,
    color: HOST_COLORS.black,
  },
  splitZero: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 26,
    color: HOST_COLORS.successOnPaper,
  },
  splitDivider: {
    height: 1,
    backgroundColor: HOST_COLORS.dividerOnPaper,
    marginVertical: 8,
  },
  formBlock: { gap: 2 },
  inputLabel: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 12,
    color: HOST_COLORS.grey,
    marginTop: 12,
    marginBottom: 6,
  },
  darkInput: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    fontFamily: HOST_FONTS.medium,
    fontSize: 14.5,
    color: HOST_COLORS.paper,
  },
  panHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  panHintText: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 12,
    color: HOST_COLORS.success,
  },
  inlineRow: { flexDirection: 'row', gap: 10 },
  inlineCol: { flex: 1 },
  slipTitle: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 13,
    color: HOST_COLORS.greyOnPaper,
    marginBottom: 8,
  },
  slipLine: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14.5,
    color: HOST_COLORS.black,
    marginTop: 3,
  },
  freeEventsNote: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12.5,
    color: HOST_COLORS.greyDim,
    marginTop: 14,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 22,
  },
});
