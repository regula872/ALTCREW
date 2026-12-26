import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';

export interface HostEventRecapScreenProps {
  eventHeaderLabel?: string;
  checkedInCount?: number;
  bookedCount?: number;
  capacity?: number;
  earnedAmount?: number;
  photosCount?: number;
  notesCount?: number;
  feedbackTags?: string[];
  featuredQuote?: string;
  savedPhotosCount?: number;
  onBack: () => void;
  onFlashAlbum?: () => void;
  onRunAgain?: () => void;
}

export const HostEventRecapScreen: React.FC<HostEventRecapScreenProps> = ({
  eventHeaderLabel = 'Event recap',
  checkedInCount = 0,
  bookedCount,
  capacity = 0,
  earnedAmount = 0,
  photosCount = 0,
  notesCount = 0,
  feedbackTags = [],
  featuredQuote = '',
  savedPhotosCount = 0,
  onBack,
  onFlashAlbum,
  onRunAgain,
}) => {
  const effectiveBooked = bookedCount !== undefined ? bookedCount : capacity;
  const noShowCount = Math.max(0, effectiveBooked - checkedInCount);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        {/* Top Bar */}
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
          <Text style={styles.headerTitle} numberOfLines={1}>
            {eventHeaderLabel}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>
            {checkedInCount} of {effectiveBooked} came
          </Text>
          <Text style={styles.subtitle}>
            {noShowCount} booked but didn&apos;t check in, so the album stayed closed for them.
          </Text>

          {/* 3 KPI Stat Cards */}
          <View style={styles.kpiRow}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiVal}>{checkedInCount}</Text>
              <Text style={styles.kpiLabel}>Checked in</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiVal}>₹{earnedAmount.toLocaleString('en-IN')}</Text>
              <Text style={styles.kpiLabel}>Earned</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiVal}>{photosCount}</Text>
              <Text style={styles.kpiLabel}>Photos</Text>
            </View>
          </View>

          {/* What guests said card */}
          <View style={styles.feedbackCard}>
            <Text style={styles.feedbackHeading}>What guests said</Text>
            <Text style={styles.feedbackSub}>Private to you. {notesCount} notes</Text>

            {feedbackTags.length > 0 && (
              <View style={styles.tagsWrap}>
                {feedbackTags.map((tag, idx) => (
                  <View key={`${tag}-${idx}`} style={styles.tagPill}>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            )}

            {featuredQuote ? (
              <Text style={styles.quoteText}>&ldquo;{featuredQuote}&rdquo;</Text>
            ) : notesCount === 0 && feedbackTags.length === 0 ? (
              <Text style={styles.feedbackSub}>Guest feedback from check-out appears here.</Text>
            ) : null}
          </View>

          {/* Flash album + Run it again links card */}
          <View style={styles.linksCard}>
            <TouchableOpacity
              onPress={onFlashAlbum}
              activeOpacity={0.82}
              style={styles.linkRow}
            >
              <Ionicons
                name="images-outline"
                size={19}
                color="#111214"
                style={styles.linkIcon}
              />
              <View style={styles.linkCopy}>
                <Text style={styles.linkTitle}>Flash album</Text>
                <Text style={styles.linkSub}>
                  Closed. Guests saved {savedPhotosCount} photos
                </Text>
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              onPress={onRunAgain}
              activeOpacity={0.82}
              style={styles.linkRow}
            >
              <Ionicons
                name="refresh"
                size={19}
                color="#111214"
                style={styles.linkIcon}
              />
              <View style={styles.linkCopy}>
                <Text style={styles.linkTitle}>Run it again</Text>
                <Text style={styles.linkSub}>
                  Copies everything, you pick a new date
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#8E8D87" />
            </TouchableOpacity>
          </View>
        </ScrollView>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 8,
  },
  backCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
    maxWidth: '68%',
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 28,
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
    lineHeight: 19,
    color: '#6D6C67',
    marginTop: 6,
    marginBottom: 18,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  kpiVal: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    lineHeight: 26,
    color: '#111214',
  },
  kpiLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: '#7A7974',
    marginTop: 2,
  },
  feedbackCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
  },
  feedbackHeading: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
  },
  feedbackSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
    marginBottom: 12,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  tagPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E3DB',
    backgroundColor: '#FFFFFF',
  },
  tagText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 12.5,
    color: '#111214',
  },
  quoteText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#111214',
  },
  linksCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },
  linkIcon: {
    marginRight: 12,
  },
  linkCopy: {
    flex: 1,
    paddingRight: 8,
  },
  linkTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
  },
  linkSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#ECEBE6',
  },
});
