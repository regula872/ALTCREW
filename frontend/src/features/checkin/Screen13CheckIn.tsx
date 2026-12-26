import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Image,
  Alert,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { AltEvent, Ticket } from '../../types';
import { useApp } from '../../store/AppContext';
import { ticketService } from '../../services/ticketService';
import { generateSafeTicketQrPayload } from '../../utils/ticketQr';
import { VectorQRCode } from '../../components/common/AltCrewGraphics';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';

const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');
const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');
const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');

interface Screen13CheckInProps {
  onBack: () => void;
  onOpenFlashAlbum: () => void;
  isOffline?: boolean;
  event?: AltEvent;
  userName?: string;
  pace?: string;
  ticketId?: string;
}

export const Screen13CheckIn: React.FC<Screen13CheckInProps> = ({
  onBack,
  onOpenFlashAlbum,
  event,
  pace = 'Steady',
  ticketId,
}) => {
  const { refreshNotifications, refreshTickets } = useApp();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [checkedIn, setCheckedIn] = useState<boolean>(false);

  const checkScale = useRef(new Animated.Value(0.35)).current;
  const contentFade = useRef(new Animated.Value(0)).current;
  const fanFloat = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!checkedIn) return;
    checkScale.setValue(0.35);
    contentFade.setValue(0);
    Animated.parallel([
      Animated.spring(checkScale, {
        toValue: 1,
        friction: 6,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.timing(contentFade, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(fanFloat, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(fanFloat, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [checkScale, checkedIn, contentFade, fanFloat]);

  const loadTicketData = async (notifyOnTransition = false) => {
    try {
      const tickets = await ticketService.getTickets();
      const matched = tickets.find(
        (t) => (ticketId && t.id === ticketId) || (event?.id && t.eventId === event.id)
      );
      if (matched) {
        setTicket(matched);
        const isNowCheckedIn = matched.status === 'checked_in';
        if (isNowCheckedIn && !checkedIn && notifyOnTransition) {
          refreshNotifications?.().catch(() => {});
          refreshTickets?.().catch(() => {});
          Alert.alert(
            "You're checked in!",
            `Gate scan confirmed for ${matched.eventTitle || event?.title || 'this event'}.`
          );
        }
        setCheckedIn(isNowCheckedIn);
      }
    } catch {
      // offline fallback
    }
  };

  useEffect(() => {
    void loadTicketData(false);
  }, [ticketId, event?.id]);

  useEffect(() => {
    if (checkedIn) return;
    const timer = setInterval(() => {
      void loadTicketData(true);
    }, 4000);
    return () => clearInterval(timer);
  }, [checkedIn, ticketId, event?.id]);

  const handleVenueCheckIn = async () => {
    await loadTicketData();
    if (ticket?.status === 'checked_in') {
      setCheckedIn(true);
      return;
    }
    Alert.alert(
      'Show QR at Gate',
      'Ask the host or gate volunteer to scan your QR pass to complete check-in.'
    );
  };

  const effectiveTicketId = ticket?.id || ticketId || 'ALT-TK-0000';
  const qrPayload =
    ticket?.qrCode ||
    generateSafeTicketQrPayload({
      ticketId: effectiveTicketId,
      eventId: event?.id || '',
      eventTitle: event?.title || 'Event',
      locationCity: event?.locationCity || '',
      eventDate: event?.date || new Date().toISOString().split('T')[0],
      eventTime: event?.time || '',
      duration: event?.duration || '',
      ticketTypeName: ticket?.ticketTypeName || 'General',
      selectedLevel: pace,
    });

  const gateStr = event?.meetingPoint || ticket?.eventLocation || 'Main Gate';
  const shortGate = gateStr.includes(',') ? gateStr.split(',').slice(-1)[0].trim() : gateStr;
  const paceLabel = ticket?.selectedLevel || pace;
  const totalGoing = Math.max(1, event?.attendeeCount || 12);
  const checkedCount = Math.max(1, Math.round(totalGoing * 0.6));

  if (!checkedIn) {
    return (
      <SafeAreaView style={styles.gateSafeArea}>
        <StatusBar barStyle="light-content" />
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.darkCircleBtn} onPress={onBack} activeOpacity={0.8}>
            <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.gateBody}>
          <Text style={styles.gateTitle}>Show this at {shortGate}</Text>

          {/* Soft Mint Bottom Glow + White QR Card */}
          <View style={styles.qrGlowWrap}>
            <View style={styles.mintBottomGlow} />
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={handleVenueCheckIn}
              style={styles.qrCard}
            >
              <VectorQRCode code={qrPayload} size={214} />
            </TouchableOpacity>
          </View>

          <Text style={styles.gateHint}>Works offline. Hold steady for scanner.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const checkedInAtRaw = (ticket as any)?.checkedInAt;
  const checkedInAtMs = checkedInAtRaw ? new Date(checkedInAtRaw).getTime() : NaN;
  const isFlashAlbumOpen =
    !checkedInAtRaw || Number.isNaN(checkedInAtMs) || Date.now() <= checkedInAtMs + 24 * 60 * 60 * 1000;

  return (
    <SafeAreaView style={styles.checkedSafeArea}>
      <StatusBar barStyle="light-content" />

      <Svg
        width="100%"
        height="100%"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id="checkedInMoody" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#2A4C52" />
            <Stop offset="50%" stopColor="#172F34" />
            <Stop offset="100%" stopColor="#0C1719" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#checkedInMoody)" />
      </Svg>

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.glassCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <Animated.View style={[styles.checkedBody, { opacity: contentFade }]}>
        <View style={styles.checkedTop}>
          <Animated.View style={[styles.checkWhiteCircle, { transform: [{ scale: checkScale }] }]}>
            <Ionicons name="checkmark" size={32} color="#0A0A0B" />
          </Animated.View>
          <Text style={styles.checkedHeading}>You&apos;re checked in</Text>
          <Text style={styles.checkedSub}>
            {checkedCount} of {totalGoing} are here, with 5 from {paceLabel}
          </Text>

          <View style={styles.avatarRow}>
            {[WelcomeCollageImg, RunnerSunriseBg, DiscoverPoster1, DiscoverPoster2].map(
              (src, idx) => (
                <Image
                  key={idx}
                  source={src}
                  style={[styles.overlapAvatar, idx === 0 && { marginLeft: 0 }]}
                />
              )
            )}
          </View>
        </View>

        {/* Fanned 3-Photo Preview Stack */}
        <Animated.View
          style={[
            styles.fanStack,
            {
              transform: [
                {
                  translateY: fanFloat.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -8],
                  }),
                },
              ],
            },
          ]}
        >
          <Image
            source={DiscoverPoster1}
            style={[styles.fanPhoto, { transform: [{ rotate: '-10deg' }, { translateY: 12 }] }]}
          />
          <Image
            source={RunnerSunriseBg}
            style={[styles.fanPhoto, styles.fanPhotoCenter]}
          />
          <Image
            source={DiscoverPoster2}
            style={[styles.fanPhoto, { transform: [{ rotate: '10deg' }, { translateY: 12 }] }]}
          />
        </Animated.View>

        <View style={styles.checkedBottom}>
          <Text style={styles.albumCaption}>
            {isFlashAlbumOpen
              ? 'The flash album is open for 24 hours'
              : 'The flash album closed 24 hours after check-in'}
          </Text>
          {isFlashAlbumOpen && (
            <TouchableOpacity
              onPress={onOpenFlashAlbum}
              activeOpacity={0.88}
              style={styles.whitePillBtn}
            >
              <Text style={styles.whitePillText}>Add the first photo</Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  gateSafeArea: {
    flex: 1,
    backgroundColor: '#000000',
  },
  checkedSafeArea: {
    flex: 1,
    backgroundColor: '#0C1719',
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 6,
  },
  darkCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#242730',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  gateTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 30,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 28,
  },
  qrGlowWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mintBottomGlow: {
    position: 'absolute',
    bottom: -14,
    width: 220,
    height: 36,
    borderRadius: 999,
    backgroundColor: 'rgba(110, 231, 183, 0.35)',
  },
  qrCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateHint: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    color: '#8E929B',
    marginTop: 28,
  },
  checkedBody: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 28,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  checkedTop: {
    alignItems: 'center',
    marginTop: 10,
  },
  checkWhiteCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  checkedHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    color: '#FFFFFF',
    marginBottom: 6,
  },
  checkedSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.82)',
    textAlign: 'center',
    marginBottom: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  overlapAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: '#172F34',
    marginLeft: -10,
  },
  fanStack: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fanPhoto: {
    width: 88,
    height: 116,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    marginHorizontal: -10,
  },
  fanPhotoCenter: {
    width: 98,
    height: 128,
    zIndex: 2,
  },
  checkedBottom: {
    width: '100%',
    alignItems: 'center',
  },
  albumCaption: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 13.5,
    color: 'rgba(255, 255, 255, 0.84)',
    marginBottom: 14,
  },
  whitePillBtn: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whitePillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#0A0A0B',
  },
});
