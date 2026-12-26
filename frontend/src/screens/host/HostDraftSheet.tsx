import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';

export interface HostDraftSheetProps {
  visible?: boolean;
  tone?: string;
  eventName?: string;
  initialDraft?: string;
  onClose: () => void;
  onUseDraft: (draft: string) => void;
  isStandaloneScreen?: boolean;
}

export const HostDraftSheet: React.FC<HostDraftSheetProps> = ({
  visible = true,
  eventName,
  initialDraft,
  onClose,
  onUseDraft,
  isStandaloneScreen = false,
}) => {
  const [draftIndex, setDraftIndex] = useState(0);

  const targetName =
    eventName && eventName.trim() ? eventName.replace(/\n/g, ' ').trim() : 'your event';

  const dynamicDrafts = [
    `Join us for ${targetName}. Open to everyone joining in — arrive 15 minutes before start time and bring water and comfortable gear.`,
    `${targetName}: community-led session open to all levels. Guided route, warm-up included, and post-session hangout.`,
    `Meet up with the crew for ${targetName}. Check the start pin and event details before heading out.`,
  ];

  const currentDraft = initialDraft || dynamicDrafts[draftIndex % dynamicDrafts.length];

  const sheetBody = (
    <View style={styles.sheetContainer}>
      <View style={styles.handleBar} />

      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Here&apos;s a draft</Text>
        <TouchableOpacity
          onPress={onClose}
          style={styles.closeBtn}
          activeOpacity={0.82}
          accessibilityRole="button"
          accessibilityLabel="Close draft"
        >
          <Ionicons name="close" size={19} color="#111214" />
        </TouchableOpacity>
      </View>

      <Text style={styles.subtitle}>
        Made from your event name, date and place. Change anything you like.
      </Text>

      <View style={styles.draftCard}>
        <Text style={styles.draftText}>{currentDraft}</Text>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          onPress={() => setDraftIndex((prev) => prev + 1)}
          activeOpacity={0.85}
          style={styles.tryAgainPill}
        >
          <Ionicons name="refresh" size={16} color="#111214" />
          <Text style={styles.tryAgainText}>Try again</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onUseDraft(currentDraft)}
          activeOpacity={0.88}
          style={styles.useThisPill}
        >
          <Text style={styles.useThisText}>Use this</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (isStandaloneScreen) {
    return (
      <SafeAreaView style={styles.standaloneSafeArea}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.standaloneBackdrop}>{sheetBody}</View>
      </SafeAreaView>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable onPress={(e) => e.stopPropagation()}>{sheetBody}</Pressable>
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
  standaloneSafeArea: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
  },
  standaloneBackdrop: {
    flex: 1,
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
    marginBottom: 8,
  },
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
    color: '#111214',
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#6D6C67',
    marginBottom: 14,
  },
  draftCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 18,
  },
  draftText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: '#111214',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tryAgainPill: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tryAgainText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
  },
  useThisPill: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
  useThisText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
});
