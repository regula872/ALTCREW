import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  StatusBar,
  Dimensions,
  Modal,
  Pressable,
  Share,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { ticketService } from '../../services/ticketService';
import { Ticket } from '../../types';
import { useApp } from '../../store/AppContext';
import { extractDateParts, parseTimeParts } from '../../utils/ticketQr';
import { VectorQRCode, AltCrewLogo } from '../../components/common/AltCrewGraphics';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { resolveBookingPoster, formatSignerName } from './BookingConfirmationViews';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = Math.min(SCREEN_WIDTH - 56, 336);
const CARD_GAP = 14;
const SNAP_INTERVAL = CARD_WIDTH + CARD_GAP;

export interface Screen12MyTicketsProps {
  ticketsListProp?: Ticket[];
  onSelectSundayRun: (ticket?: Ticket) => void;
  onSelectTrek: (ticket?: Ticket) => void;
  onOpenDiscover: () => void;
  onBack?: () => void;
  onOpenPaymentFailed?: () => void;
  onOpenSoldOut?: () => void;
  onOpenWaitlist?: () => void;
  onOpenWhoIsComing?: () => void;
  onOpenMultiTickets?: () => void;
  onOpenEventCancelled?: () => void;
  onOpenCancelRefund?: (ticket?: Ticket) => void;
  onOpenPassItOn?: (ticket?: Ticket) => void;
  onOpenTicketPass?: (ticket?: Ticket) => void;
  onOpenTicketDayOf?: (ticket?: Ticket) => void;
  onOpenFlashAlbumOpen?: (ticket?: Ticket) => void;
  onOpenAlbumLocked?: () => void;
  onOpenAlbumClosed?: () => void;
  onOpenAfterSessionPrompt?: () => void;
  onOpenCrews?: () => void;
  onOpenProfile?: () => void;
}

interface CarouselItem {
  key: string;
  isFriendCard?: boolean;
  ticket: Ticket;
}

export const Screen12MyTickets: React.FC<Screen12MyTicketsProps> = ({
  ticketsListProp,
  onSelectSundayRun,
  onOpenDiscover,
  onBack,
  onOpenCancelRefund,
  onOpenPassItOn,
  onOpenTicketPass,
  onOpenFlashAlbumOpen,
  onOpenAlbumLocked,
  onOpenAlbumClosed,
}) => {
  const { user, isAuthenticated } = useApp();
  const [localTickets, setLocalTickets] = useState<Ticket[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [walletModalVisible, setWalletModalVisible] = useState(false);
  const [walletState, setWalletState] = useState<'idle' | 'making' | 'added'>('idle');
  const scrollRef = useRef<any>(null);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setLocalTickets([]);
      return;
    }
    ticketService
      .getTickets()
      .then((list) => setLocalTickets(list))
      .catch(() => {});
  }, [ticketsListProp, isAuthenticated, user?.id]);

  const orderedTickets = useMemo(() => {
    if (!isAuthenticated || !user?.id) return [];
    const combined = [...(ticketsListProp || []), ...localTickets]
      .filter((t) => (t.status as string) !== 'cancelled' && (!t.userId || t.userId === user.id))
      .sort(
        (a, b) =>
          new Date(b.purchaseDate || 0).getTime() - new Date(a.purchaseDate || 0).getTime()
      );
    const deduped: Ticket[] = [];
    const seen = new Set<string>();
    for (const t of combined) {
      if (seen.has(t.id)) continue;
      seen.add(t.id);
      deduped.push(t);
    }
    return deduped;
  }, [ticketsListProp, localTickets, isAuthenticated, user?.id]);

  const getQrLiveState = (t?: Ticket): { unlocked: boolean; label: string } => {
    if (!t) return { unlocked: false, label: '1 hr before event' };
if (t.status === ('checked_in' as any)) return { unlocked: true, label: 'Checked in' };
const dateStr = t.eventDate || t.eventDateDisplay || '';
const timeStr = (t.eventTime || '').trim();
if (!dateStr || !timeStr || !/\d/.test(timeStr)) {
  return { unlocked: false, label: '1 hr before event' };
}
const { year, month, day } = extractDateParts(dateStr);
const { hours, minutes } = parseTimeParts(timeStr);
const startMs = new Date(year, month, day, hours, minutes, 0, 0).getTime();
if (Number.isNaN(startMs)) return { unlocked: false, label: '1 hr before event' };
const unlockDate = new Date(startMs - 60 * 60 * 1000);
const h24 = unlockDate.getHours();
const m = String(unlockDate.getMinutes()).padStart(2, '0');
const period = h24 >= 12 ? 'PM' : 'AM';
const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
return {
  unlocked: Date.now() >= unlockDate.getTime(),
  label: `QR live at ${h12}:${m} ${period}`,
};
  };

