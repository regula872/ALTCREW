import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../store/AppContext';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { resolveEventCoverSource } from '../../services/apiClient';
import { STONE_BG } from '../tickets/BookingConfirmationViews';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');

export interface Screen77DeleteAccountProps {
  onBack?: () => void;
  onGoToTickets?: () => void;
  onConfirmDelete?: () => Promise<void> | void;
  onNavigateBoard9Screen?: (screenId: string) => void;
}

export const Screen77DeleteAccount: React.FC<Screen77DeleteAccountProps> = ({
  onBack,
  onGoToTickets,
  onConfirmDelete,
  onNavigateBoard9Screen,
}) => {
  const { tickets } = useApp();
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const pendingTickets = (tickets || [])
    .filter((t) => t.status !== 'past' && !dismissedIds.includes(t.id))
    .map((t) => ({
      id: t.id,
      title: t.eventTitle || 'Upcoming event',
      meta: [t.eventDateDisplay || t.eventDate, t.eventTime, t.eventLocation].filter(Boolean).join(', '),
      poster: resolveEventCoverSource(t.eventCoverImage, DiscoverPoster1),
    }));

  const canDelete = pendingTickets.length === 0;

  const handleTicketAction = (id: string, kind: 'refund' | 'pass') => {
    if (onNavigateBoard9Screen) {
      onNavigateBoard9Screen(kind === 'refund' ? '48_cancel_refund' : '49_pass_it_on');
      return;
    }
    if (onGoToTickets) {
      onGoToTickets();
      return;
    }
    setDismissedIds((prev) => [...prev, id]);
  };

  const handleDeletePress = () => {
    if (!canDelete) {
      Alert.alert(
        'Sort out upcoming tickets first',
        `You still have ${pendingTickets.length} upcoming tickets. Cancel them for a refund or pass them to a friend first.`
      );
      return;
    }

    Alert.alert(
      'Delete account?',
      'Your photos will leave every album and your phone number will be removed within 30 days.',
      [
        { text: 'Keep my account', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: async () => {
            try {
              await onConfirmDelete?.();
            } catch (err: any) {
              Alert.alert('Delete Failed', err?.message || 'Could not delete your account.');
            }
          },
        },
      ]
    );
  };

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
      >
        <Text style={styles.heading}>Delete your account?</Text>
        <Text style={styles.subtitle}>
          {pendingTickets.length > 0
            ? `First, sort out your ${pendingTickets.length} upcoming ${pendingTickets.length === 1 ? 'ticket' : 'tickets'}. Cancel them for a refund or pass them to a friend.`
            : "Once you're ready, deleting removes your account and unlinks your photos from shared albums."}
        </Text>

        {/* Upcoming Ticket Blocker Cards */}
        <View style={styles.ticketsList}>
          {pendingTickets.map((tkt) => (
            <View key={tkt.id} style={styles.ticketCard}>
              <Image source={tkt.poster} style={styles.ticketThumb} resizeMode="cover" />
              <View style={styles.flexOne}>
                <Text style={styles.ticketTitle}>{tkt.title}</Text>
                <Text style={styles.ticketMeta}>{tkt.meta}</Text>

                <View style={styles.ticketLinksRow}>
                  <TouchableOpacity
                    onPress={() => handleTicketAction(tkt.id, 'refund')}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.actionUnderline}>Refund</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleTicketAction(tkt.id, 'pass')}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.actionUnderline}>Pass on</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.footnote}>
          Once these are done, deleting takes one tap. Your photos leave every album and your number is removed within 30 days.
        </Text>
      </ScrollView>

      <View style={styles.bottomActions}>
        <TouchableOpacity
          style={[styles.deletePillBtn, canDelete && styles.deletePillBtnReady]}
          onPress={handleDeletePress}
          activeOpacity={0.85}
        >
          <Text style={[styles.deletePillText, canDelete && styles.deletePillTextReady]}>
            Delete account
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.keepWrap} onPress={onBack} activeOpacity={0.75}>
          <Text style={styles.keepText}>Keep my account</Text>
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
    paddingTop: 12,
    paddingBottom: 24,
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
    marginBottom: 18,
  },
  ticketsList: {
    gap: 12,
    marginBottom: 18,
  },
  ticketCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ticketThumb: {
    width: 48,
    height: 58,
    borderRadius: 10,
  },
  ticketTitle: {
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  ticketMeta: {
    fontSize: 12,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  ticketLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 8,
  },
  actionUnderline: {
    fontSize: 12.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    textDecorationLine: 'underline',
  },
  footnote: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  bottomActions: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    gap: 12,
  },
  deletePillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#DFDED8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deletePillBtnReady: {
    backgroundColor: '#B32B23',
  },
  deletePillText: {
    color: '#95948F',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  deletePillTextReady: {
    color: '#FFFFFF',
  },
  keepWrap: {
    alignSelf: 'center',
  },
  keepText: {
    fontSize: 13.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    textDecorationLine: 'underline',
  },
});
