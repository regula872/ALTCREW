import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';
import { formatIndianMobileDisplay, validateIndianMobile } from '../../utils/phoneValidation';

export interface CoHostPermissions {
  checkIn: boolean;
  sendBroadcasts: boolean;
  editEvent: boolean;
}

export interface HostEventCoHostScreenProps {
  initialPhone?: string;
  initialPermissions?: CoHostPermissions;
  hostPhone?: string;
  onBack: () => void;
  onSendInvite?: (phone: string, permissions: CoHostPermissions) => void;
  onRemove?: () => void;
}

export const HostEventCoHostScreen: React.FC<HostEventCoHostScreenProps> = ({
  initialPhone = '',
  initialPermissions = {
    checkIn: true,
    sendBroadcasts: false,
    editEvent: false,
  },
  hostPhone = '',
  onBack,
  onSendInvite,
  onRemove,
}) => {
  const [phone, setPhone] = useState(() => formatIndianMobileDisplay(initialPhone || ''));
  const [checkIn, setCheckIn] = useState(initialPermissions.checkIn);
  const [sendBroadcasts, setSendBroadcasts] = useState(initialPermissions.sendBroadcasts);
  const [editEvent, setEditEvent] = useState(initialPermissions.editEvent);

  const initialPermsKey = JSON.stringify({
    phone: initialPhone || '',
    checkIn: initialPermissions?.checkIn ?? true,
    sendBroadcasts: Boolean(initialPermissions?.sendBroadcasts),
    editEvent: Boolean(initialPermissions?.editEvent),
  });
  const syncedKeyRef = useRef(initialPermsKey);

  useEffect(() => {
    if (syncedKeyRef.current !== initialPermsKey) {
      syncedKeyRef.current = initialPermsKey;
      setPhone(formatIndianMobileDisplay(initialPhone || ''));
      setCheckIn(initialPermissions?.checkIn ?? true);
      setSendBroadcasts(Boolean(initialPermissions?.sendBroadcasts));
      setEditEvent(Boolean(initialPermissions?.editEvent));
    }
  }, [initialPermsKey, initialPhone, initialPermissions]);

  const handleSend = () => {
    const check = validateIndianMobile(phone);
    if (!check.valid) {
      Alert.alert('Invalid mobile number', check.error || 'Enter a valid 10-digit Indian mobile number (+91).');
      return;
    }
    const cleanHostDigits = (hostPhone || '').replace(/\D/g, '').slice(-10);
    if (cleanHostDigits && check.digits === cleanHostDigits) {
      Alert.alert('Same number', 'You are already the host for this event. Enter a different teammate number.');
      return;
    }
    if (onSendInvite) {
      onSendInvite(`+91 ${check.display}`, { checkIn, sendBroadcasts, editEvent });
    } else {
      onBack();
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.82}
            style={styles.backCircleBtn}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color="#111214" />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.heading}>Add a co-host</Text>
          <Text style={styles.subtitle}>Someone you trust to help on the day.</Text>

          <Text style={styles.fieldLabel}>Their phone number</Text>
          <View style={styles.phoneCard}>
            <Text style={styles.prefixText}>+91</Text>
            <View style={styles.prefixDivider} />
            <TextInput
              style={styles.phoneInput}
              value={phone}
              onChangeText={(text) => setPhone(formatIndianMobileDisplay(text))}
              placeholder="Enter 10-digit number"
              placeholderTextColor="#9A9994"
              keyboardType="phone-pad"
              maxLength={14}
            />
          </View>

          <Text style={styles.helperCaption}>
            Not on altcrew yet? We&apos;ll text them an invite link.
          </Text>

          <Text style={styles.sectionTitle}>What can they do?</Text>

          {/* Toggle 1 */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>Check people in</Text>
              <Text style={styles.toggleSub}>Scan tickets, see the guest list</Text>
            </View>
            <Switch
              value={checkIn}
              onValueChange={setCheckIn}
              trackColor={{ false: '#D6D4CC', true: '#0F1012' }}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Toggle 2 */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>Send broadcasts</Text>
              <Text style={styles.toggleSub}>Message guests of this event</Text>
            </View>
            <Switch
              value={sendBroadcasts}
              onValueChange={setSendBroadcasts}
              trackColor={{ false: '#D6D4CC', true: '#0F1012' }}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Toggle 3 */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleCopy}>
              <Text style={styles.toggleTitle}>Edit the event</Text>
              <Text style={styles.toggleSub}>Change details, not price</Text>
            </View>
            <Switch
              value={editEvent}
              onValueChange={setEditEvent}
              trackColor={{ false: '#D6D4CC', true: '#0F1012' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.privacyNoteRow}>
            <Ionicons name="lock-closed-outline" size={14} color="#7A7974" />
            <Text style={styles.privacyNoteText}>
              Co-hosts never see your earnings or bank details.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity onPress={handleSend} activeOpacity={0.88} style={styles.blackPillBtn}>
            <Text style={styles.blackPillText}>{initialPhone ? 'Update co-host' : 'Send invite'}</Text>
          </TouchableOpacity>
          {Boolean(initialPhone) && onRemove && (
            <TouchableOpacity
              onPress={onRemove}
              activeOpacity={0.82}
              style={{ alignItems: 'center', paddingTop: 12 }}
            >
              <Text style={{ fontFamily: ONBOARDING_FONTS.semibold, fontSize: 13.5, color: '#DC2626' }}>
                Remove co-host
              </Text>
            </TouchableOpacity>
          )}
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
  topHeader: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 6,
  },
  backCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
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
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: '#6D6C67',
    marginTop: 6,
    marginBottom: 18,
  },
  fieldLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#6D6C67',
    marginBottom: 8,
  },
  phoneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 54,
  },
  prefixText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#111214',
  },
  prefixDivider: {
    width: 1,
    height: 22,
    backgroundColor: '#E5E3DB',
    marginHorizontal: 12,
  },
  phoneInput: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 15,
    color: '#111214',
    padding: 0,
  },
  helperCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 8,
  },
  sectionTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
    marginTop: 22,
    marginBottom: 14,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    gap: 12,
  },
  toggleCopy: {
    flex: 1,
  },
  toggleTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
  },
  toggleSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
  },
  privacyNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 6,
  },
  privacyNoteText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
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