const carouselItems = useMemo<CarouselItem[]>(() => {
  const items: CarouselItem[] = [];
  for (const t of orderedTickets) {
    items.push({ key: t.id, ticket: t });
    const seats = Math.max(1, Number((t as any).seats || t.quantity || 1));
    if (seats > 1) {
      items.push({ key: `${t.id}_friend`, isFriendCard: true, ticket: t });
    }
  }
  return items;
}, [orderedTickets]);

const activeItem = carouselItems[Math.min(activeIndex, Math.max(0, carouselItems.length - 1))];
const activeTicket = activeItem?.ticket;

const isCheckedInWithin24h = (t?: Ticket): { checkedIn: boolean; isOpen: boolean } => {
  if (!t) return { checkedIn: false, isOpen: false };
  const raw = (t as any).checkedInAt;
  const checkedIn = Boolean(raw) || t.status === ('checked_in' as any);
  if (!checkedIn) return { checkedIn: false, isOpen: false };
  const ms = raw ? new Date(raw).getTime() : NaN;
  const isOpen = Number.isNaN(ms) || Date.now() <= ms + 24 * 60 * 60 * 1000;
  return { checkedIn: true, isOpen };
};

const handleAddToWallet = () => {
  if (!activeTicket) return;
  if (walletState === 'added') {
    setWalletModalVisible(true);
    return;
  }
  setWalletState('making');
  setTimeout(() => {
    setWalletState('added');
    setWalletModalVisible(true);
  }, 650);
};

  const handleSendFriend = async (t: Ticket) => {
    const dateStr = t.eventDateDisplay || t.eventDate || 'event day';
    let inviteLink = '';
    try {
      const inviteRes = await ticketService.inviteGroupSeat(t.id, 2, 'Friend', '');
      inviteLink = inviteRes?.inviteLink || '';
    } catch {
      // Fallback to share message without invite link
    }
    const suffix = inviteLink ? `\nClaim your pass: ${inviteLink}` : '';
    Share.share({
      message: `Hey! I booked you a spot for ${t.eventTitle || 'this event'} on ${dateStr} at ${
        t.eventTime || 'start time'
      }. See you at ${t.eventLocation || 'the gate'}!${suffix}`,
    }).catch(() => {});
  };

const handleOpenAlbumFromOptions = () => {
  setOptionsVisible(false);
  const info = isCheckedInWithin24h(activeTicket);
  if (!info.checkedIn) {
    onOpenAlbumLocked?.();
    return;
  }
  if (!info.isOpen) {
    (onOpenAlbumLocked || onOpenAlbumClosed)?.();
    return;
  }
  onOpenFlashAlbumOpen?.(activeTicket);
};

const scrollToIndex = (idx: number) => {
  setActiveIndex(idx);
  scrollRef.current?.scrollTo({ x: idx * SNAP_INTERVAL, animated: true });
};

const renderGradient = () => (
  <Svg
    width="100%"
    height="100%"
    style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
    pointerEvents="none"
  >
    <Defs>
      <LinearGradient id="ticketsCarouselGrad" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0%" stopColor="#28464B" />
        <Stop offset="50%" stopColor="#183034" />
        <Stop offset="100%" stopColor="#0F1F22" />
      </LinearGradient>
    </Defs>
    <Rect width="100%" height="100%" fill="url(#ticketsCarouselGrad)" />
  </Svg>
);

const shortGate = (t?: Ticket) => {
  const loc = t?.eventLocation || 'Main Gate';
  return loc.includes(',') ? loc.split(',').slice(-1)[0].trim() : loc;
};

