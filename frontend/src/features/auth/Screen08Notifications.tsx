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
import {
  AuthOnboardingHeader,
  ONBOARDING_COLORS,
  ONBOARDING_FONTS,
} from './AuthOnboardingHeader';
import { OnboardingReveal } from './OnboardingMotion';

export interface Screen08NotificationsProps {
  onBack?: () => void;
  onNotNow: () => void;
  onEnableNotifications: () => void;
}

export const Screen08Notifications: React.FC<Screen08NotificationsProps> = ({
  onBack,
  onNotNow,
  onEnableNotifications,
}) => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        <AuthOnboardingHeader
          onBack={onBack}
          rightText="Not now"
          onRightPress={onNotNow}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {/* Preview Notification Cards */}
          <View style={styles.cardsStack}>
            <OnboardingReveal index={0}>
              <View style={styles.notifCard}>
                <View style={styles.avatarLight}>
                  <Ionicons name="time-outline" size={18} color={ONBOARDING_COLORS.bg} />
                </View>
                <View style={styles.notifBody}>
                  <Text style={styles.notifTitle}>Session reminder</Text>
                  <Text style={styles.notifSubtitle}>
                    The night before, with your start time and meeting point.
                  </Text>
                </View>
              </View>
            </OnboardingReveal>

            <OnboardingReveal index={1}>
              <View style={styles.notifCard}>
                <View style={styles.avatarMuted}>
                  <Ionicons name="images-outline" size={18} color={ONBOARDING_COLORS.textPrimary} />
                </View>
                <View style={styles.notifBody}>
                  <Text style={styles.notifTitle}>Flash album opened</Text>
                  <Text style={styles.notifSubtitle}>
                    Shared event photos unlock right when check-in starts.
                  </Text>
                </View>
              </View>
            </OnboardingReveal>
          </View>

          <OnboardingReveal index={2}>
            <Text style={styles.title}>Know when it matters</Text>
            <Text style={styles.subtitle}>
              A reminder the night before, your ticket when you reach the start, and the album when it opens. That&apos;s it.
            </Text>
          </OnboardingReveal>

          <View style={styles.bottomSpacer} />

          <OnboardingReveal index={3}>
            <TouchableOpacity
              onPress={onEnableNotifications}
              activeOpacity={0.88}
              style={styles.primaryPill}
              accessibilityRole="button"
              accessibilityLabel="Turn on notifications"
            >
              <Ionicons
                name="notifications-outline"
                size={18}
                color={ONBOARDING_COLORS.pillWhiteText}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.primaryPillText}>Turn on notifications</Text>
            </TouchableOpacity>
          </OnboardingReveal>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  container: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 22,
  },
  cardsStack: {
    gap: 10,
    marginBottom: 28,
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  avatarLight: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarMuted: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#525663',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 12,
    color: ONBOARDING_COLORS.pillWhiteText,
  },
  notifBody: {
    flex: 1,
  },
  notifTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 2,
  },
  notifSubtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
    color: ONBOARDING_COLORS.textSecondary,
  },
  title: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 10,
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: ONBOARDING_COLORS.textSecondary,
  },
  bottomSpacer: {
    flex: 1,
    minHeight: 40,
  },
  primaryPill: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: ONBOARDING_COLORS.pillWhiteText,
  },
});
