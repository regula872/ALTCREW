import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import Svg, { Path, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from './AuthOnboardingHeader';

export interface Screen08OfflineProps {
  onOpenTickets: () => void;
  onTryAgain: () => void;
}

export const Screen08Offline: React.FC<Screen08OfflineProps> = ({
  onOpenTickets,
  onTryAgain,
}) => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        <View style={styles.topSpacer} />

        <View style={styles.centerBlock}>
          <View style={styles.iconCircle}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
              <Path
                d="M8.53 16.11a6 6 0 0 1 6.95 0"
                stroke="#E5E7EB"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M1.42 9a16 16 0 0 1 4.7-2.88"
                stroke="#E5E7EB"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M10.71 5.05A16 16 0 0 1 22.58 9"
                stroke="#E5E7EB"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M5 12.55a11 11 0 0 1 5.17-2.39"
                stroke="#E5E7EB"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"
                stroke="#E5E7EB"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M12 20h.01"
                stroke="#E5E7EB"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Line
                x1="2"
                y1="2"
                x2="22"
                y2="22"
                stroke="#E5E7EB"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </Svg>
          </View>

          <Text style={styles.title}>You&apos;re offline</Text>
          <Text style={styles.subtitle}>
            No internet right now. Your tickets still work.{'\n'}
            We keep them on your phone, QR code and all.
          </Text>
        </View>

        <View style={styles.buttonsStack}>
          <TouchableOpacity
            onPress={onOpenTickets}
            activeOpacity={0.88}
            style={styles.primaryPill}
            accessibilityRole="button"
            accessibilityLabel="View my tickets"
          >
            <Ionicons
              name="ticket-outline"
              size={18}
              color={ONBOARDING_COLORS.pillWhiteText}
              style={{ marginRight: 8 }}
            />
            <Text style={styles.primaryPillText}>View my tickets</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onTryAgain}
            activeOpacity={0.85}
            style={styles.secondaryPill}
            accessibilityRole="button"
            accessibilityLabel="Try again"
          >
            <Ionicons
              name="refresh"
              size={17}
              color={ONBOARDING_COLORS.textPrimary}
              style={{ marginRight: 8 }}
            />
            <Text style={styles.secondaryPillText}>Try again</Text>
          </TouchableOpacity>
        </View>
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
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  topSpacer: {
    flex: 1,
  },
  centerBlock: {
    alignItems: 'center',
    marginBottom: 28,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: ONBOARDING_COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 26,
    lineHeight: 30,
    color: ONBOARDING_COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
    color: ONBOARDING_COLORS.textSecondary,
    textAlign: 'center',
  },
  buttonsStack: {
    width: '100%',
    gap: 10,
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
  secondaryPill: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: ONBOARDING_COLORS.surface,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPillText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 15,
    color: ONBOARDING_COLORS.textPrimary,
  },
});