return (
  <View style={styles.root}>
    <StatusBar barStyle="light-content" />
    {renderGradient()}

    <SafeAreaView style={styles.flexOne}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.glassCircleBtn}
          onPress={() => (onBack ? onBack() : onOpenDiscover())}
          activeOpacity={0.82}
        >
          <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.topMid}>
          <Text style={styles.topEventTitle} numberOfLines={1}>
            {activeTicket?.eventTitle || 'Your tickets'}
          </Text>
          <Text style={styles.topEventSub} numberOfLines={1}>
            {activeTicket
              ? [activeTicket.eventDateDisplay || activeTicket.eventDate, activeTicket.eventTime]
                .filter(Boolean)
                .join(', ')
              : 'No upcoming passes yet'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.glassCircleBtn}
          onPress={() => setOptionsVisible(true)}
          disabled={!activeTicket}
          activeOpacity={0.82}
        >
          <Ionicons name="ellipsis-horizontal" size={17} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {carouselItems.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Ionicons name="ticket-outline" size={38} color="rgba(255,255,255,0.6)" />
          <Text style={styles.emptyTitle}>No tickets yet</Text>
          <Text style={styles.emptySub}>
            Book an event to get your QR check-in pass and unlock its flash album.
          </Text>
          <TouchableOpacity onPress={onOpenDiscover} style={styles.emptyBtn} activeOpacity={0.86}>
            <Text style={styles.emptyBtnText}>Explore events</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.carouselArea}>
          <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={SNAP_INTERVAL}
            decelerationRate="fast"
            contentContainerStyle={{
              paddingHorizontal: (SCREEN_WIDTH - CARD_WIDTH) / 2,
              gap: CARD_GAP,
              alignItems: 'center',
            }}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / SNAP_INTERVAL);
              setActiveIndex(Math.max(0, Math.min(idx, carouselItems.length - 1)));
            }}
          >
            {carouselItems.map((item) => {
              const t = item.ticket;
              const poster = resolveBookingPoster({
                title: t.eventTitle,
                coverImage: t.eventCoverImage,
              });
              const signer = formatSignerName(t.userName || 'Guest');
              const tier = t.ticketTypeName || 'General';
              const pace = t.selectedLevel || 'Steady';
              const qr = t.qrCode || `ALT-${t.id}`;
              const gate = shortGate(t);

              if (item.isFriendCard) {
                return (
                  <View key={item.key} style={[styles.passCard, { width: CARD_WIDTH }]}>
                    <Image source={poster} style={styles.cardPoster} resizeMode="cover" />
                    <View style={styles.qrArea}>
                      <View style={styles.fadedQrOverlay}>
                        <VectorQRCode code={qr} size={146} />
                      </View>
                      <View style={styles.friendOverlay}>
                        <Text style={styles.friendHeading}>For your friend</Text>
                        <TouchableOpacity
                          onPress={() => handleSendFriend(t)}
                          style={styles.sendBlackPill}
                          activeOpacity={0.86}
                        >
                          <Ionicons name="logo-whatsapp" size={16} color="#FFFFFF" />
                          <Text style={styles.sendBlackText}>Send</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View style={styles.perforationRow}>
                      <View style={styles.notchLeft} />
                      <View style={styles.dashedLine} />
                      <View style={styles.notchRight} />
                    </View>
                    <View style={styles.stubRow}>
                      <View>
                        <Text style={styles.stubName}>Friend</Text>
                        <Text style={styles.stubMeta}>No name yet</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.stubName}>{gate}</Text>
                        <Text style={styles.stubMeta}>{t.eventTime || 'Time TBA'}</Text>
                      </View>
                    </View>
                  </View>
                );
              }

              return (
                  <TouchableOpacity
                    key={item.key}
                    activeOpacity={0.95}
                    onPress={() =>
                      onOpenTicketPass ? onOpenTicketPass(t) : onSelectSundayRun(t)
                    }
                    style={[styles.passCard, { width: CARD_WIDTH }]}
                  >
                    <Image source={poster} style={styles.cardPoster} resizeMode="cover" />
                    <View style={styles.qrArea}>
                      {getQrLiveState(t).unlocked ? (
                        <VectorQRCode code={qr} size={166} />
                      ) : (
                        <View style={{ alignItems: 'center', gap: 8 }}>
                          <View
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: 24,
                              backgroundColor: '#0A0A0B',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Ionicons name="lock-closed" size={20} color="#FFFFFF" />
                          </View>
                          <Text style={styles.stubName}>QR unlocks 1 hr before</Text>
                          <Text style={styles.stubMeta}>{getQrLiveState(t).label}</Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.perforationRow}>
                      <View style={styles.notchLeft} />
                      <View style={styles.dashedLine} />
                      <View style={styles.notchRight} />
                    </View>
                    <View style={styles.stubRow}>
                      <View style={styles.flexOne}>
                        <Text style={styles.stubName} numberOfLines={1}>
                          {signer}
                        </Text>
                        <Text style={styles.stubMeta} numberOfLines={1}>
                          {tier}. {pace} pace
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.stubName} numberOfLines={1}>
                          {gate}
                        </Text>
                        <Text style={styles.stubMeta}>{t.eventTime || 'Time TBA'}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
          );
              })}
        </ScrollView>

            {/* Avatar Selector Row + Add Friend Button */}
      <View style={styles.selectorRow}>
        {carouselItems.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <TouchableOpacity
              key={`sel-${item.key}`}
              onPress={() => scrollToIndex(idx)}
              style={[styles.selectorCircle, active && styles.selectorCircleActive]}
              activeOpacity={0.82}
            >
              <Ionicons
                name={item.isFriendCard ? 'person-add-outline' : 'ticket-outline'}
                size={16}
                color={active ? '#0A0A0B' : '#FFFFFF'}
              />
            </TouchableOpacity>
          );
        })}
        {activeTicket && (
          <TouchableOpacity
            onPress={() => handleSendFriend(activeTicket)}
            style={styles.selectorPlusBtn}
            activeOpacity={0.82}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        )}
      </View>

      {/* Full-Width Add to Wallet Pill */}
      <View style={styles.walletFooter}>
        <TouchableOpacity
          onPress={handleAddToWallet}
          style={styles.walletPillBtn}
          activeOpacity={0.88}
        >
          <Ionicons
            name={walletState === 'added' ? 'checkmark-circle' : 'wallet-outline'}
            size={18}
            color="#0A0A0B"
          />
          <Text style={styles.walletPillText}>
            {walletState === 'making'
              ? 'Making your pass'
              : walletState === 'added'
                ? 'In Wallet'
                : 'Add to Wallet'}
          </Text>
        </TouchableOpacity>
      </View>
  </View>
)}
      </SafeAreaView >

  {/* Options Bottom Sheet */ }
  < Modal
