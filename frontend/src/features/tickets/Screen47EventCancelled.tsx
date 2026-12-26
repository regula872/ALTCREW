import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent } from '../../types';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { STONE_BG } from './BookingConfirmationViews';

export interface Screen47EventCancelledProps {
  event?: AltEvent;
  refundAmount?: number;
  paymentMethod?: string;
  utrRef?: string;
  onBack: () => void;
  onSeeNextEvent: () => void;
  onFindAnotherEvent: () => void;
  cancellationReason?: string;
}

const getCrewInitials = (name: string): string => {
  const parts = (name || 'AC').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0] || 'AC').slice(0, 2).toUpperCase();
};

export const Screen47EventCancelled: React.FC<Screen47EventCancelledProps> = ({
  event,
  refundAmount = 0,
  paymentMethod = 'Original payment method',
  cancellationReason,
  onBack,
  onSeeNextEvent,
  onFindAnotherEvent,
}) => {
  const eventTitle = event?.title || 'Event';
  const communityName = event?.communityName || 'Crew';
  const initials = getCrewInitials(communityName);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.whiteCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="close" size={18} color="#111214" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.cancelledBadge}>
          <Text style={styles.cancelledBadgeText}>Cancelled</Text>
        </View>

        <Text style={styles.heading}>{eventTitle} is off</Text>

        {/* Host Message Quote Card */}
        <View style={styles.quoteCard}>
          <View style={styles.crewCircle}>
            <Text style={styles.crewInitials}>{initials}</Text>
          </View>
          <View style={styles.flexOne}>
            <Text style={styles.quoteText}>
              &ldquo;{cancellationReason || 'This event was cancelled by the host.'}&rdquo;
            </Text>
            <Text style={styles.crewSub}>{communityName}</Text>
          </View>
        </View>

        {/* Refund Breakdown Card */}
        <View style={styles.refundCard}>
          <View style={styles.refundRow}>
            <Text style={styles.refundKey}>Your refund</Text>
            <Text style={styles.refundVal}>₹{refundAmount}</Text>
          </View>
          <View style={styles.refundRow}>
            <Text style={styles.refundKey}>Going back to</Text>
            <Text style={styles.refundVal}>{paymentMethod}</Text>
          </View>
          <View style={styles.refundRow}>
            <Text style={styles.refundKey}>Arrives in</Text>
            <Text style={styles.refundVal}>5 to 7 days</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.blackPillBtn} onPress={onSeeNextEvent} activeOpacity={0.88}>
          <Text style={styles.blackPillText}>See {communityName} events</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.underlineWrap} onPress={onFindAnotherEvent} activeOpacity={0.75}>
          <Text style={styles.underlineText}>Back to Tickets</Text>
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
  cancelledBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#AD2A22',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 10,
  },
  cancelledBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#111214',
    lineHeight: 33,
    marginBottom: 16,
  },
  quoteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  crewCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crewInitials: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontFamily: ONBOARDING_FONTS.extrabold,
  },
  quoteText: {
    fontSize: 13.5,
    lineHeight: 19.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  crewSub: {
    fontSize: 12,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 6,
  },
  refundCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    gap: 11,
  },
  refundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  refundKey: {
    fontSize: 13,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  refundVal: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  bottomActions: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    gap: 12,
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
  underlineWrap: {
    alignSelf: 'center',
  },
  underlineText: {
    color: '#111214',
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.semibold,
    textDecorationLine: 'underline',
  },
});
