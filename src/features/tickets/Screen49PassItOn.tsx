import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Alert,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent, Ticket } from '../../types';
import { ticketService } from '../../services/ticketService';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { STONE_BG } from './BookingConfirmationViews';
import { formatIndianMobileDisplay, validateIndianMobile } from '../../utils/phoneValidation';

const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');

export interface Screen49PassItOnProps {
  ticket?: Ticket;
  event?: AltEvent;
  onBack: () => void;
  onTransferSuccess?: (friendData: { name: string; phone: string }) => Promise<void> | void;
  onKeepTicket: () => void;
  onDone: () => void;
  onCancelTransfer?: () => void;
  initialStep?: 'form' | 'sent';
}

export const Screen49PassItOn: React.FC<Screen49PassItOnProps> = ({
  ticket,
  onBack,
  onTransferSuccess,
  onKeepTicket,
  onDone,
  onCancelTransfer,
  initialStep = 'form',
}) => {
  const [step, setStep] = useState<'form' | 'sent'>(initialStep);
  const [friendName, setFriendName] = useState('');
  const [friendPhoneDigits, setFriendPhoneDigits] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);

  const displayFriend = friendName.trim() || 'your friend';

  const handleSendTicket = async () => {
    if (isTransferring) return;
    if (!friendName.trim()) {
      Alert.alert('Notice', "Please enter your friend's first name.");
      return;
    }
    const check = validateIndianMobile(friendPhoneDigits);
    if (!check.valid) {
      Alert.alert('Invalid mobile number', check.error || 'Enter a valid 10-digit Indian mobile number (+91).');
      return;
    }
    setIsTransferring(true);
    try {
      const formattedPhone = `+91 ${check.display}`;
      if (onTransferSuccess) {
        await onTransferSuccess({ name: displayFriend, phone: formattedPhone });
      } else if (ticket?.id) {
        await ticketService.transferTicket(ticket.id, displayFriend, formattedPhone);
      } else {
        throw new Error('No active ticket selected to transfer.');
      }
      setStep('sent');
    } catch (err: any) {
      Alert.alert('Transfer Failed', err?.message || 'Unable to transfer this ticket right now.');
    } finally {
      setIsTransferring(false);
    }
  };

  const handleTakeItBack = () => {
    Alert.alert(
      'Take ticket back',
      `Cancel transfer and keep your ticket instead of sending to ${displayFriend}?`,
      [
        { text: 'Wait', style: 'cancel' },
        {
          text: 'Take it back',
          onPress: () => {
            if (onCancelTransfer) onCancelTransfer();
            else onKeepTicket();
          },
        },
      ]
    );
  };

  if (step === 'sent') {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" />

        <View style={styles.topBar}>
          <TouchableOpacity style={styles.whiteCircleBtn} onPress={onDone} activeOpacity={0.8}>
            <Ionicons name="close" size={18} color="#111214" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Image source={DiscoverPoster2} style={styles.recipientAvatar} />

          <Text style={styles.heading}>Sent to {displayFriend}</Text>
          <Text style={styles.subtitle}>
            He has a WhatsApp link. Until he accepts, the ticket is still yours and you can take it back.
          </Text>

          <View style={styles.statusCard}>
            <View style={styles.statusRow}>
              <Text style={styles.statusKey}>Status</Text>
              <View style={styles.statusDotVal}>
                <View style={styles.statusDot} />
                <Text style={styles.statusVal}>Waiting for {displayFriend}</Text>
              </View>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusKey}>Sent</Text>
              <Text style={styles.statusVal}>Just now</Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.blackPillBtn} onPress={onDone} activeOpacity={0.88}>
            <Text style={styles.blackPillText}>Done</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.whitePillBtn} onPress={handleTakeItBack} activeOpacity={0.88}>
            <Text style={styles.whitePillText}>Take it back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.whiteCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color="#111214" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>Pass it on</Text>
        <Text style={styles.subtitle}>
          Your ticket moves to them. They pick a pace group and sign the waiver.
        </Text>

        <Text style={styles.fieldLabel}>Their first name</Text>
        <TextInput
          style={styles.whiteInput}
          value={friendName}
          onChangeText={setFriendName}
          placeholder="First name"
          placeholderTextColor="#9A9994"
        />

        <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Their WhatsApp number</Text>
        <View style={styles.phoneInputCard}>
          <Text style={styles.phonePrefix}>+91</Text>
          <TextInput
            style={styles.phoneInput}
            value={friendPhoneDigits}
            onChangeText={(text) => setFriendPhoneDigits(formatIndianMobileDisplay(text))}
            keyboardType="phone-pad"
            placeholder="Enter 10-digit number"
            placeholderTextColor="#9A9994"
            maxLength={14}
          />
        </View>

        <Text style={styles.helperFootnote}>
          Once {displayFriend} accepts, your QR code stops working. No money changes hands in altcrew.
        </Text>
      </ScrollView>

      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.blackPillIconBtn} onPress={handleSendTicket} activeOpacity={0.88}>
          <Ionicons name="chatbubble-outline" size={16} color="#FFFFFF" />
          <Text style={styles.blackPillText}>Send ticket to {displayFriend}</Text>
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
  topBar: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 6,
  },
  whiteCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 24,
  },
  recipientAvatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginBottom: 14,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#111214',
    lineHeight: 33,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 6,
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    marginBottom: 8,
  },
  whiteInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    height: 50,
    paddingHorizontal: 14,
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  phoneInputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    height: 50,
    paddingHorizontal: 14,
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
    marginTop: 12,
  },

  // Sent state (49b)
  statusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    gap: 11,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusKey: {
    fontSize: 13,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  statusDotVal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#8E929B',
  },
  statusVal: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },

  bottomActions: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    gap: 10,
  },
  blackPillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillIconBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#111214',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  blackPillText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  whitePillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whitePillText: {
    color: '#111214',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
});
