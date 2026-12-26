import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
  Image,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { SHEET_STONE_BG } from '../tickets/BookingConfirmationViews';

const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');

export interface Screen76LogoutSheetProps {
  visible?: boolean;
  onClose?: () => void;
  onConfirmLogout?: () => void;
  isStandaloneScreen?: boolean;
  onNavigateBoard9Screen?: (screenId: string) => void;
}

export const Screen76LogoutSheet: React.FC<Screen76LogoutSheetProps> = ({
  visible = true,
  onClose,
  onConfirmLogout,
  isStandaloneScreen = false,
}) => {
  const sheetBody = (
    <View style={styles.sheetContainer}>
      <View style={styles.dragHandle} />

      <View style={styles.sheetHeader}>
        <Text style={styles.sheetTitle}>Log out?</Text>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.8}>
          <Ionicons name="close" size={18} color="#111214" />
        </TouchableOpacity>
      </View>

      <Text style={styles.sheetSubtitle}>
        Your tickets stay saved to your number. Log back in anytime with a code.
      </Text>

      <TouchableOpacity style={styles.redPillBtn} onPress={onConfirmLogout} activeOpacity={0.88}>
        <Text style={styles.redPillText}>Log out</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.stayWrap} onPress={onClose} activeOpacity={0.75}>
        <Text style={styles.stayText}>Stay logged in</Text>
      </TouchableOpacity>
    </View>
  );

  if (isStandaloneScreen) {
    return (
      <View style={styles.standaloneRoot}>
        <StatusBar barStyle="light-content" />

        {/* Dimmed You Tab Preview Behind Bottom Sheet */}
        <View style={styles.dimmedBackdrop}>
          <View style={styles.bgHeaderRow}>
            <Image source={WelcomeCollageImg} style={styles.bgAvatar} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.bgName}>Account</Text>
              <Text style={styles.bgPhone}>Profile</Text>
            </View>
            <View style={styles.bgEditPill}>
              <Text style={styles.bgEditText}>Edit</Text>
            </View>
          </View>

          <View style={styles.bgStatsRow}>
            {['0', '0', '0'].map((n, i) => (
              <View key={i} style={styles.bgStatCard}>
                <Text style={styles.bgStatNum}>{n}</Text>
              </View>
            ))}
          </View>

          <View style={styles.bgMenuCard}>
            <Text style={styles.bgMenuItem}>Shoe locker</Text>
          </View>
          <View style={styles.bgScrim} />
        </View>

        {sheetBody}
      </View>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        {sheetBody}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  standaloneRoot: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
    justifyContent: 'space-between',
  },
  dimmedBackdrop: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 18,
    position: 'relative',
  },
  bgHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  bgAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    opacity: 0.45,
  },
  bgName: {
    color: '#6E7077',
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 20,
  },
  bgPhone: {
    color: '#4F5259',
    fontSize: 12,
  },
  bgEditPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#262830',
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  bgEditText: {
    color: '#6E7077',
    fontSize: 12,
  },
  bgStatsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  bgStatCard: {
    flex: 1,
    height: 68,
    borderRadius: 14,
    backgroundColor: '#121318',
    padding: 12,
  },
  bgStatNum: {
    color: '#6E7077',
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
  },
  bgMenuCard: {
    height: 64,
    borderRadius: 16,
    backgroundColor: '#121318',
    padding: 16,
    justifyContent: 'center',
  },
  bgMenuItem: {
    color: '#6E7077',
    fontSize: 14,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  bgScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(9,10,13,0.45)',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: SHEET_STONE_BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#B8B8B3',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 25,
    color: '#111214',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSubtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 8,
    marginBottom: 20,
  },
  redPillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#B32B23',
    alignItems: 'center',
    justifyContent: 'center',
  },
  redPillText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  stayWrap: {
    marginTop: 14,
    alignSelf: 'center',
  },
  stayText: {
    fontSize: 13.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    textDecorationLine: 'underline',
  },
});
