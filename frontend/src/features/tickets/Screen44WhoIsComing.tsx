import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent } from '../../types';
import { useApp } from '../../store/AppContext';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { STONE_BG } from './BookingConfirmationViews';
import { formatIndianMobileDisplay, validateIndianMobile } from '../../utils/phoneValidation';

const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');

export interface Screen44WhoIsComingProps {
  event?: AltEvent;
  totalPrice?: number;
  ticketQuantity?: number;
  onBack: () => void;
  onContinue: (guestData: { name: string; phone: string }) => void;
}

export const Screen44WhoIsComing: React.FC<Screen44WhoIsComingProps> = ({
  totalPrice = 0,
  ticketQuantity = 2,
  onBack,
  onContinue,
}) => {
  const { user } = useApp();
  const [guestName, setGuestName] = useState('');
  const [guestPhoneDigits, setGuestPhoneDigits] = useState('');

  const firstName = (user?.name || 'You').trim().split(/\s+/)[0];
  const displayTotal = totalPrice;
  const phoneCheck = validateIndianMobile(guestPhoneDigits);
  const canContinue = guestName.trim().length > 0 && phoneCheck.valid;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.whiteCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color="#111214" />
        </TouchableOpacity>
        <Text style={styles.topCenterLabel}>
          {ticketQuantity} tickets, ₹{displayTotal}
        </Text>
        <View style={styles.topSpacer} />
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>Who's coming with you?</Text>

        {/* Ticket 1 Card */}
        <View style={styles.whiteCard}>
          <Text style={styles.cardTicketLabel}>Ticket 1</Text>
          <View style={styles.ticket1Row}>
            <Image source={WelcomeCollageImg} style={styles.avatarCircle} />
            <View style={styles.flexOne}>
              <Text style={styles.ticket1Name}>{firstName} (you)</Text>
              <Text style={styles.ticket1Meta}>Medium. Waiver signed</Text>
            </View>
            <Ionicons name="checkmark" size={18} color="#111214" />
          </View>
        </View>

        {/* Ticket 2 Card */}
        <View style={styles.whiteCard}>
          <Text style={styles.cardTicketLabel}>Ticket 2</Text>

          <Text style={styles.fieldLabel}>First name</Text>
          <TextInput
            style={styles.borderedInput}
            value={guestName}
            onChangeText={setGuestName}
            placeholder="Friend's first name"
            placeholderTextColor="#9A9994"
          />

          <Text style={[styles.fieldLabel, { marginTop: 12 }]}>WhatsApp number</Text>
          <View style={styles.borderedPhoneBox}>
            <Text style={styles.phonePrefix}>+91</Text>
            <TextInput
              style={styles.phoneInput}
              value={guestPhoneDigits}
              onChangeText={(text) => setGuestPhoneDigits(formatIndianMobileDisplay(text))}
              keyboardType="phone-pad"
              placeholder="Enter 10-digit number"
              placeholderTextColor="#9A9994"
              maxLength={14}
            />
          </View>
        </View>

        <Text style={styles.helperFootnote}>
          {guestName.trim() || 'Your friend'} gets a WhatsApp link to pick their pace and sign their own waiver. Their ticket works once they sign.
        </Text>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.blackPillBtn, !canContinue && { opacity: 0.45 }]}
          disabled={!canContinue}
          onPress={() =>
            onContinue({
              name: guestName.trim(),
              phone: `+91 ${guestPhoneDigits.trim()}`,
            })
          }
          activeOpacity={0.88}
        >
          <Text style={styles.blackPillText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
  },
  whiteCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenterLabel: {
    fontSize: 14,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  topSpacer: {
    width: 36,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#111214',
    marginBottom: 16,
  },
  whiteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    marginBottom: 12,
  },
  cardTicketLabel: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.semibold,
    marginBottom: 10,
  },
  ticket1Row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  ticket1Name: {
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  ticket1Meta: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 1,
  },
  fieldLabel: {
    fontSize: 12.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    marginBottom: 6,
  },
  borderedInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E4DF',
    paddingHorizontal: 12,
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  borderedPhoneBox: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E4DF',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  phonePrefix: {
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  phoneInput: {
    flex: 1,
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  helperFootnote: {
    fontSize: 12,
    lineHeight: 17,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  bottomBar: {
    paddingHorizontal: 18,
    paddingBottom: 22,
  },
  blackPillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
});
