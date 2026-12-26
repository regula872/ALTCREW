import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Share,
  Image,
  Modal,
  TextInput,
  Alert,
  Pressable,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { resolveEventCoverSource } from '../../services/apiClient';
import { PaceBarsIcon } from '../../features/discovery/EventDetailsModals';
import { getLateRegistrationStatus } from '../../utils/ticketQr';
import { HOST_COLORS, HOST_FONTS, HOST_METRICS } from './hostDesign';
import { HostFadeScreen, HostPillButton } from './HostUI';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');

export interface HostEventManageScreenProps {
  eventName?: string;
  dateTimeStr?: string;
  eventDate?: string;
  eventTime?: string;
  daysToGo?: number;
  bookedCount?: number;
  capacity?: number;
  earnedAmount?: number;
  eventPrice?: number;
  waiversCount?: number;
  paceCounts?: { easy: number; medium: number; fast: number };
  coHostPhone?: string;
  coverImage?: string;
  status?: string;
  onBack: () => void;
  onCheckIn?: () => void;
  onGuestList?: () => void;
  onShare?: () => void;
  onEditEvent?: () => void;
  onBroadcast?: () => void;
  onCoHost?: () => void;
  onWhatsAppGroup?: () => void;
  onFlashAlbum?: () => void;
  onViewRecap?: () => void;
  flashAlbumPendingRequests?: number;
  onCancelEvent?: (reason?: string) => Promise<void> | void;
  onDeleteEvent?: () => Promise<void> | void;
  onViewAsAttendee?: () => void;
}

const formatEventDisplay = (raw: string): string => {
  const cleaned = (raw || 'Your event').replace(/\n/g, ' ').trim();
  if (!cleaned) return 'Your event';
  if (cleaned === cleaned.toUpperCase()) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
  }
  return cleaned;
};

/** Crowd Seat Grid showing filled vs open spots up to maxIcons. */
const HostCrowdGrid: React.FC<{
  booked: number;
  capacity: number;
  maxIcons?: number;
}> = ({ booked, capacity, maxIcons = 56 }) => {
  const totalSlots = Math.max(1, Math.min(maxIcons, capacity > 0 ? capacity : Math.max(booked, 12)));
  const filledCount =
    capacity > maxIcons
      ? Math.round((Math.min(booked, capacity) / capacity) * totalSlots)
      : Math.min(booked, totalSlots);
  const overflow = capacity > maxIcons ? capacity - maxIcons : 0;

  return (
    <View style={styles.crowdCard}>
      <View style={styles.crowdGrid}>
        {Array.from({ length: totalSlots }).map((_, idx) => {
          const isFilled = idx < filledCount;
          return (
            <View
              key={`seat-${idx}`}
              style={[styles.seatDot, isFilled && styles.seatDotFilled]}
            >
              <Ionicons
                name="person"
                size={11}
                color={isFilled ? HOST_COLORS.black : 'rgba(255,255,255,0.22)'}
              />
            </View>
          );
        })}
      </View>
      {overflow > 0 && (
        <Text style={styles.crowdOverflowText}>
          Showing {totalSlots} of {capacity} total spots
        </Text>
      )}
    </View>
  );
};

