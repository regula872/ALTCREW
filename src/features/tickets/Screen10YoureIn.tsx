import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Image,
  ScrollView,
  Dimensions,
  Alert,
  Share,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect, Circle } from 'react-native-svg';
import { AltEvent, Ticket } from '../../types';
import { useApp } from '../../store/AppContext';
import { ticketService } from '../../services/ticketService';
import { extractDateParts, parseTimeParts } from '../../utils/ticketQr';
import { VectorQRCode } from '../../components/common/AltCrewGraphics';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { resolveBookingPoster, formatSignerName } from './BookingConfirmationViews';

const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');
const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');
const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const DiscoverPoster3 = require('../../../assets/discover_poster_3.jpg');

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 44;

export interface Screen10YoureInProps {
  event: AltEvent;
  userName?: string;
  selectedPace?: string;
  price?: number;
  ticketId?: string;
  ticket?: Ticket;
  userPhone?: string;
  signatureSvgD?: string;
  onOpenEventChat?: () => void;
  onOpenGroupSeats?: () => void;
  onOpenPacePals?: () => void;
  onPreviewSundayMorning?: () => void;
  onDone: () => void;
  onBack?: () => void;
  onOpenWaiver?: () => void;
  onOpenProfile?: () => void;
}

const ORBIT_PALS = [
  { id: 'p1', label: 'Leads', img: WelcomeCollageImg, top: 18, left: 108 },
  { id: 'p2', label: 'New too', img: RunnerSunriseBg, top: 70, right: 20 },
  { id: 'p3', label: '3rd run', img: DiscoverPoster1, bottom: 52, right: 26 },
  { id: 'p4', label: 'Regular', img: DiscoverPoster2, bottom: 48, left: 28 },
  { id: 'p5', label: 'New too', img: DiscoverPoster3, top: 72, left: 18 },
];

