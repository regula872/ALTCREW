import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';

export interface Screen69AlbumClosedProps {
  eventTitle?: string;
  crewName?: string;
  onBack: () => void;
  onFindNextEvent: () => void;
  onMoreFromCrew?: () => void;
}

export const Screen69AlbumClosed: React.FC<Screen69AlbumClosedProps> = ({
  eventTitle = 'Event',
  onBack,
  onFindNextEvent,
}) => {
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.darkCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color={ONBOARDING_COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {eventTitle}
        </Text>
        <View style={styles.topSpacer} />
      </View>

      <View style={styles.centerEmpty}>
        <View style={styles.clockBadgeCircle}>
          <Ionicons name="time-outline" size={24} color={ONBOARDING_COLORS.textPrimary} />
        </View>
        <Text style={styles.heading}>This album has closed</Text>
        <Text style={styles.subtitle}>
          The flash album closed 24 hours after the start, for everyone. The photos are gone from altcrew. Anything you saved is yours to keep.
        </Text>
      </View>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.whitePillBtn}
          onPress={onFindNextEvent}
          activeOpacity={0.88}
        >
          <Text style={styles.whitePillText}>Find your next event</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
  },
  darkCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: ONBOARDING_COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 14.5,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  topSpacer: {
    width: 38,
  },
  centerEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  clockBadgeCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: ONBOARDING_COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 27,
    color: ONBOARDING_COLORS.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    color: ONBOARDING_COLORS.textSecondary,
    fontFamily: ONBOARDING_FONTS.regular,
    textAlign: 'center',
    marginTop: 8,
  },
  bottomBar: {
    paddingHorizontal: 18,
    paddingBottom: 22,
  },
  whitePillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whitePillText: {
    color: ONBOARDING_COLORS.pillWhiteText,
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
});
