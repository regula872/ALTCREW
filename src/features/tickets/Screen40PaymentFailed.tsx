import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent } from '../../types';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { STONE_BG } from './BookingConfirmationViews';

export interface Screen40PaymentFailedProps {
  event?: AltEvent;
  onRetry: () => void;
  onPayAnotherWay?: () => void;
  onBackToEvent: () => void;
  onClose?: () => void;
}

export const Screen40PaymentFailed: React.FC<Screen40PaymentFailedProps> = ({
  onRetry,
  onPayAnotherWay,
  onBackToEvent,
  onClose,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(582); // 09:42

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTimer = `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.whiteCircleBtn}
          onPress={onClose || onBackToEvent}
          activeOpacity={0.8}
        >
          <Ionicons name="close" size={18} color="#111214" />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <Text style={styles.heading}>Payment didn't go through</Text>
        <Text style={styles.subtitle}>
          No money was taken. If your bank shows a debit, it comes back on its own in 5 to 7 days.
        </Text>

        <View style={styles.holdCard}>
          <Text style={styles.holdLabel}>We are holding your spot for</Text>
          <Text style={styles.holdTimer}>{formattedTimer}</Text>
        </View>
      </View>

      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.blackPillBtn} onPress={onRetry} activeOpacity={0.88}>
          <Ionicons name="refresh" size={17} color="#FFFFFF" />
          <Text style={styles.blackPillText}>Try again</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.whitePillBtn}
          onPress={onPayAnotherWay || onRetry}
          activeOpacity={0.88}
        >
          <Text style={styles.whitePillText}>Pay another way</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.underlineLinkWrap} onPress={onBackToEvent} activeOpacity={0.75}>
          <Text style={styles.underlineLinkText}>Back to the event</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: STONE_BG,
    justifyContent: 'space-between',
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
  body: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 14,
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
    marginBottom: 20,
  },
  holdCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  holdLabel: {
    fontSize: 13.5,
    color: '#63635F',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  holdTimer: {
    fontSize: 22,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.extrabold,
    letterSpacing: -0.3,
  },
  bottomActions: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    gap: 10,
  },
  blackPillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#111214',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  blackPillText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  whitePillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whitePillText: {
    color: '#111214',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  underlineLinkWrap: {
    marginTop: 4,
    alignSelf: 'center',
  },
  underlineLinkText: {
    color: '#111214',
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.semibold,
    textDecorationLine: 'underline',
  },
});