visible = { optionsVisible }
transparent
animationType = "slide"
onRequestClose = {() => setOptionsVisible(false)}
      >
  <View style={styles.sheetOverlay}>
    <Pressable style={styles.flexOne} onPress={() => setOptionsVisible(false)} />
    <View style={styles.sheetCard}>
      <View style={styles.sheetHandle} />
      <Text style={styles.sheetHeading}>Ticket options</Text>

      <TouchableOpacity
        style={styles.sheetRow}
        onPress={() => {
          setOptionsVisible(false);
          if (activeTicket) {
            onOpenTicketPass ? onOpenTicketPass(activeTicket) : onSelectSundayRun(activeTicket);
          }
        }}
      >
        <Ionicons name="qr-code-outline" size={19} color="#FFFFFF" />
        <Text style={styles.sheetRowText}>Show full-screen QR</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.sheetRow}
        onPress={() => {
          setOptionsVisible(false);
          if (onOpenPassItOn && activeTicket) onOpenPassItOn(activeTicket);
          else if (activeTicket) handleSendFriend(activeTicket);
        }}
      >
        <Ionicons name="share-outline" size={19} color="#FFFFFF" />
        <Text style={styles.sheetRowText}>Pass it on to a friend</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.sheetRow} onPress={handleOpenAlbumFromOptions}>
        <Ionicons
          name={isCheckedInWithin24h(activeTicket).isOpen ? 'images-outline' : 'lock-closed-outline'}
          size={19}
          color="#FFFFFF"
        />
        <Text style={styles.sheetRowText}>
          {isCheckedInWithin24h(activeTicket).isOpen
            ? 'Open flash album'
            : 'Flash album (locked)'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.sheetRow}
        onPress={() => {
          setOptionsVisible(false);
          onOpenCancelRefund?.(activeTicket);
        }}
      >
        <Ionicons name="close-circle-outline" size={19} color="#F87171" />
        <Text style={[styles.sheetRowText, { color: '#F87171' }]}>Cancel &amp; refund</Text>
      </TouchableOpacity>
    </View>
  </View>
      </Modal >

  {/* Dark Teal Wallet Pass Preview Modal */ }
  < Modal
