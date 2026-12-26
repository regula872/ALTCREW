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

export interface HostLogoutSheetProps {
  visible: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export const HostLogoutSheet: React.FC<HostLogoutSheetProps> = ({
  visible,
  onClose,
  onLogout,
}) => {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.sheetContainer} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handleBar} />

          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Log out?</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeCircle}
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel="Close log out sheet"
            >
              <Ionicons name="close" size={18} color="#111214" />
            </TouchableOpacity>
          </View>

          <Text style={styles.subtitle}>
            Your events keep running. Log back in anytime with your phone number.
          </Text>

          <TouchableOpacity
            onPress={onLogout}
            activeOpacity={0.88}
            style={styles.logoutBtn}
            accessibilityRole="button"
            accessibilityLabel="Log out"
          >
            <Text style={styles.logoutBtnText}>Log out</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.75}
            style={styles.stayLoggedInBtn}
            accessibilityRole="button"
            accessibilityLabel="Stay logged in"
          >
            <Text style={styles.stayLoggedInBtnText}>Stay logged in</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: STONE_BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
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
    marginBottom: 10,
  },
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
    color: '#111214',
  },
  closeCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#6D6C67',
    marginBottom: 20,
  },
  logoutBtn: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#B4281E',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  logoutBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  stayLoggedInBtn: {
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  stayLoggedInBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
    textDecorationLine: 'underline',
  },
});
