import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Linking,
  Alert,
  Image,
  StatusBar,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { AltEvent, Ticket } from '../../types';
import { useApp } from '../../store/AppContext';
import { eventService } from '../../services/eventService';
import { ticketService } from '../../services/ticketService';
import { googleMapsService } from '../../services/googleMapsService';
import {
  buildGoogleCalendarDates,
  extractDateParts,
  parseTimeParts,
} from '../../utils/ticketQr';
import { VectorQRCode } from '../../components/common/AltCrewGraphics';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { PaceBarsIcon } from '../discovery/EventDetailsModals';
import {
  formatSignerName,
  paceIndexFromLabel,
  resolveBookingPoster,
  SHEET_STONE_BG,
} from './BookingConfirmationViews';

const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');
const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');
const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');

export type TicketPassMode = 'pre_checkin' | 'day_of' | 'checked_in';

export interface TicketPassStageProps {
  mode: TicketPassMode;
  ticket?: Ticket;
  eventTitle?: string;
  userName?: string;
  pace?: string;
  meetingPoint?: string;
  qrValue?: string;
  onBack: () => void;
  onWalletPress?: () => void;
  onOptionsPress?: () => void;
  onQrOrCheckInPress?: () => void;
  onGroupPress?: () => void;
  onOpenFlashAlbum?: () => void;
  onOpenAlbumClosed?: () => void;
}

