import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG, StoneProgressHeader } from '../../features/tickets/BookingConfirmationViews';

export interface HostMembershipPriceScreenProps {
  initialPrice?: number;
  initialYearlyPrice?: number;
  initialCycle?: 'MONTHLY' | 'YEARLY';
  onBack: () => void;
  onNext: (priceData: {
    price: number;
    yearlyPrice: number;
    cycle: 'MONTHLY' | 'YEARLY';
  }) => void;
}

export const HostMembershipPriceScreen: React.FC<HostMembershipPriceScreenProps> = ({
  initialPrice = 0,
  initialYearlyPrice = 0,
  initialCycle = 'MONTHLY',
  onBack,
  onNext,
}) => {
  const [cycle, setCycle] = useState<'MONTHLY' | 'YEARLY'>(initialCycle || 'MONTHLY');
  const [price, setPrice] = useState<number>(initialPrice || 0);
  const [yearlyPrice, setYearlyPrice] = useState<number>(initialYearlyPrice || 0);
  const [offerYearlyOpt, setOfferYearlyOpt] = useState<boolean>(false);

  const activeAmount = cycle === 'MONTHLY' ? price : yearlyPrice;
  const hostPayout = Math.round(activeAmount * 0.92);

  const handleAmountChange = (text: string) => {
    const numeric = parseInt(text.replace(/[^0-9]/g, ''), 10) || 0;
    if (cycle === 'MONTHLY') {
      setPrice(numeric);
      setYearlyPrice(numeric * 10);
    } else {
      setYearlyPrice(numeric);
      setPrice(Math.round(numeric / 10));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        <StoneProgressHeader step={2} totalSteps={3} onBack={onBack} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.heading}>Set the price</Text>

          {/* Monthly / Yearly Toggle */}
          <View style={styles.segmentedWrap}>
            {(['MONTHLY', 'YEARLY'] as const).map((item) => {
              const active = cycle === item;
              return (
                <TouchableOpacity
                  key={item}
                  onPress={() => setCycle(item)}
                  activeOpacity={0.85}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {item === 'MONTHLY' ? 'Monthly' : 'Yearly'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Hero Price Card */}
          <View style={styles.priceHeroCard}>
            <View style={styles.priceInputRow}>
              <Text style={styles.rupeeSign}>₹</Text>
              <TextInput
                style={styles.priceInput}
                value={String(activeAmount || '')}
                onChangeText={handleAmountChange}
                keyboardType="numeric"
                maxLength={5}
                placeholder="0"
                placeholderTextColor="#9A9994"
              />
            </View>
            <Text style={styles.payoutSub}>
              {cycle === 'MONTHLY' ? 'a month' : 'a year'}. You get ₹
              {hostPayout.toLocaleString('en-IN')} per member. altcrew keeps 8%
            </Text>
          </View>

          {/* Secondary Yearly Option Card */}
          <TouchableOpacity
            onPress={() => setOfferYearlyOpt((prev) => !prev)}
            activeOpacity={0.86}
            style={styles.yearlyCard}
          >
            <View style={styles.yearlyCopy}>
              <Text style={styles.yearlyTitle}>
                {cycle === 'MONTHLY'
                  ? `Yearly at ₹${yearlyPrice.toLocaleString('en-IN')}`
                  : `Monthly at ₹${price.toLocaleString('en-IN')}`}
              </Text>
              <Text style={styles.yearlySub}>
                Save 2 months. We set this for you. Tap to change
              </Text>
            </View>
            <View style={[styles.radioCircle, offerYearlyOpt && styles.radioCircleActive]}>
              {offerYearlyOpt && <Ionicons name="checkmark" size={13} color="#FFFFFF" />}
            </View>
          </TouchableOpacity>

          <Text style={styles.footerCaption}>
            Members cancel anytime from their profile. Money comes to your bank with your ticket money.
          </Text>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() =>
              onNext({
                price: price || 499,
                yearlyPrice: yearlyPrice || 4990,
                cycle,
              })
            }
            activeOpacity={0.88}
            style={styles.blackPillBtn}
          >
            <Text style={styles.blackPillText}>Next</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  container: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: '#111214',
    marginBottom: 18,
  },
  segmentedWrap: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    padding: 4,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#0F1012',
  },
  segmentText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14,
    color: '#111214',
  },
  segmentTextActive: {
    fontFamily: ONBOARDING_FONTS.bold,
    color: '#FFFFFF',
  },
  priceHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 22,
    paddingHorizontal: 18,
    alignItems: 'center',
    marginBottom: 12,
  },
  priceInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rupeeSign: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 40,
    color: '#111214',
    marginRight: 2,
  },
  priceInput: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 40,
    color: '#111214',
    padding: 0,
    minWidth: 74,
    textAlign: 'center',
  },
  payoutSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    textAlign: 'center',
    marginTop: 6,
  },
  yearlyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 15,
    marginBottom: 14,
  },
  yearlyCopy: {
    flex: 1,
    paddingRight: 10,
  },
  yearlyTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
  },
  yearlySub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: '#7A7974',
    marginTop: 2,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#C4C2BA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    backgroundColor: '#0F1012',
    borderColor: '#0F1012',
  },
  footerCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: '#7A7974',
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
  },
  blackPillBtn: {
    height: 56,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15.5,
    color: '#FFFFFF',
  },
});
