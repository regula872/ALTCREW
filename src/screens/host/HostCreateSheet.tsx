import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';

export interface HostCreateSheetProps {
  visible: boolean;
  onClose: () => void;
  onCreateEvent: () => void;
  onCreateMembership: () => void;
  onBroadcast?: () => void;
  onAddCoHost?: () => void;
  onCreateAnotherCrew?: () => void;
}

export const HostCreateSheet: React.FC<HostCreateSheetProps> = ({
  visible,
  onClose,
  onCreateEvent,
  onCreateMembership,
  onCreateAnotherCrew,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sheetContainer} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handleBar} />

          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>What do you want to create?</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel="Close create sheet"
            >
              <Ionicons name="close" size={19} color="#111214" />
            </TouchableOpacity>
          </View>

          {/* Option 1: Event (Black Card) */}
          <TouchableOpacity
            onPress={() => {
              onClose();
              onCreateEvent();
            }}
            activeOpacity={0.88}
            style={styles.eventCard}
          >
            <View style={styles.iconWrapDark}>
              <Ionicons name="calendar-outline" size={21} color="#FFFFFF" />
            </View>
            <View style={styles.copyCol}>
              <Text style={styles.eventCardTitle}>Event</Text>
              <Text style={styles.eventCardSub}>Run, ride, trek, yoga. Free or paid.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#9A9994" />
          </TouchableOpacity>

          {/* Option 2: Membership (White Card) */}
          <TouchableOpacity
            onPress={() => {
              onClose();
              onCreateMembership();
            }}
            activeOpacity={0.86}
            style={styles.membershipCard}
          >
            <View style={styles.iconWrapLight}>
              <Ionicons name="star-outline" size={21} color="#111214" />
            </View>
            <View style={styles.copyCol}>
              <Text style={styles.membershipCardTitle}>Membership</Text>
              <Text style={styles.membershipCardSub}>
                A monthly plan with perks for regulars.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#6D6C67" />
          </TouchableOpacity>

          {onCreateAnotherCrew && (
            <TouchableOpacity
              onPress={() => {
                onClose();
                onCreateAnotherCrew();
              }}
              activeOpacity={0.86}
              style={[styles.membershipCard, { marginTop: 10 }]}
            >
              <View style={styles.iconWrapLight}>
                <Ionicons name="people-outline" size={21} color="#111214" />
              </View>
              <View style={styles.copyCol}>
                <Text style={styles.membershipCardTitle}>New crew</Text>
                <Text style={styles.membershipCardSub}>
                  Start another athletic community or club.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#6D6C67" />
            </TouchableOpacity>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: STONE_BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 28,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#C4C2BA',
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#111214',
    flex: 1,
    paddingRight: 10,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F1012',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 10,
  },
  membershipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  iconWrapDark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  iconWrapLight: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: STONE_BG,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  copyCol: {
    flex: 1,
    paddingRight: 8,
  },
  eventCardTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  eventCardSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: '#9A9994',
    marginTop: 2,
  },
  membershipCardTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#111214',
  },
  membershipCardSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: '#7A7974',
    marginTop: 2,
  },
});