export const HostEventManageScreen: React.FC<HostEventManageScreenProps> = ({
  eventName = '',
  dateTimeStr = '',
  eventDate,
  eventTime,
  bookedCount = 0,
  capacity = 0,
  earnedAmount = 0,
  eventPrice = 0,
  waiversCount = 0,
  paceCounts,
  coverImage,
  status,
  onBack,
  onCheckIn,
  onGuestList,
  onShare,
  onEditEvent,
  onBroadcast,
  onCoHost,
  onWhatsAppGroup,
  onFlashAlbum,
  onViewRecap,
  flashAlbumPendingRequests = 0,
  onCancelEvent,
  onDeleteEvent,
  onViewAsAttendee,
}) => {
  const [menuVisible, setMenuVisible] = useState(false);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const menuOpacity = useRef(new Animated.Value(0)).current;
  const menuTranslateY = useRef(new Animated.Value(40)).current;

  const isCancelled = status === 'cancelled';

  const lateReg = useMemo(
    () => getLateRegistrationStatus({ date: eventDate, time: eventTime, status }, nowMs),
    [eventDate, eventTime, status, nowMs]
  );

  useEffect(() => {
    if (!eventDate || isCancelled || lateReg.isRegistrationClosed) return;
    const intervalMs =
      lateReg.isLateRegistrationOpen && lateReg.secondsLeft > 0 && lateReg.secondsLeft <= 60
        ? 1000
        : 15000;
    const timer = setInterval(() => setNowMs(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [eventDate, isCancelled, lateReg.isLateRegistrationOpen, lateReg.isRegistrationClosed, lateReg.secondsLeft]);

  useEffect(() => {
    if (!menuVisible) return;
    menuOpacity.setValue(0);
    menuTranslateY.setValue(40);
    Animated.parallel([
      Animated.timing(menuOpacity, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(menuTranslateY, {
        toValue: 0,
        duration: 240,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
    ]).start();
  }, [menuOpacity, menuTranslateY, menuVisible]);

  const displayName = formatEventDisplay(eventName);
  const spotsLeft = Math.max(0, capacity - bookedCount);
  const refundTotal = bookedCount * (eventPrice || 0);

  const handleShare = async () => {
    if (onShare) {
      onShare();
      return;
    }
    try {
      await Share.share({
        message: `Join our event "${displayName}" on AltCrew!`,
      });
    } catch {
      // cancelled
    }
  };

  const confirmDelete = () => {
    setMenuVisible(false);
    Alert.alert(
      'Delete event?',
      `Permanently remove "${displayName}"? This cannot be undone.`,
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await onDeleteEvent?.();
            } catch (err: any) {
              Alert.alert('Delete failed', err?.message || 'Could not delete event.');
            }
          },
        },
      ]
    );
  };

  const levelCards = [
    { id: 'easy', label: 'New to it', count: paceCounts?.easy ?? 0, idx: 0 },
    { id: 'medium', label: 'Few steps', count: paceCounts?.medium ?? 0, idx: 1 },
    { id: 'fast', label: 'Regular', count: paceCounts?.fast ?? 0, idx: 2 },
  ];

  const primaryCtaLabel = isCancelled
    ? 'Event cancelled'
    : onCheckIn
      ? 'Open the door'
      : spotsLeft > 0
        ? `Sell the last ${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'}`
        : 'Share event';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <HostFadeScreen style={styles.container}>
        {/* 1. Top Header Row */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.82}
            style={styles.circleBtn}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color={HOST_COLORS.paper} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setMenuVisible(true)}
            activeOpacity={0.82}
            style={styles.circleBtn}
            accessibilityRole="button"
            accessibilityLabel="Event options"
          >
            <Ionicons name="ellipsis-horizontal" size={18} color={HOST_COLORS.paper} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {/* 2. Event Header Card */}
          <View style={styles.eventHeaderCard}>
            <Image
              source={resolveEventCoverSource(coverImage, DiscoverPoster1)}
              style={styles.posterThumb}
              resizeMode="cover"
            />
            <View style={styles.eventHeaderCopy}>
              <View style={styles.badgeRow}>
                <View style={[styles.statusBadge, isCancelled && styles.statusBadgeCancelled]}>
                  <Text style={[styles.statusBadgeText, isCancelled && styles.statusBadgeTextCancelled]}>
                    {isCancelled ? 'Cancelled' : 'Live'}
                  </Text>
                </View>
                {!isCancelled && lateReg.isLateRegistrationOpen && (
                  <View style={styles.lateRegPill}>
                    <Text style={styles.lateRegPillText}>
                      {lateReg.secondsLeft <= 60
                        ? `Late entry · ${lateReg.secondsLeft}s`
                        : `Late entry · ${lateReg.lateRegistrationMinutesLeft}m`}
                    </Text>
                  </View>
                )}
                {!isCancelled && lateReg.isRegistrationClosed && Boolean(eventDate) && (
                  <View style={styles.closedRegPill}>
                    <Text style={styles.closedRegPillText}>Closed</Text>
                  </View>
                )}
              </View>
              <Text style={styles.eventTitle} numberOfLines={2}>
                {displayName}
              </Text>
              <Text style={styles.eventDateMeta} numberOfLines={1}>
                {dateTimeStr || 'Date TBA'}
              </Text>
            </View>
          </View>

          {/* 3. Attendance & Earnings Header */}
          <View style={styles.attendanceRow}>
            <View style={styles.attendanceLeft}>
              <Text style={styles.comingBig}>{bookedCount} coming</Text>
              <Text style={styles.waiversSub}>
                {waiversCount}/{bookedCount} waivers signed
              </Text>
            </View>
            <View style={styles.attendanceRight}>
              <Text style={styles.spotsLeftText}>
                {capacity > 0 ? `${spotsLeft} spots left` : 'Open spots'}
              </Text>
              <Text style={styles.earnedText}>
                ₹{earnedAmount.toLocaleString('en-IN')} yours
              </Text>
            </View>
          </View>

          {/* 4. Crowd Seat Grid */}
          <HostCrowdGrid booked={bookedCount} capacity={capacity} maxIcons={56} />

          {/* 5. 3 Level Stat Cards */}
          <View style={styles.levelRow}>
            {levelCards.map((lvl) => (
              <View key={lvl.id} style={styles.levelCard}>
                <PaceBarsIcon levelIndex={lvl.idx} inverted size={26} />
                <Text style={styles.levelCount}>{lvl.count}</Text>
                <Text style={styles.levelLabel} numberOfLines={1}>
                  {lvl.label}
                </Text>
              </View>
            ))}
          </View>

          {/* 6. 3 Quick Action Tiles */}
          <View style={styles.quickRow}>
            <TouchableOpacity
              onPress={onBroadcast}
              activeOpacity={0.85}
              style={styles.quickTile}
            >
              <Ionicons name="chatbubble-outline" size={20} color={HOST_COLORS.paper} />
              <Text style={styles.quickTileLabel}>Message</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onGuestList}
              activeOpacity={0.85}
              style={styles.quickTile}
            >
              <Ionicons name="list-outline" size={20} color={HOST_COLORS.paper} />
              <Text style={styles.quickTileLabel}>Guest list</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleShare}
              activeOpacity={0.85}
              style={styles.quickTile}
            >
              <Ionicons name="link-outline" size={20} color={HOST_COLORS.paper} />
              <Text style={styles.quickTileLabel}>Link</Text>
            </TouchableOpacity>
          </View>

          {/* 7. Extra Links Section */}
          <View style={styles.linksCard}>
            {onFlashAlbum && (
              <>
                <TouchableOpacity
                  onPress={onFlashAlbum}
                  activeOpacity={0.82}
                  style={styles.linkRow}
                >
                  <Ionicons name="images-outline" size={19} color={HOST_COLORS.paper} />
                  <View style={styles.linkCopy}>
                    <Text style={styles.linkTitle}>Flash album</Text>
                    <Text style={styles.linkSub}>
                      {flashAlbumPendingRequests > 0
                        ? `${flashAlbumPendingRequests} removal ${flashAlbumPendingRequests === 1 ? 'request' : 'requests'}`
                        : 'Live for 24 hours after check-in'}
                    </Text>
                  </View>
                  {flashAlbumPendingRequests > 0 && (
                    <View style={styles.pendingPill}>
                      <Text style={styles.pendingPillText}>{flashAlbumPendingRequests}</Text>
                    </View>
                  )}
                  <Ionicons name="chevron-forward" size={16} color={HOST_COLORS.greyDim} />
                </TouchableOpacity>
                <View style={styles.linkDivider} />
              </>
            )}

            {onViewRecap && (
              <>
                <TouchableOpacity
                  onPress={onViewRecap}
                  activeOpacity={0.82}
                  style={styles.linkRow}
                >
                  <Ionicons name="bar-chart-outline" size={19} color={HOST_COLORS.paper} />
                  <View style={styles.linkCopy}>
                    <Text style={styles.linkTitle}>Recap</Text>
                    <Text style={styles.linkSub}>Attendance & earnings summary</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={HOST_COLORS.greyDim} />
                </TouchableOpacity>
                <View style={styles.linkDivider} />
              </>
            )}

            {onCoHost && (
              <>
                <TouchableOpacity
                  onPress={onCoHost}
                  activeOpacity={0.82}
                  style={styles.linkRow}
                >
                  <Ionicons name="person-add-outline" size={19} color={HOST_COLORS.paper} />
                  <View style={styles.linkCopy}>
                    <Text style={styles.linkTitle}>Co-hosts</Text>
                    <Text style={styles.linkSub}>Invite help for gate check-in</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={HOST_COLORS.greyDim} />
                </TouchableOpacity>
                <View style={styles.linkDivider} />
              </>
            )}

            {onWhatsAppGroup && (
              <TouchableOpacity
                onPress={onWhatsAppGroup}
                activeOpacity={0.82}
                style={styles.linkRow}
              >
                <Ionicons name="logo-whatsapp" size={19} color={HOST_COLORS.paper} />
                <View style={styles.linkCopy}>
                  <Text style={styles.linkTitle}>WhatsApp group</Text>
                  <Text style={styles.linkSub}>Coordinate with guests</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={HOST_COLORS.greyDim} />
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>

        {/* 8. Sticky Primary Bottom CTA */}
        <View style={styles.stickyFooter}>
          <HostPillButton
            label={primaryCtaLabel}
            variant="paper"
            disabled={isCancelled}
            onPress={() => {
              if (onCheckIn) onCheckIn();
              else handleShare();
            }}
          />
        </View>

        {/* Overflow Action Sheet Modal */}
        <Modal
          visible={menuVisible}
          transparent
          animationType="none"
          onRequestClose={() => setMenuVisible(false)}
        >
          <View style={styles.sheetOverlay}>
            <Animated.View style={[StyleSheet.absoluteFill, styles.sheetBackdrop, { opacity: menuOpacity }]}>
              <Pressable style={StyleSheet.absoluteFill} onPress={() => setMenuVisible(false)} />
            </Animated.View>
            <Animated.View
              style={[
                styles.sheetCard,
                { transform: [{ translateY: menuTranslateY }], opacity: menuOpacity },
              ]}
            >
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>Event options</Text>

              {onEditEvent && (
                <TouchableOpacity
                  style={styles.sheetRow}
                  onPress={() => {
                    setMenuVisible(false);
                    onEditEvent();
                  }}
                >
                  <Ionicons name="pencil-outline" size={19} color={HOST_COLORS.paper} />
                  <Text style={styles.sheetRowText}>Edit event</Text>
                </TouchableOpacity>
              )}

              {onViewAsAttendee && (
                <TouchableOpacity
                  style={styles.sheetRow}
                  onPress={() => {
                    setMenuVisible(false);
                    onViewAsAttendee();
                  }}
                >
                  <Ionicons name="eye-outline" size={19} color={HOST_COLORS.paper} />
                  <Text style={styles.sheetRowText}>View as attendee</Text>
                </TouchableOpacity>
              )}

              {onCoHost && (
                <TouchableOpacity
                  style={styles.sheetRow}
                  onPress={() => {
                    setMenuVisible(false);
                    onCoHost();
                  }}
                >
                  <Ionicons name="person-add-outline" size={19} color={HOST_COLORS.paper} />
                  <Text style={styles.sheetRowText}>Co-hosts</Text>
                </TouchableOpacity>
              )}

              {onViewRecap && (
                <TouchableOpacity
                  style={styles.sheetRow}
                  onPress={() => {
                    setMenuVisible(false);
                    onViewRecap();
                  }}
                >
                  <Ionicons name="bar-chart-outline" size={19} color={HOST_COLORS.paper} />
                  <Text style={styles.sheetRowText}>Recap</Text>
                </TouchableOpacity>
              )}

              {!isCancelled && onCancelEvent && (
                <TouchableOpacity
                  style={styles.sheetRow}
                  onPress={() => {
                    setMenuVisible(false);
                    setCancelModalVisible(true);
                  }}
                >
                  <Ionicons name="close-circle-outline" size={19} color={HOST_COLORS.errorOnBlack} />
                  <Text style={[styles.sheetRowText, { color: HOST_COLORS.errorOnBlack }]}>
                    Cancel event
                  </Text>
                </TouchableOpacity>
              )}

              {onDeleteEvent && (
                <TouchableOpacity style={styles.sheetRow} onPress={confirmDelete}>
                  <Ionicons name="trash-outline" size={19} color={HOST_COLORS.errorOnBlack} />
                  <Text style={[styles.sheetRowText, { color: HOST_COLORS.errorOnBlack }]}>
                    Delete event
                  </Text>
                </TouchableOpacity>
              )}
            </Animated.View>
          </View>
        </Modal>

        {/* Cancel Event & Refund Confirmation Modal */}
        <Modal
          visible={cancelModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setCancelModalVisible(false)}
        >
          <SafeAreaView style={styles.cancelSafe}>
            <View style={styles.cancelContainer}>
              <View style={styles.cancelHeader}>
                <TouchableOpacity
                  onPress={() => setCancelModalVisible(false)}
                  style={styles.circleBtn}
                >
                  <Ionicons name="close" size={19} color={HOST_COLORS.paper} />
                </TouchableOpacity>
                <Text style={styles.cancelHeading}>Cancel event?</Text>
                <View style={{ width: 40 }} />
              </View>

              <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12 }}>
                <Text style={styles.cancelSub}>
                  {bookedCount > 0
                    ? `${bookedCount} guests will be notified and refunded ₹${refundTotal.toLocaleString('en-IN')}.`
                    : 'No tickets have been sold yet. This event will be marked cancelled.'}
                </Text>

                <Text style={styles.reasonLabel}>Message to guests (optional)</Text>
                <TextInput
                  style={styles.reasonInput}
                  value={cancelReason}
                  onChangeText={setCancelReason}
                  placeholder="Let guests know why you had to cancel..."
                  placeholderTextColor={HOST_COLORS.greyDim}
                  multiline
                  textAlignVertical="top"
                />
              </ScrollView>

              <View style={styles.cancelFooter}>
                <HostPillButton
                  label={isCancelling ? 'Cancelling...' : 'Cancel and refund everyone'}
                  variant="danger"
                  loading={isCancelling}
                  onPress={async () => {
                    if (isCancelling) return;
                    setIsCancelling(true);
                    try {
                      await onCancelEvent?.(cancelReason.trim() || undefined);
                      setCancelModalVisible(false);
                    } catch (err: any) {
                      Alert.alert(
                        'Cancel failed',
                        err?.message || 'Could not cancel this event.'
                      );
                    } finally {
                      setIsCancelling(false);
                    }
                  }}
                />
                <TouchableOpacity
                  onPress={() => setCancelModalVisible(false)}
                  style={styles.keepBtn}
                >
                  <Text style={styles.keepBtnText}>Keep the event</Text>
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </Modal>
      </HostFadeScreen>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: HOST_COLORS.eventTintRed,
  },
  container: {
    flex: 1,
    backgroundColor: HOST_COLORS.eventTintRed,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: HOST_METRICS.screenPaddingX,
    paddingTop: 10,
    paddingBottom: 8,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: HOST_METRICS.screenPaddingX,
    paddingTop: 8,
    paddingBottom: 112,
  },
  eventHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
  },
  posterThumb: {
    width: 72,
    height: 84,
    borderRadius: 14,
    backgroundColor: HOST_COLORS.card,
  },
  eventHeaderCopy: {
    flex: 1,
    minWidth: 0,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  statusBadge: {
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  statusBadgeCancelled: {
    backgroundColor: HOST_COLORS.errorOnBlack,
  },
  statusBadgeText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 11,
    color: HOST_COLORS.black,
  },
  statusBadgeTextCancelled: {
    color: HOST_COLORS.black,
  },
  lateRegPill: {
    backgroundColor: 'rgba(253,230,138,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(253,230,138,0.4)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  lateRegPillText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 11,
    color: '#FDE68A',
  },
  closedRegPill: {
    backgroundColor: 'rgba(255,154,143,0.18)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  closedRegPillText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 11,
    color: HOST_COLORS.errorOnBlack,
  },
  eventTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 28,
    lineHeight: 32,
    color: HOST_COLORS.paper,
  },
  eventDateMeta: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13,
    color: HOST_COLORS.grey,
    marginTop: 4,
  },
  attendanceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  attendanceLeft: {
    flex: 1,
  },
  comingBig: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: HOST_COLORS.paper,
  },
  waiversSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12.5,
    color: HOST_COLORS.grey,
    marginTop: 2,
  },
  attendanceRight: {
    alignItems: 'flex-end',
  },
  spotsLeftText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 13,
    color: HOST_COLORS.grey,
  },
  earnedText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 15,
    color: HOST_COLORS.paper,
    marginTop: 2,
  },
  crowdCard: {
    backgroundColor: HOST_COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 14,
    marginBottom: 14,
  },
  crowdGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  seatDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatDotFilled: {
    backgroundColor: HOST_COLORS.paper,
  },
  crowdOverflowText: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 11.5,
    color: HOST_COLORS.grey,
    marginTop: 10,
  },
  levelRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  levelCard: {
    flex: 1,
    backgroundColor: HOST_COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 4,
  },
  levelCount: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 24,
    color: HOST_COLORS.paper,
    marginTop: 2,
  },
  levelLabel: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 12,
    color: HOST_COLORS.grey,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  quickTile: {
    flex: 1,
    backgroundColor: HOST_COLORS.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  quickTileLabel: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 12.5,
    color: HOST_COLORS.paper,
  },
  linksCard: {
    backgroundColor: HOST_COLORS.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 16,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    gap: 12,
  },
  linkCopy: {
    flex: 1,
  },
  linkTitle: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 14.5,
    color: HOST_COLORS.paper,
  },
  linkSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12,
    color: HOST_COLORS.grey,
    marginTop: 2,
  },
  pendingPill: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: HOST_COLORS.errorOnBlack,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  pendingPillText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 11.5,
    color: HOST_COLORS.black,
  },
  linkDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: HOST_METRICS.screenPaddingX,
    paddingTop: 12,
    paddingBottom: 22,
    backgroundColor: 'rgba(42,11,14,0.96)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.10)',
  },
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    backgroundColor: 'rgba(0,0,0,0.68)',
  },
  sheetCard: {
    backgroundColor: HOST_COLORS.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 22,
    color: HOST_COLORS.paper,
    marginBottom: 10,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  sheetRowText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 15,
    color: HOST_COLORS.paper,
  },
  cancelSafe: {
    flex: 1,
    backgroundColor: HOST_COLORS.black,
  },
  cancelContainer: {
    flex: 1,
    backgroundColor: HOST_COLORS.black,
    justifyContent: 'space-between',
  },
  cancelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 8,
  },
  cancelHeading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 22,
    color: HOST_COLORS.paper,
  },
  cancelSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: HOST_COLORS.grey,
    marginBottom: 18,
  },
  reasonLabel: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 13.5,
    color: HOST_COLORS.paper,
    marginBottom: 8,
  },
  reasonInput: {
    minHeight: 110,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    padding: 14,
    fontFamily: HOST_FONTS.regular,
    fontSize: 14,
    color: HOST_COLORS.paper,
  },
  cancelFooter: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 10,
    alignItems: 'center',
    gap: 10,
  },
  keepBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  keepBtnText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 14,
    color: HOST_COLORS.grey,
  },
});
