import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Share,
  Linking,
  Alert,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent } from '../../types';
import { useApp } from '../../store/AppContext';
import { googleMapsService } from '../../services/googleMapsService';
import { eventService } from '../../services/eventService';
import { openOfficialInstagram, copyTextToClipboard } from '../../services/instagramService';
import { buildDayBeforeReminderLabel, buildGoogleCalendarDates } from '../../utils/ticketQr';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import {
  PaceBucket,
  PaceProgressRow,
  WhereSheetModal,
  PastPhotosModal,
  ShareSheetModal,
  CalendarSheetModal,
  AboutRunModal,
  WhoIsGoingModal,
} from '../discovery/EventDetailsModals';
import { SHEET_STONE_BG, resolveBookingPoster } from './BookingConfirmationViews';

export interface Screen41SoldOutProps {
  event?: AltEvent;
  onBack: () => void;
  onJoinWaitlist: (queuePosition?: number) => void;
  waitingCount?: number;
}

const getInitials = (name: string): string => {
  const parts = (name || 'AC').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0] || 'AC').slice(0, 2).toUpperCase();
};

export const Screen41SoldOut: React.FC<Screen41SoldOutProps> = ({
  event,
  onBack,
  onJoinWaitlist,
  waitingCount = 0,
}) => {
  const { savedEventIds, toggleSaveEvent } = useApp();
  const isBookmarked = Boolean(event?.id && savedEventIds.includes(event.id));
  const [showWhereModal, setShowWhereModal] = useState(false);
  const [showPastModal, setShowPastModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showGoingModal, setShowGoingModal] = useState(false);
  const [liveWaitingCount, setLiveWaitingCount] = useState(waitingCount);
  const [joiningWaitlist, setJoiningWaitlist] = useState(false);
  const { user } = useApp();

  useEffect(() => {
    if (!event?.id) return;
    let active = true;
    eventService.getWaitlistStatus(event.id).then((st) => {
      if (active && typeof st.waitingCount === 'number') {
        setLiveWaitingCount(st.waitingCount);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [event?.id]);

  const handleJoinWaitlistPress = async () => {
    if (joiningWaitlist) return;
    setJoiningWaitlist(true);
    try {
      if (event?.id) {
        const res = await eventService.joinWaitlist(event.id, {
          name: user?.name,
          phone: user?.phone,
        });
        setLiveWaitingCount(res.waitingCount);
        onJoinWaitlist(res.queuePosition);
        return;
      }
    } catch {
      // fall back to waitlist view
    } finally {
      setJoiningWaitlist(false);
    }
    onJoinWaitlist();
  };

  const eventTitle = event?.title || 'Event';
  const communityName = event?.communityName || 'Crew';
  const initials = getInitials(communityName);
  const dateDisplay = event?.dateDisplay || event?.date || 'Date TBA';
  const timeDisplay = event?.time || '';
  const meetingPoint = event?.meetingPoint || event?.locationName || 'Location TBA';
  const cityLabel = event?.locationCity || '';
  const attendeeCount = typeof event?.attendeeCount === 'number' ? event.attendeeCount : 0;
  const capacity = typeof event?.capacity === 'number' ? event.capacity : 0;

  const posterSource = useMemo(() => resolveBookingPoster(event), [event]);
  const paceBuckets: PaceBucket[] = [
    { name: 'Easy', count: Math.round(attendeeCount * 0.34), maxCount: Math.max(capacity, 1) },
    { name: 'Medium', count: Math.round(attendeeCount * 0.44), maxCount: Math.max(capacity, 1) },
    { name: 'Fast', count: Math.max(0, attendeeCount - Math.round(attendeeCount * 0.34) - Math.round(attendeeCount * 0.44)), maxCount: Math.max(capacity, 1) },
  ];

  const eventSlug = eventTitle.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14) || 'event';
  const shortShareUrl = `altcrew.in/e/${eventSlug}`;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.heroArea}>
          <View style={styles.topActionBar}>
            <TouchableOpacity style={styles.heroCircleBtn} onPress={onBack} activeOpacity={0.8}>
              <Ionicons name="chevron-back" size={18} color={ONBOARDING_COLORS.textPrimary} />
            </TouchableOpacity>

            <View style={styles.topRightBtns}>
              <TouchableOpacity
                style={styles.heroCircleBtn}
                onPress={() => setShowShareModal(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="share-outline" size={17} color={ONBOARDING_COLORS.textPrimary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.heroCircleBtn}
                onPress={() => {
                  if (event) toggleSaveEvent(event).catch(() => {});
                }}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={isBookmarked ? 'Remove saved event' : 'Save event'}
              >
                <Ionicons
                  name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                  size={17}
                  color={isBookmarked ? '#5AE082' : ONBOARDING_COLORS.textPrimary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.posterFrame}>
            <Image source={posterSource} style={styles.posterImg} resizeMode="cover" />
            <View style={styles.soldOutBadgePill}>
              <Text style={styles.soldOutBadgeText}>Sold out</Text>
            </View>
          </View>
        </View>

        <View style={styles.lightCardSurface}>
          <View style={styles.sheetHandle} />

          <View style={styles.titleBlockRow}>
            <View style={styles.crewBadgeCircle}>
              <Text style={styles.crewBadgeInitials}>{initials}</Text>
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.eventTitleText} numberOfLines={2}>
                {eventTitle}
              </Text>
              <Text style={styles.eventMetaText} numberOfLines={2}>
                {communityName}. {dateDisplay}, {timeDisplay}, {meetingPoint}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.paceCard}
            onPress={() => setShowGoingModal(true)}
            activeOpacity={0.86}
          >
            <View style={styles.paceCardHeader}>
              <Text style={styles.paceCardTitle}>Who's going, by pace</Text>
              <Text style={styles.paceCardRatio}>
                {attendeeCount} of {capacity}
              </Text>
            </View>
            <View style={styles.paceRowsList}>
              {paceBuckets.map((bucket, idx) => (
                <PaceProgressRow key={bucket.name} bucket={bucket} index={idx} />
              ))}
            </View>
            <Text style={styles.paceHelperText}>
              3 first-timers. Pick your pace when you book to see names.
            </Text>
          </TouchableOpacity>

          <View style={styles.quickTilesRow}>
            <TouchableOpacity style={styles.quickTile} onPress={() => setShowWhereModal(true)} activeOpacity={0.82}>
              <Ionicons name="location-outline" size={18} color="#2C2C29" />
              <Text style={styles.quickTileLabel}>Map</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickTile} onPress={() => setShowCalendarModal(true)} activeOpacity={0.82}>
              <Ionicons name="calendar-outline" size={18} color="#2C2C29" />
              <Text style={styles.quickTileLabel}>Calendar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickTile} onPress={() => setShowPastModal(true)} activeOpacity={0.82}>
              <Ionicons name="images-outline" size={18} color="#2C2C29" />
              <Text style={styles.quickTileLabel}>Photos</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickTile} onPress={() => setShowAboutModal(true)} activeOpacity={0.82}>
              <Ionicons name="information-circle-outline" size={18} color="#2C2C29" />
              <Text style={styles.quickTileLabel}>Rules</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.waitlistCtaPill} onPress={handleJoinWaitlistPress} disabled={joiningWaitlist} activeOpacity={0.88}>
            <Text style={styles.waitlistCtaTitle}>{joiningWaitlist ? 'Joining waitlist...' : 'Join the waitlist'}</Text>
            <Text style={styles.waitlistCtaSub}>Sold out. {liveWaitingCount} people ahead of you</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <WhereSheetModal
        visible={showWhereModal}
        onClose={() => setShowWhereModal(false)}
        meetingPoint={meetingPoint}
        cityLabel={cityLabel}
        lookFor={`Meet the ${communityName} host at ${meetingPoint}`}
        parking={event?.venue?.address || 'Nearby public parking at the venue'}
        onOpenDirections={() => googleMapsService.openGoogleMaps(`${meetingPoint}, ${cityLabel}`, event?.coordinates)}
        onCopyAddress={() => copyTextToClipboard(`${meetingPoint}, ${cityLabel}`)}
      />

      <PastPhotosModal
        visible={showPastModal}
        onClose={() => setShowPastModal(false)}
        communityName={communityName}
        onShareEvent={() => {
          setShowPastModal(false);
          setShowShareModal(true);
        }}
        onSeeNextDate={() => setShowPastModal(false)}
      />

      <ShareSheetModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
        posterSource={posterSource}
        eventTitle={eventTitle}
        shortUrl={shortShareUrl}
        onWhatsApp={() => Linking.openURL(`https://wa.me/?text=${encodeURIComponent(eventTitle)}`).catch(() => {})}
        onStory={() => openOfficialInstagram()}
        onCopyLink={() => copyTextToClipboard(`https://${shortShareUrl}`)}
        onMoreShare={() => Share.share({ title: eventTitle, message: `https://${shortShareUrl}` }).catch(() => {})}
      />

      <CalendarSheetModal
        visible={showCalendarModal}
        onClose={() => setShowCalendarModal(false)}
        whenLabel={`${dateDisplay}${timeDisplay ? `, ${timeDisplay}` : ''}`}
        whereLabel={meetingPoint}
        reminderLabel={buildDayBeforeReminderLabel(event?.date)}
        onGoogleCalendar={() => {
          const calendarDates = buildGoogleCalendarDates(event?.date, event?.time, event?.duration);
          const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
            eventTitle
          )}&dates=${calendarDates}&location=${encodeURIComponent(`${meetingPoint}, ${cityLabel}`)}`;
          Linking.openURL(url).catch(() => Alert.alert('Google Calendar', `${eventTitle} prepared.`));
        }}
        onAppleCalendar={() => Alert.alert('Apple Calendar', `${eventTitle} prepared.`)}
        onDownloadIcs={() => Alert.alert('.ics File', `${eventTitle} calendar file ready.`)}
      />

      <AboutRunModal
        visible={showAboutModal}
        onClose={() => setShowAboutModal(false)}
        eventTitle={eventTitle}
        whatItIs={event?.description || 'Details will be shared by the host.'}
        whoItsFor={`Open for ${event?.activity || 'community'} participants across listed pace groups.`}
        bringText="Water bottle, valid ID, and your AltCrew ticket pass."
        refundsText={event?.refundPolicy || 'Refund rules are set by the host.'}
        ageText="16 and over. Under 18 needs a parent or guardian to sign the waiver."
      />

      <WhoIsGoingModal
        visible={showGoingModal}
        onClose={() => setShowGoingModal(false)}
        attendeeCount={attendeeCount}
        paceBuckets={paceBuckets}
        firstTimersCount={3}
        regularsCount={Math.max(0, attendeeCount - 3)}
        onGetTickets={() => {
          setShowGoingModal(false);
          onJoinWaitlist();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroArea: {
    backgroundColor: ONBOARDING_COLORS.bg,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 20,
    alignItems: 'center',
  },
  topActionBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  topRightBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  heroCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: ONBOARDING_COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  posterFrame: {
    width: 214,
    height: 214,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: ONBOARDING_COLORS.surface,
  },
  posterImg: {
    width: '100%',
    height: '100%',
  },
  soldOutBadgePill: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#111214',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  soldOutBadgeText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  lightCardSurface: {
    flex: 1,
    backgroundColor: SHEET_STONE_BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 20,
    justifyContent: 'space-between',
  },
  sheetHandle: {
    width: 34,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: '#C5C4BE',
    alignSelf: 'center',
    marginBottom: 12,
  },
  titleBlockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  crewBadgeCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crewBadgeInitials: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.extrabold,
  },
  eventTitleText: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#111214',
    lineHeight: 26,
  },
  eventMetaText: {
    fontSize: 12.5,
    lineHeight: 17,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  paceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginTop: 14,
  },
  paceCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  paceCardTitle: {
    fontSize: 13.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  paceCardRatio: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  paceRowsList: {
    gap: 9,
  },
  paceHelperText: {
    fontSize: 12,
    lineHeight: 16.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 11,
  },
  quickTilesRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  quickTile: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  quickTileLabel: {
    fontSize: 12,
    color: '#2C2C29',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  waitlistCtaPill: {
    backgroundColor: '#111214',
    borderRadius: 999,
    height: 54,
    marginTop: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waitlistCtaTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  waitlistCtaSub: {
    color: '#9C9CA1',
    fontSize: 12,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 1,
  },
});