export const Screen10YoureIn: React.FC<Screen10YoureInProps> = ({
  event,
  userName,
  selectedPace = 'Steady',
  ticketId,
  ticket,
  onDone,
  onBack,
}) => {
  const { user } = useApp();
  const [currentView, setCurrentView] = useState<'youre_in' | 'tickets' | 'pace_pals'>('youre_in');

  const cardScale = useRef(new Animated.Value(0.88)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(cardScale, {
        toValue: 1,
        friction: 7,
        tension: 95,
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [cardOpacity, cardScale]);

  const posterSource = useMemo(() => resolveBookingPoster(event), [event]);
  const paceLabel = selectedPace || ticket?.selectedLevel || 'Steady';
  const displayName = formatSignerName(userName || user?.name || ticket?.userName || 'You');
  const firstName = displayName.split(/\s+/)[0] || 'You';
  const gateText = event?.meetingPoint || ticket?.eventLocation || 'Main Gate';
  const shortGate = gateText.includes(',') ? gateText.split(',').slice(-1)[0].trim() : gateText;
  const dateDisplay = event?.dateDisplay || ticket?.eventDateDisplay || event?.date || 'event day';
  const gateTime = event?.time || ticket?.eventTime || 'Time TBA';
  const qrPayload = ticket?.qrCode || (ticketId ? `ALT-${ticketId}` : 'ALT-PASS');
  const seatCount = Math.max(1, Number((ticket as any)?.seats || ticket?.quantity || 1));

  const qrLiveInfo = useMemo(() => {
    const rawDate = event?.date || ticket?.eventDate || '';
    const rawTime = (event?.time || ticket?.eventTime || '').trim();
    if (!rawDate || !rawTime || !/\d/.test(rawTime)) {
      return { unlocked: false, label: '1 hr before' };
    }
    const { year, month, day } = extractDateParts(rawDate);
    const { hours, minutes } = parseTimeParts(rawTime);
    const startMs = new Date(year, month, day, hours, minutes, 0, 0).getTime();
    if (Number.isNaN(startMs)) return { unlocked: false, label: '1 hr before' };
    const unlockDate = new Date(startMs - 60 * 60 * 1000);
    const h24 = unlockDate.getHours();
    const m = String(unlockDate.getMinutes()).padStart(2, '0');
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return {
      unlocked: Date.now() >= unlockDate.getTime(),
      label: `${h12}:${m} ${period}`,
    };
  }, [event?.date, event?.time, ticket?.eventDate, ticket?.eventTime]);

  const orbitSize = 276;
  const orbitCenter = orbitSize / 2;

  const handleAddToWallet = () => {
    Alert.alert('Wallet Pass', `${event?.title || 'Event'} ticket saved for offline entry.`);
  };

  const handleShareFriendTicket = async () => {
    let inviteLink = '';
    if (ticket?.id) {
      try {
        const inviteRes = await ticketService.inviteGroupSeat(ticket.id, 2, 'Friend', '');
        inviteLink = inviteRes?.inviteLink || '';
      } catch {
        // Fallback to plain share text
      }
    }
    const suffix = inviteLink ? `\nClaim your pass: ${inviteLink}` : '';
    Share.share({
      message: `Hey! I got you a ticket for ${event?.title || 'our session'} on ${dateDisplay} at ${gateTime}. Meet at ${shortGate}!${suffix}`,
    }).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      <Svg
        width="100%"
        height="100%"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id="youreInMoody" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#2A4C52" />
            <Stop offset="50%" stopColor="#172F34" />
            <Stop offset="100%" stopColor="#0C1719" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#youreInMoody)" />
      </Svg>

      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.glassCircleBtn}
          onPress={() => {
            if (currentView !== 'youre_in') setCurrentView('youre_in');
            else (onBack || onDone)();
          }}
          activeOpacity={0.82}
        >
          <Ionicons
            name={currentView !== 'youre_in' ? 'chevron-back' : 'close'}
            size={18}
            color="#FFFFFF"
          />
        </TouchableOpacity>
      </View>

      {currentView === 'youre_in' && (
        <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
          <Text style={styles.heading}>You&apos;re in, {firstName}</Text>
          <Text style={styles.subheading}>
            Show this QR at {shortGate} on {dateDisplay}
          </Text>

          {/* Poster-First Pass Card */}
          <Animated.View
            style={[
              styles.passCard,
              {
                width: CARD_WIDTH,
                opacity: cardOpacity,
                transform: [{ scale: cardScale }],
              },
            ]}
          >
            <Image
              source={posterSource}
              style={{ width: '100%', height: CARD_WIDTH * 1.14 }}
              resizeMode="cover"
            />
            <View style={styles.passStub}>
              {qrLiveInfo.unlocked ? (
                <VectorQRCode code={qrPayload} size={86} />
              ) : (
                <View
                  style={{
                    width: 86,
                    height: 86,
                    borderRadius: 14,
                    backgroundColor: '#EAE8E2',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 6,
                  }}
                >
                  <Ionicons name="lock-closed" size={20} color="#0A0A0B" />
                  <Text
                    style={{
                      fontFamily: ONBOARDING_FONTS.semibold,
                      fontSize: 9.5,
                      color: '#0A0A0B',
                      textAlign: 'center',
                      marginTop: 4,
                    }}
                  >
                    Live at {qrLiveInfo.label}
                  </Text>
                </View>
              )}
              <View style={styles.stubMeta}>
                <View>
                  <Text style={styles.stubLabel}>Name</Text>
                  <Text style={styles.stubValue} numberOfLines={1}>
                    {displayName}
                  </Text>
                </View>
                <View>
                  <Text style={styles.stubLabel}>{shortGate}</Text>
                  <Text style={styles.stubValue} numberOfLines={1}>
                    {gateTime}
                  </Text>
                </View>
              </View>
            </View>
          </Animated.View>

          <View style={styles.bottomActions}>
            <TouchableOpacity
              onPress={handleAddToWallet}
              activeOpacity={0.88}
              style={styles.blackPillBtn}
            >
              <Ionicons name="wallet-outline" size={17} color="#FFFFFF" />
              <Text style={styles.blackPillText}>Add to Wallet</Text>
            </TouchableOpacity>

            <View style={styles.dualRow}>
              <TouchableOpacity
                onPress={() => (seatCount > 1 ? setCurrentView('tickets') : onDone())}
                activeOpacity={0.85}
                style={styles.frostedActionPill}
              >
                <Text style={styles.frostedActionText}>See tickets</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setCurrentView('pace_pals')}
                activeOpacity={0.85}
                style={styles.frostedActionPill}
              >
                <Text style={styles.frostedActionText}>Meet your group</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      )}

      {currentView === 'tickets' && (
        <View style={styles.body}>
          <Text style={styles.heading}>Your tickets</Text>
          <Text style={styles.subheading}>
            {seatCount} {seatCount === 1 ? 'spot' : 'spots'} for {event?.title || 'this event'}
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={CARD_WIDTH - 24}
            decelerationRate="fast"
            contentContainerStyle={{ gap: 14, paddingHorizontal: 4, paddingBottom: 16 }}
          >
            {/* Primary Ticket */}
            <View style={[styles.carouselCard, { width: CARD_WIDTH - 36 }]}>
              <Image source={posterSource} style={styles.carouselPoster} resizeMode="cover" />
              <View style={styles.carouselQrWrap}>
                <VectorQRCode code={qrPayload} size={136} />
              </View>
              <View style={styles.carouselStub}>
                <Text style={styles.stubValue}>{displayName}</Text>
                <Text style={styles.stubLabel}>
                  {shortGate} · {gateTime}
                </Text>
              </View>
            </View>

            {/* Unclaimed Friend Ticket */}
            <View style={[styles.carouselCard, { width: CARD_WIDTH - 36 }]}>
              <Image source={posterSource} style={styles.carouselPoster} resizeMode="cover" />
              <View style={styles.friendBody}>
                <View style={styles.friendIconCircle}>
                  <Ionicons name="person-add-outline" size={24} color="#0A0A0B" />
                </View>
                <Text style={styles.friendTitle}>For your friend</Text>
                <Text style={styles.friendSub}>No name yet. Send them this pass to claim.</Text>
                <TouchableOpacity
                  onPress={handleShareFriendTicket}
                  style={styles.sendPillBtn}
                  activeOpacity={0.86}
                >
                  <Ionicons name="logo-whatsapp" size={16} color="#FFFFFF" />
                  <Text style={styles.sendPillText}>Send</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          <View style={styles.bottomActions}>
            <TouchableOpacity onPress={onDone} style={styles.blackPillBtn} activeOpacity={0.88}>
              <Text style={styles.blackPillText}>Go to My tickets</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {currentView === 'pace_pals' && (
        <View style={styles.body}>
          <Text style={styles.heading}>Your {paceLabel} group</Text>

          <View style={[styles.orbitWrap, { width: orbitSize, height: orbitSize }]}>
            <Svg
              width={orbitSize}
              height={orbitSize}
              style={{ position: 'absolute', top: 0, left: 0 }}
            >
              <Circle
                cx={orbitCenter}
                cy={orbitCenter}
                r={124}
                fill="none"
                stroke="rgba(255, 255, 255, 0.14)"
                strokeWidth="1"
              />
              <Circle
                cx={orbitCenter}
                cy={orbitCenter}
                r={82}
                fill="none"
                stroke="rgba(255, 255, 255, 0.1)"
                strokeWidth="1"
              />
            </Svg>

            <View style={styles.centerNode}>
              <View style={styles.centerAvatar}>
                {user?.avatarUrl ? (
                  <Image source={{ uri: user.avatarUrl }} style={styles.fullImg} />
                ) : (
                  <Ionicons name="person" size={24} color="#0A0A0B" />
                )}
              </View>
              <View style={styles.paceHeartBadge}>
                <Text style={styles.paceHeartText}>♡ {paceLabel}</Text>
              </View>
            </View>

            {ORBIT_PALS.map((pal) => (
              <View
                key={pal.id}
                style={[
                  styles.orbitPalNode,
                  {
                    ...(pal.top !== undefined ? { top: pal.top } : {}),
                    ...(pal.bottom !== undefined ? { bottom: pal.bottom } : {}),
                    ...(pal.left !== undefined ? { left: pal.left } : {}),
                    ...(pal.right !== undefined ? { right: pal.right } : {}),
                  },
                ]}
              >
                <Image source={pal.img} style={styles.orbitPalAvatar} />
                <View style={styles.orbitPalTag}>
                  <Text style={styles.orbitPalTagText}>{pal.label}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.bottomActions}>
            <TouchableOpacity onPress={onDone} activeOpacity={0.88} style={styles.blackPillBtn}>
              <Text style={styles.blackPillText}>View ticket</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0C1719',
  },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 6,
  },
  glassCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(13,25,27,0.48)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingBottom: 34,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingBottom: 28,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 30,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  subheading: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: 'rgba(255,255,255,0.78)',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 18,
  },
  passCard: {
    backgroundColor: '#F5F4F0',
    borderRadius: 26,
    overflow: 'hidden',
    marginBottom: 18,
  },
  passStub: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 16,
  },
  stubMeta: {
    flex: 1,
    gap: 12,
  },
  stubLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: '#6E6D67',
  },
  stubValue: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#0A0A0B',
    marginTop: 1,
  },
  bottomActions: {
    width: '100%',
    gap: 10,
  },
  blackPillBtn: {
    height: 52,
    borderRadius: 999,
    backgroundColor: '#0A0A0B',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  dualRow: {
    flexDirection: 'row',
    gap: 10,
  },
  frostedActionPill: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    backgroundColor: 'rgba(13,25,27,0.48)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frostedActionText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  carouselCard: {
    backgroundColor: '#F5F4F0',
    borderRadius: 24,
    overflow: 'hidden',
  },
  carouselPoster: {
    width: '100%',
    height: 150,
  },
  carouselQrWrap: {
    alignItems: 'center',
    paddingVertical: 18,
  },
  carouselStub: {
    paddingHorizontal: 16,
    paddingBottom: 18,
    alignItems: 'center',
  },
  friendBody: {
    alignItems: 'center',
    padding: 22,
    gap: 8,
  },
  friendIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#E6E4DC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  friendTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#0A0A0B',
  },
  friendSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    color: '#6A6963',
    textAlign: 'center',
    marginBottom: 6,
  },
  sendPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0A0A0B',
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 10,
  },
  sendPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  orbitWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerNode: {
    alignItems: 'center',
  },
  centerAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  fullImg: { width: '100%', height: '100%' },
  paceHeartBadge: {
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  paceHeartText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 11,
    color: '#0A0A0B',
  },
  orbitPalNode: {
    position: 'absolute',
    alignItems: 'center',
  },
  orbitPalAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  orbitPalTag: {
    marginTop: 3,
    backgroundColor: 'rgba(13,25,27,0.8)',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  orbitPalTagText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 9.5,
    color: '#FFFFFF',
  },
});