const SHORT_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const formatClockTime = (d: Date): string => {
  const h24 = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m} ${period}`;
};

const computeEventScheduleTimes = (
  dateStr?: string,
  timeStr?: string
): { qrLiveLabel: string; meetTimeLabel: string } => {
  const cleanTime = (timeStr || '').trim();
  if (!cleanTime || !/\d/.test(cleanTime)) {
    return { qrLiveLabel: 'Time TBA', meetTimeLabel: '' };
  }
  const { year, month, day } = extractDateParts(dateStr || '');
  const { hours, minutes } = parseTimeParts(cleanTime);
  const startDate = new Date(year, month, day, hours, minutes, 0, 0);

  if (Number.isNaN(startDate.getTime())) {
    return { qrLiveLabel: cleanTime, meetTimeLabel: cleanTime };
  }

  // QR goes live 2 hours before event start
  const qrLiveDate = new Date(startDate.getTime() - 2 * 60 * 60 * 1000);
  const qrLiveLabel = `${SHORT_DAY_NAMES[qrLiveDate.getDay()]}, ${formatClockTime(qrLiveDate)}`;

  // Meet time is 15 minutes before event start
  const meetDate = new Date(startDate.getTime() - 15 * 60 * 1000);
  const meetTimeLabel = formatClockTime(meetDate);

  return { qrLiveLabel, meetTimeLabel };
};

export const TicketPassStage: React.FC<TicketPassStageProps> = ({
  mode,
  ticket,
  eventTitle: eventTitleProp,
  userName: userNameProp,
  pace: paceProp,
  meetingPoint: meetingPointProp,
  qrValue: qrValueProp,
  onBack,
  onWalletPress,
  onOptionsPress,
  onQrOrCheckInPress,
  onGroupPress,
  onOpenFlashAlbum,
  onOpenAlbumClosed,
}) => {
  const { events, tickets: liveTickets, refreshTickets, refreshNotifications } = useApp();
  const [remoteEvent, setRemoteEvent] = useState<AltEvent | undefined>(undefined);
  const [liveCheckedIn, setLiveCheckedIn] = useState<boolean>(ticket?.status === 'checked_in');

  useEffect(() => {
    if (!ticket?.id) return;
    const matched = liveTickets.find((t) => t.id === ticket.id);
    if (matched?.status === 'checked_in' && !liveCheckedIn) {
      setLiveCheckedIn(true);
      refreshNotifications?.().catch(() => {});
      Alert.alert(
        "You're checked in!",
        `Gate scan confirmed for ${matched.eventTitle || ticket.eventTitle || 'this event'}.`
      );
    }
  }, [liveTickets, ticket?.id, liveCheckedIn]);

  useEffect(() => {
    if (!ticket?.id || liveCheckedIn) return;
    const timer = setInterval(() => {
      refreshTickets?.().catch(() => {});
    }, 4000);
    return () => clearInterval(timer);
  }, [ticket?.id, liveCheckedIn]);

  useEffect(() => {
    let active = true;
    const eventId = ticket?.eventId;
    if (!eventId) {
      setRemoteEvent(undefined);
      return;
    }
    eventService
      .getEventById(eventId)
      .then((evt) => {
        if (active && evt) setRemoteEvent(evt);
      })
      .catch(() => {
        // Offline / deleted fallback uses context or ticket snapshot
      });
    return () => {
      active = false;
    };
  }, [ticket?.eventId]);

  const linkedEvent = useMemo(
    () =>
      remoteEvent ||
      (ticket?.eventId ? events.find((e) => e.id === ticket.eventId) : undefined),
    [remoteEvent, events, ticket?.eventId]
  );

  const titleStr = linkedEvent?.title || ticket?.eventTitle || eventTitleProp || 'Event';
  const ticketType = ticket?.ticketTypeName || 'General';
  const rawEventDate = linkedEvent?.date || ticket?.eventDate || '';
  const dateDisplay =
    linkedEvent?.dateDisplay || ticket?.eventDateDisplay || rawEventDate || 'Date TBA';
  const timeDisplay = (linkedEvent?.time || ticket?.eventTime || '').trim();
  const signerName = formatSignerName(userNameProp || ticket?.userName || 'Attendee');
  const rawPace = paceProp || ticket?.selectedLevel || 'Open';
  const paceName = rawPace.charAt(0).toUpperCase() + rawPace.slice(1).toLowerCase();
  const venueStr =
    meetingPointProp ||
    linkedEvent?.meetingPoint ||
    ticket?.eventLocation ||
    'Location TBA';
  const shortMeet = venueStr.includes(',') ? venueStr.split(',').slice(-1)[0].trim() : venueStr;
  const qrPayload = qrValueProp || ticket?.qrCode || (ticket?.id ? `ALT-${ticket.id}` : 'ALT-PASS');

  const { qrLiveLabel, meetTimeLabel } = useMemo(
    () => computeEventScheduleTimes(rawEventDate || dateDisplay, timeDisplay),
    [rawEventDate, dateDisplay, timeDisplay]
  );

  const checkedInAtRaw =
    (liveTickets.find((t) => t.id === ticket?.id) as any)?.checkedInAt ||
    (ticket as any)?.checkedInAt;

  const isFlashAlbumOpen = useMemo(() => {
    if (!checkedInAtRaw) return true;
    const parsedMs = new Date(checkedInAtRaw).getTime();
    if (Number.isNaN(parsedMs)) return true;
    return Date.now() <= parsedMs + 24 * 60 * 60 * 1000;
  }, [checkedInAtRaw]);

  const checkedInTimeLabel = useMemo(() => {
    if (checkedInAtRaw) {
      const parsed = new Date(checkedInAtRaw);
      if (!Number.isNaN(parsed.getTime())) {
        return formatClockTime(parsed);
      }
    }
    return timeDisplay || 'Verified';
  }, [checkedInAtRaw, timeDisplay]);

  const posterSource = useMemo(
    () =>
      resolveBookingPoster({
        title: titleStr,
        coverImage: linkedEvent?.coverImage || ticket?.eventCoverImage,
      }),
    [titleStr, linkedEvent?.coverImage, ticket?.eventCoverImage]
  );

  const headingText =
    mode === 'day_of'
      ? 'Check-in is open'
      : mode === 'checked_in'
      ? "You're checked in"
      : 'Your ticket';

  const subtitleText =
    mode === 'day_of'
      ? `Show this at ${shortMeet}. Brightness is turned up.`
      : mode === 'checked_in'
      ? isFlashAlbumOpen
        ? 'The flash album is open for 24 hours after check-in.'
        : 'The flash album is locked after 24 hours.'
      : `Admit one, ${ticketType}. ${dateDisplay}${timeDisplay ? `, ${timeDisplay}` : ''}`;

  return (
    <View style={[styles.stageRoot, { backgroundColor: '#0C1719' }]}>
      <StatusBar barStyle="light-content" />

      <Svg
        width="100%"
        height="100%"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id="ticketStageMoody" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#2A4C52" />
            <Stop offset="50%" stopColor="#172F34" />
            <Stop offset="100%" stopColor="#0C1719" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#ticketStageMoody)" />
      </Svg>

      {/* Top Glass Bar */}
      <View style={styles.stageTopBar}>
        <TouchableOpacity
          style={[
            styles.darkCircleBtn,
            { backgroundColor: 'rgba(13,25,27,0.48)', borderColor: 'rgba(255,255,255,0.16)' },
          ]}
          onPress={onBack}
          activeOpacity={0.8}
        >
          <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.darkCircleBtn,
            { backgroundColor: 'rgba(13,25,27,0.48)', borderColor: 'rgba(255,255,255,0.16)' },
          ]}
          onPress={onOptionsPress}
          activeOpacity={0.8}
        >
          <Ionicons name="ellipsis-horizontal" size={17} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.stageBody}>
        <Text style={styles.stageHeading}>{headingText}</Text>
        <Text style={[styles.stageSubtitle, { color: 'rgba(255,255,255,0.76)' }]}>
          {subtitleText}
        </Text>

        {/* Poster-First #F5F4F0 Pass Card */}
        <View style={[styles.ticketCard, { backgroundColor: '#F5F4F0', borderRadius: 26 }]}>
          <Image
            source={posterSource}
            style={{ width: '100%', height: 320 }}
            resizeMode="cover"
          />

          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, gap: 16 }}>
            {mode === 'pre_checkin' && (
              <TouchableOpacity
                style={[styles.lockedQrBox, { width: 96, minHeight: 96, paddingVertical: 10, paddingHorizontal: 8 }]}
                onPress={onQrOrCheckInPress}
                activeOpacity={0.85}
              >
                <View style={styles.qrLockOverlay}>
                  <View style={[styles.qrLockCircle, { width: 32, height: 32, borderRadius: 16, marginBottom: 6 }]}>
                    <Ionicons name="lock-closed" size={15} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.qrLockText, { fontSize: 10.5 }]}>QR live</Text>
                  <Text style={[styles.qrLockSub, { fontSize: 9.5, marginTop: 1 }]} numberOfLines={1}>
                    {qrLiveLabel}
                  </Text>
                </View>
              </TouchableOpacity>
            )}

            {mode === 'day_of' && (
              <TouchableOpacity onPress={onQrOrCheckInPress} activeOpacity={0.88}>
                <VectorQRCode code={qrPayload} size={86} />
              </TouchableOpacity>
            )}

            {mode === 'checked_in' && (
              <View style={[styles.checkedInBox, { width: 96, minHeight: 96, padding: 10 }]}>
                <View style={[styles.checkedInWhiteCircle, { width: 30, height: 30, borderRadius: 15, marginBottom: 6 }]}>
                  <Ionicons name="checkmark" size={16} color="#111214" />
                </View>
                <Text style={[styles.checkedInText, { fontSize: 10.5 }]}>Checked in</Text>
                <Text style={[styles.checkedInTime, { fontSize: 9.5 }]}>{checkedInTimeLabel}</Text>
              </View>
            )}

            <View style={{ flex: 1, gap: 10 }}>
              <View>
                <Text style={styles.metaLabel}>Name</Text>
                <Text style={styles.metaValue} numberOfLines={1}>
                  {signerName}
                </Text>
              </View>
              <View>
                <Text style={styles.metaLabel}>{shortMeet}</Text>
                <Text style={styles.metaValue} numberOfLines={1}>
                  {meetTimeLabel || timeDisplay || 'Time TBA'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Black Add to Wallet Pill + Two Frosted Pills */}
        <TouchableOpacity
          style={{
            marginTop: 14,
            height: 50,
            borderRadius: 999,
            backgroundColor: '#0A0A0B',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.16)',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
          onPress={
            onWalletPress ||
            (() => Alert.alert('Apple / Google Wallet', `${titleStr} pass saved for offline use.`))
          }
          activeOpacity={0.86}
        >
          <Ionicons name="wallet-outline" size={16} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 14.5, fontFamily: ONBOARDING_FONTS.bold }}>
            Add to Wallet
          </Text>
        </TouchableOpacity>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <TouchableOpacity
            style={{
              flex: 1,
              height: 44,
              borderRadius: 999,
              backgroundColor: 'rgba(13,25,27,0.48)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.16)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={onOptionsPress}
            activeOpacity={0.84}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontFamily: ONBOARDING_FONTS.semibold }}>
              Ticket options
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{
              flex: 1,
              height: 44,
              borderRadius: 999,
              backgroundColor: 'rgba(13,25,27,0.48)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.16)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={onGroupPress}
            activeOpacity={0.84}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontFamily: ONBOARDING_FONTS.semibold }}>
              Your {paceName} group
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {mode === 'checked_in' && isFlashAlbumOpen && onOpenFlashAlbum && (
        <View style={styles.checkedInBottomBar}>
          <TouchableOpacity
            style={styles.flashAlbumWhitePill}
            onPress={onOpenFlashAlbum}
            activeOpacity={0.88}
          >
            <Ionicons name="images-outline" size={18} color="#090A0D" />
            <Text style={styles.flashAlbumWhiteText}>Open the flash album</Text>
          </TouchableOpacity>
        </View>
      )}
      {mode === 'checked_in' && !isFlashAlbumOpen && onOpenAlbumClosed && (
        <View style={styles.checkedInBottomBar}>
          <TouchableOpacity
            style={styles.flashAlbumWhitePill}
            onPress={onOpenAlbumClosed}
            activeOpacity={0.88}
          >
            <Ionicons name="lock-closed-outline" size={18} color="#090A0D" />
            <Text style={styles.flashAlbumWhiteText}>Flash album locked</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

export interface Screen51TicketPassProps {
  ticket?: Ticket;
  isDayOf?: boolean;
  onBack: () => void;
  onOpenOptions?: () => void;
  onPassToFriend?: () => void;
  onCancelRefund?: () => void;
  onOpenEventPage?: () => void;
  onHostScanSuccess?: () => void;
  onOpenFlashAlbum?: () => void;
  onOpenAlbumClosed?: () => void;
}

const PACE_CYCLE = ['Easy', 'Medium', 'Fast'];

export const Screen51TicketPass: React.FC<Screen51TicketPassProps> = ({
  ticket,
  isDayOf: initialIsDayOf = false,
  onBack,
  onPassToFriend,
  onCancelRefund,
  onOpenEventPage,
  onHostScanSuccess,
  onOpenFlashAlbum,
  onOpenAlbumClosed,
}) => {
  const [isDayOf, setIsDayOf] = useState<boolean>(initialIsDayOf);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [showPacePicker, setShowPacePicker] = useState(false);
  const [paceName, setPaceName] = useState<string>(ticket?.selectedLevel || 'Medium');

  const { events, tickets: liveTickets, refreshTickets, refreshNotifications } = useApp();
  const [remoteEvent, setRemoteEvent] = useState<AltEvent | undefined>(undefined);
  const [liveCheckedIn, setLiveCheckedIn] = useState<boolean>(ticket?.status === 'checked_in');

  useEffect(() => {
    if (!ticket?.id) return;
    const matched = liveTickets.find((t) => t.id === ticket.id);
    if (matched?.status === 'checked_in' && !liveCheckedIn) {
      setLiveCheckedIn(true);
      refreshNotifications?.().catch(() => {});
      Alert.alert(
        "You're checked in!",
        `Gate scan confirmed for ${matched.eventTitle || ticket.eventTitle || 'this event'}.`
      );
    }
  }, [liveTickets, ticket?.id, liveCheckedIn]);

  useEffect(() => {
    if (!ticket?.id || liveCheckedIn) return;
    const timer = setInterval(() => {
      refreshTickets?.().catch(() => {});
    }, 4000);
    return () => clearInterval(timer);
  }, [ticket?.id, liveCheckedIn]);

  useEffect(() => {
    let active = true;
    const eventId = ticket?.eventId;
    if (!eventId) {
      setRemoteEvent(undefined);
      return;
    }
    eventService
      .getEventById(eventId)
      .then((evt) => {
        if (active && evt) setRemoteEvent(evt);
      })
      .catch(() => {
        // Offline / deleted fallback uses context or ticket snapshot
      });
    return () => {
      active = false;
    };
  }, [ticket?.eventId]);

  const linkedEvent = useMemo(
    () =>
      remoteEvent ||
      (ticket?.eventId ? events.find((e) => e.id === ticket.eventId) : undefined),
    [remoteEvent, events, ticket?.eventId]
  );
  const eventTitle = linkedEvent?.title || ticket?.eventTitle || 'Event';
  const venueStr = linkedEvent?.meetingPoint || ticket?.eventLocation || 'Location TBA';
  const rawEventDate = linkedEvent?.date || ticket?.eventDate || '';
  const rawEventTime = (linkedEvent?.time || ticket?.eventTime || '').trim();

  const isQrUnlocked = useMemo(() => {
    if (isDayOf) return true;
    if (!rawEventDate && !ticket?.eventDateDisplay) return false;
    const { year, month, day } = extractDateParts(rawEventDate || ticket?.eventDateDisplay || '');
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const eventDayStart = new Date(year, month, day).getTime();
    if (todayStart >= eventDayStart) return true;
    if (rawEventTime && /\d/.test(rawEventTime)) {
      const { hours, minutes } = parseTimeParts(rawEventTime);
      const startMs = new Date(year, month, day, hours, minutes, 0, 0).getTime();
      if (!Number.isNaN(startMs) && now.getTime() >= startMs - 2 * 60 * 60 * 1000) {
        return true;
      }
    }
    return false;
  }, [isDayOf, rawEventDate, rawEventTime, ticket?.eventDateDisplay]);

  const qrUnlockInfo = useMemo(
    () => computeEventScheduleTimes(rawEventDate || ticket?.eventDateDisplay || '', rawEventTime),
    [rawEventDate, ticket?.eventDateDisplay, rawEventTime]
  );

  const closeOptionsModal = () => {
    setOptionsVisible(false);
    setShowPacePicker(false);
  };

  const handleSelectPace = (nextPace: string) => {
    setShowPacePicker(false);
    setOptionsVisible(false);
    if (nextPace.toLowerCase() === paceName.toLowerCase()) {
      return;
    }
    setPaceName(nextPace);
    if (ticket?.id) {
      ticketService.updateTicketPace(ticket.id, nextPace).catch(() => {});
    }
    Alert.alert('Pace updated', `Switched to ${nextPace}.`);
  };

  const handleCalendar = () => {
    const calendarDates = buildGoogleCalendarDates(
      linkedEvent?.date || ticket?.eventDate,
      linkedEvent?.time || ticket?.eventTime,
      linkedEvent?.duration || ticket?.duration
    );
    const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
      eventTitle
    )}&dates=${calendarDates}&location=${encodeURIComponent(venueStr)}`;
    Linking.openURL(gcal).catch(() => Alert.alert('Calendar', 'Prepared event invite.'));
    setOptionsVisible(false);
  };

  const handleDirections = () => {
    setOptionsVisible(false);
    googleMapsService.openGoogleMaps(venueStr, ticket?.eventCoordinates);
  };

  return (
    <View style={{ flex: 1 }}>
      <TicketPassStage
        mode={
          liveCheckedIn || ticket?.status === 'checked_in'
            ? 'checked_in'
            : isQrUnlocked
            ? 'day_of'
            : 'pre_checkin'
        }
        ticket={ticket}
        pace={paceName}
        onBack={onBack}
        onOptionsPress={() => setOptionsVisible(true)}
        onQrOrCheckInPress={() => {
          if (isQrUnlocked) {
            Alert.alert(
              'Show QR at Gate',
              'Ask the host or gate volunteer to scan this QR code to complete check-in.'
            );
          } else {
            Alert.alert(
              'QR Opens on Event Day',
              qrUnlockInfo.qrLiveLabel && qrUnlockInfo.qrLiveLabel !== 'Time TBA'
                ? `Your live gate entry QR unlocks at ${qrUnlockInfo.qrLiveLabel}.`
                : 'Your live gate entry QR unlocks automatically on the day of the event.'
            );
          }
        }}
        onGroupPress={onOpenEventPage}
        onOpenFlashAlbum={onOpenFlashAlbum}
        onOpenAlbumClosed={onOpenAlbumClosed}
      />

      {/* Screen 52: Ticket Options Modal */}
      <Modal
        visible={optionsVisible}
        transparent
        animationType="slide"
        onRequestClose={closeOptionsModal}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={{ flex: 1 }} onPress={closeOptionsModal} />
          <View style={styles.optionsSheet}>
            <View style={styles.dragHandle} />
            <View style={styles.optionsHeader}>
              <View style={styles.optionsHeaderLeft}>
                {showPacePicker && (
                  <TouchableOpacity
                    style={styles.sheetCloseBtn}
                    onPress={() => setShowPacePicker(false)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Back to ticket options"
                  >
                    <Ionicons name="chevron-back" size={18} color="#111214" />
                  </TouchableOpacity>
                )}
                <Text style={styles.optionsTitle}>
                  {showPacePicker ? 'Change pace group' : 'Ticket options'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.sheetCloseBtn}
                onPress={closeOptionsModal}
                activeOpacity={0.8}
              >
                <Ionicons name="close" size={18} color="#111214" />
              </TouchableOpacity>
            </View>

            {showPacePicker ? (
              <View style={styles.pacePickerList}>
                {PACE_CYCLE.map((option, idx) => {
                  const normalizedCurrent = paceName.replace(/\s+pace$/i, '').trim().toLowerCase();
                  const isSelected = normalizedCurrent === option.toLowerCase();
                  return (
                    <TouchableOpacity
                      key={option}
                      style={[styles.pacePickerCard, isSelected && styles.pacePickerCardActive]}
                      onPress={() => handleSelectPace(option)}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityLabel={`Select ${option}`}
                    >
                      <View style={styles.pacePickerLeft}>
                        <PaceBarsIcon levelIndex={idx} inverted={isSelected} size={30} />
                        <Text
                          style={[
                            styles.pacePickerLabel,
                            isSelected && styles.pacePickerLabelActive,
                          ]}
                        >
                          {option}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.pacePickerRadio,
                          isSelected && styles.pacePickerRadioActive,
                        ]}
                      >
                        {isSelected && <Ionicons name="checkmark" size={14} color="#111214" />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View style={styles.optionsMenuCard}>
                <TouchableOpacity style={styles.optionRow} onPress={handleCalendar} activeOpacity={0.75}>
                  <View style={styles.optionLeft}>
                    <Ionicons name="calendar-outline" size={18} color="#2C2C29" />
                    <Text style={styles.optionLabel}>Add to calendar</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#8E8E89" />
                </TouchableOpacity>

                <View style={styles.optionDivider} />

                <TouchableOpacity style={styles.optionRow} onPress={handleDirections} activeOpacity={0.75}>
                  <View style={styles.optionLeft}>
                    <Ionicons name="navigate-outline" size={18} color="#2C2C29" />
                    <Text style={styles.optionLabel}>Get directions</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#8E8E89" />
                </TouchableOpacity>

                <View style={styles.optionDivider} />

                <TouchableOpacity
                  style={styles.optionRow}
                  onPress={() => setShowPacePicker(true)}
                  activeOpacity={0.75}
                >
                  <View style={styles.optionLeft}>
                    <Ionicons name="people-outline" size={18} color="#2C2C29" />
                    <View>
                      <Text style={styles.optionLabel}>Change pace group</Text>
                      <Text style={styles.optionSub}>{paceName} now</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#8E8E89" />
                </TouchableOpacity>

                <View style={styles.optionDivider} />

                <TouchableOpacity
                  style={styles.optionRow}
                  onPress={() => {
                    closeOptionsModal();
                    if (onPassToFriend) onPassToFriend();
                  }}
                  activeOpacity={0.75}
                >
                  <View style={styles.optionLeft}>
                    <Ionicons name="share-outline" size={18} color="#2C2C29" />
                    <Text style={styles.optionLabel}>Pass to a friend</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#8E8E89" />
                </TouchableOpacity>

                <View style={styles.optionDivider} />

                <TouchableOpacity
                  style={styles.optionRow}
                  onPress={() => {
                    closeOptionsModal();
                    if (onCancelRefund) onCancelRefund();
                  }}
                  activeOpacity={0.75}
                >
                  <View style={styles.optionLeft}>
                    <Ionicons name="close" size={18} color="#B82E26" />
                    <View>
                      <Text style={styles.optionLabelDanger}>Cancel for a refund</Text>
                      <Text style={styles.optionSub}>Subject to event refund window</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#8E8E89" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  stageRoot: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  stageTopBar: {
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
  stageTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  walletPill: {
    height: 38,
    borderRadius: 19,
    backgroundColor: ONBOARDING_COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  walletPillText: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 13,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  stageBody: {
    flex: 1,
    paddingHorizontal: 18,
  },
  stageHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: ONBOARDING_COLORS.textPrimary,
    lineHeight: 33,
  },
  stageSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: ONBOARDING_COLORS.textSecondary,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 4,
    marginBottom: 16,
  },

  // Perforated Ticket Card
  ticketCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    overflow: 'hidden',
  },
  ticketPosterTop: {
    width: '100%',
    height: 174,
  },
  perforationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: -8,
    zIndex: 2,
  },
  notchLeft: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: ONBOARDING_COLORS.bg,
    marginLeft: -8,
  },
  dashedLine: {
    flex: 1,
    height: 1,
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#DFDDD7',
  },
  notchRight: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: ONBOARDING_COLORS.bg,
    marginRight: -8,
  },
  cardWalletPill: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F1EC',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    gap: 4,
    marginBottom: 8,
  },
  cardWalletPillText: {
    color: '#111214',
    fontSize: 12,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  ticketLowerBody: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 16,
  },
  ticketContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  lockedQrBox: {
    width: 158,
    minHeight: 178,
    borderRadius: 18,
    backgroundColor: '#F2F1EC',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 12,
    position: 'relative',
  },
  blurredQrGrid: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.12,
  },
  qrCornerBlock: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderWidth: 5,
    borderColor: '#111214',
    borderRadius: 5,
  },
  qrLockOverlay: {
    alignItems: 'center',
  },
  qrLockCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  qrLockText: {
    fontSize: 15,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    textAlign: 'center',
  },
  qrLockSub: {
    fontSize: 13.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.semibold,
    marginTop: 4,
    textAlign: 'center',
  },
  liveQrBox: {
    width: 158,
    height: 158,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkedInBox: {
    width: 158,
    minHeight: 164,
    borderRadius: 18,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  checkedInWhiteCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  checkedInText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  checkedInTime: {
    color: '#9C9CA1',
    fontSize: 11.5,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  ticketMetaCol: {
    flex: 1,
    gap: 10,
  },
  metaLabel: {
    fontSize: 11.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  metaValue: {
    fontSize: 14,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    marginTop: 1,
  },
  paceValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },

  // Bottom Context Elements
  groupEntryBar: {
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  stackAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: ONBOARDING_COLORS.surface,
    marginLeft: -8,
  },
  groupEntryText: {
    flex: 1,
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  offlineLiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingHorizontal: 4,
  },
  liveGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2DB56A',
  },
  offlineLiveText: {
    fontSize: 12.5,
    color: ONBOARDING_COLORS.textMuted,
    fontFamily: ONBOARDING_FONTS.regular,
  },
  checkedInBottomBar: {
    paddingHorizontal: 18,
    paddingBottom: 22,
  },
  flashAlbumWhitePill: {
    height: 52,
    borderRadius: 26,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  flashAlbumWhiteText: {
    color: ONBOARDING_COLORS.pillWhiteText,
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },

  // Screen 52 Options Bottom Sheet
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  optionsSheet: {
    backgroundColor: SHEET_STONE_BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 26,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#B8B8B3',
    alignSelf: 'center',
    marginBottom: 14,
  },
  optionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  optionsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  optionsTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 25,
    color: '#111214',
  },
  pacePickerList: {
    gap: 10,
  },
  pacePickerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pacePickerCardActive: {
    backgroundColor: '#111214',
  },
  pacePickerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pacePickerLabel: {
    fontSize: 15,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  pacePickerLabelActive: {
    color: '#FFFFFF',
  },
  pacePickerRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#C5C4BE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pacePickerRadioActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  sheetCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsMenuCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  optionLabel: {
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  optionLabelDanger: {
    fontSize: 14.5,
    color: '#B82E26',
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  optionSub: {
    fontSize: 12,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 1,
  },
  optionDivider: {
    height: 1,
    backgroundColor: '#EFEFEA',
    marginLeft: 46,
  },
});