visible = { walletModalVisible }
transparent
animationType = "fade"
onRequestClose = {() => setWalletModalVisible(false)}
      >
  <View style={styles.walletOverlay}>
    <View style={styles.walletPassCard}>
      <View style={styles.walletHeader}>
        <AltCrewLogo size={20} textColor="#FFFFFF" showText />
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.walletMicro}>GATE</Text>
          <Text style={styles.walletGate}>{shortGate(activeTicket)}</Text>
        </View>
      </View>

      {activeTicket && (
        <Image
          source={resolveBookingPoster({
            title: activeTicket.eventTitle,
            coverImage: activeTicket.eventCoverImage,
          })}
          style={styles.walletBanner}
          resizeMode="cover"
        />
      )}

      <View style={styles.walletBody}>
        <Text style={styles.walletMicro}>EVENT</Text>
        <Text style={styles.walletTitle} numberOfLines={2}>
          {activeTicket?.eventTitle || 'Event'}
        </Text>

        <View style={styles.walletGridRow}>
          <View style={styles.flexOne}>
            <Text style={styles.walletMicro}>DATE</Text>
            <Text style={styles.walletVal}>
              {activeTicket?.eventDateDisplay || activeTicket?.eventDate || 'TBA'}
            </Text>
          </View>
          <View style={styles.flexOne}>
            <Text style={styles.walletMicro}>BE THERE</Text>
            <Text style={styles.walletVal}>{activeTicket?.eventTime || 'TBA'}</Text>
          </View>
        </View>

        <View style={styles.walletGridRow}>
          <View style={styles.flexOne}>
            <Text style={styles.walletMicro}>NAME</Text>
            <Text style={styles.walletVal}>
              {formatSignerName(activeTicket?.userName || 'Guest')}
            </Text>
          </View>
          <View style={styles.flexOne}>
            <Text style={styles.walletMicro}>TICKET</Text>
            <Text style={styles.walletVal}>
              {activeTicket?.ticketTypeName || 'General'}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.walletMicro}>PACE</Text>
            <Text style={styles.walletVal}>
              {activeTicket?.selectedLevel || 'Steady'}
            </Text>
          </View>
        </View>

        <View style={styles.walletQrBox}>
          <VectorQRCode
            code={activeTicket?.qrCode || `ALT-${activeTicket?.id || 'PASS'}`}
            size={128}
          />
        </View>
      </View>
    </View>

    <TouchableOpacity
      onPress={() => setWalletModalVisible(false)}
      style={styles.walletClosePill}
    >
      <Text style={styles.walletCloseText}>Done</Text>
    </TouchableOpacity>
  </View>
      </Modal >
    </View >
  );
};

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  root: { flex: 1, backgroundColor: '#0F1F22' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 14,
    gap: 12,
  },
  glassCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(13,25,27,0.48)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topMid: { flex: 1, alignItems: 'center' },
  topEventTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 20,
    color: '#FFFFFF',
  },
  topEventSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: 'rgba(255,255,255,0.72)',
  },
  carouselArea: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: 94,
  },
  passCard: {
    backgroundColor: '#F5F4F0',
    borderRadius: 26,
    overflow: 'hidden',
  },
  cardPoster: {
    width: '100%',
    height: 196,
  },
  qrArea: {
    height: 204,
    backgroundColor: '#F5F4F0',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  fadedQrOverlay: {
    opacity: 0.14,
  },
  friendOverlay: {
    position: 'absolute',
    alignItems: 'center',
    gap: 10,
  },
  friendHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#0A0A0B',
  },
  sendBlackPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0A0A0B',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  sendBlackText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  perforationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notchLeft: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#183034',
    marginLeft: -9,
  },
  dashedLine: {
    flex: 1,
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#D4D2C9',
  },
  notchRight: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#183034',
    marginRight: -9,
  },
  stubRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 10,
  },
  stubName: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#0A0A0B',
  },
  stubMeta: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#6E6D67',
    marginTop: 1,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 14,
  },
  selectorCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(13,25,27,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorCircleActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  selectorPlusBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletFooter: {
    paddingHorizontal: 22,
    marginTop: 12,
  },
  walletPillBtn: {
    height: 50,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  walletPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#0A0A0B',
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
    paddingBottom: 90,
  },
  emptyTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 26,
    color: '#FFFFFF',
  },
  emptySub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: 'rgba(255,255,255,0.74)',
    textAlign: 'center',
  },
  emptyBtn: {
    marginTop: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  emptyBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#0A0A0B',
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#14181C',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A404A',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
    marginBottom: 12,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  sheetRowText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  walletOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  walletPassCard: {
    width: '100%',
    borderRadius: 22,
    backgroundColor: '#152A2E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  walletMicro: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 9.5,
    letterSpacing: 0.7,
    color: 'rgba(255,255,255,0.58)',
  },
  walletGate: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  walletBanner: {
    width: '100%',
    height: 112,
  },
  walletBody: {
    padding: 16,
  },
  walletTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
    marginTop: 2,
    marginBottom: 12,
  },
  walletGridRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  walletVal: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#FFFFFF',
    marginTop: 2,
  },
  walletQrBox: {
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginTop: 6,
  },
  walletClosePill: {
    marginTop: 18,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 32,
    paddingVertical: 12,
  },
  walletCloseText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#0A0A0B',
  },
});
