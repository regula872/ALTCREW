import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ImageSourcePropType,
  Share,
  Linking,
  Alert,
  StatusBar,
  Modal,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { AlbumPhoto, AltEvent, Ticket } from '../../types';
import { useApp } from '../../store/AppContext';
import { albumService } from '../../services/albumService';
import { openOfficialInstagram, copyTextToClipboard } from '../../services/instagramService';
import { resolveEventCoverSource } from '../../services/apiClient';
import {
  buildDayBeforeReminderLabel,
  buildGoogleCalendarDates,
  getLateRegistrationStatus,
} from '../../utils/ticketQr';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import {
  PaceBucket,
  ShareSheetModal,
  CalendarSheetModal,
  WhoIsGoingModal,
} from './EventDetailsModals';

const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');
const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');

interface Screen06EventDetailsProps {
  event: AltEvent;
  onBack: () => void;
  onGetTickets: () => void;
  onOpenExistingTicket?: (ticket: Ticket) => void;
  onOpenCommunity: () => void;
  onOpenShoeLocker?: () => void;
}

const resolveEventPoster = (event: AltEvent): ImageSourcePropType => {
  return resolveEventCoverSource(
    event.coverImage,
    RunnerSunriseBg,
    event.coverPageSettings?.coverTheme
  );
};

export const Screen06EventDetails: React.FC<Screen06EventDetailsProps> = ({
  event,
  onBack,
  onGetTickets,
  onOpenExistingTicket,
  onOpenCommunity,
}) => {
  const { savedEventIds, toggleSaveEvent, tickets } = useApp();
  const isBookmarked = Boolean(event?.id && savedEventIds.includes(event.id));

  const existingEventTickets = useMemo(
    () =>
      tickets.filter(
        (t) =>
          t.eventId === event.id &&
          (t.status as string) !== 'cancelled' &&
          t.status !== 'past'
      ),
    [tickets, event.id]
  );
  const existingTicket = existingEventTickets[0];
  const existingBookedSeats = useMemo(
    () => existingEventTickets.reduce((sum, t) => sum + Math.max(1, Number(t.quantity || t.seats) || 1), 0),
    [existingEventTickets]
  );

  const [showShareModal, setShowShareModal] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showGoingModal, setShowGoingModal] = useState(false);
  const [albumPhotos, setAlbumPhotos] = useState<AlbumPhoto[]>([]);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [photoViewerVisible, setPhotoViewerVisible] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const lateReg = useMemo(
    () => getLateRegistrationStatus(event, nowMs),
    [event, nowMs]
  );

  useEffect(() => {
    if (lateReg.isRegistrationClosed) return;
    const intervalMs =
      lateReg.isLateRegistrationOpen && lateReg.secondsLeft > 0 && lateReg.secondsLeft <= 60
        ? 1000
        : 15000;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, intervalMs);
    return () => clearInterval(timer);
  }, [lateReg.isLateRegistrationOpen, lateReg.isRegistrationClosed, lateReg.secondsLeft]);

  useEffect(() => {
    if (!event?.id) return;
    albumService
      .getPhotos(event.id)
      .then((list) => {
        if (Array.isArray(list)) setAlbumPhotos(list);
      })
      .catch(() => {});
  }, [event?.id]);

  const eventTitle = event.title || 'Event';
  const communityName = event.communityName || 'Crew';
  const dateDisplay = event.dateDisplay || event.date || 'Date TBA';
  const timeDisplay = event.time || 'Time TBA';
  const meetingPoint = event.meetingPoint || event.locationName || event.venue?.name || 'Location TBA';
  const cityLabel = event.locationCity || '';
  const distanceLabel =
    typeof event.distanceKm === 'number' && event.distanceKm > 0
      ? `${event.distanceKm.toFixed(1)} km away`
      : cityLabel || 'Nearby';

  const attendeeCount = typeof event.attendeeCount === 'number' ? event.attendeeCount : 0;
  const capacity = typeof event.capacity === 'number' ? event.capacity : 0;
  const spotsLeft = Math.max(0, capacity - Math.max(attendeeCount, existingBookedSeats));

  const rawPrice =
    event.isPaidEvent === false
      ? 0
      : event.eventPrice ?? event.ticketTypes?.[0]?.price ?? 0;
  const priceHeadline = rawPrice <= 0 ? 'Free' : `₹${rawPrice}`;

  const posterSource = useMemo(() => resolveEventPoster(event), [event]);

  const paceStats = useMemo(() => {
    const attendees = Array.isArray(event.attendees) ? event.attendees : [];
    let chill = 0;
    let steady = 0;
    let push = 0;
    for (const a of attendees) {
      const tier = (a.ticketTier || '').toLowerCase();
      if (tier.includes('easy') || tier.includes('chill')) chill++;
      else if (tier.includes('fast') || tier.includes('push')) push++;
      else steady++;
    }
    return { chill, steady, push };
  }, [event.attendees]);

  const paceBuckets: PaceBucket[] = useMemo(() => {
    const maxCount = Math.max(10, paceStats.chill, paceStats.steady, paceStats.push);
    return [
      { name: 'Chill', count: paceStats.chill, maxCount },
      { name: 'Steady', count: paceStats.steady, maxCount },
      { name: 'Push', count: paceStats.push, maxCount },
    ];
  }, [paceStats]);

  const galleryItems: Array<{ id: string; source: ImageSourcePropType; caption: string }> = useMemo(() => {
    if (albumPhotos.length > 0) {
      return albumPhotos.map((p, i) => ({
        id: p.id || `ap_${i}`,
        source: { uri: p.uri },
        caption: p.uploaderName ? `Shared by ${p.uploaderName}` : `${communityName} session`,
      }));
    }
    return [
      { id: 'def_1', source: posterSource, caption: `${eventTitle} · ${communityName}` },
      { id: 'def_2', source: DiscoverPoster1, caption: `${communityName} warmup` },
      { id: 'def_3', source: DiscoverPoster2, caption: `Last session finish` },
    ];
  }, [albumPhotos, posterSource, eventTitle, communityName]);

  const eventSlug =
    eventTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 14) || 'event';
  const shortShareUrl = `altcrew.in/e/${eventSlug}`;
  const fullShareUrl = `https://${shortShareUrl}`;
  const whenCalendarText = `${dateDisplay}${timeDisplay && timeDisplay !== 'Time TBA' ? `, ${timeDisplay}` : ''}`;

  const handleOpenDirections = () => {
    const dest = event.coordinates
      ? `${event.coordinates.latitude},${event.coordinates.longitude}`
      : encodeURIComponent(`${meetingPoint}, ${cityLabel}`);
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${dest}`).catch(() =>
      Alert.alert('Directions', 'Could not open Google Maps.')
    );
  };

  const handleGoogleCalendar = () => {
    const calendarDates = buildGoogleCalendarDates(event.date, event.time, event.duration);
    const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
      eventTitle
    )}&dates=${calendarDates}&details=${encodeURIComponent(
      `${communityName} — ${event.description || ''}`
    )}&location=${encodeURIComponent(`${meetingPoint}, ${cityLabel}`)}`;
    Linking.openURL(gcalUrl).catch(() =>
      Alert.alert('Google Calendar', 'Unable to open browser calendar link.')
    );
  };

  return (
    <View style={styles.screenRoot}>
      <StatusBar barStyle="light-content" />

      {/* Moody Teal-Slate SVG Gradient Background */}
      <Svg
        width="100%"
        height="100%"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id="eventDetailMoody" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#2A4C52" />
            <Stop offset="50%" stopColor="#1B3439" />
            <Stop offset="100%" stopColor="#0D191B" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#eventDetailMoody)" />
      </Svg>

      {/* Floating Glass Top Bar */}
      <SafeAreaView>
        <View style={styles.topActionBar}>
          <TouchableOpacity style={styles.glassCircleBtn} onPress={onBack} activeOpacity={0.8}>
            <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.topRightBtns}>
            <TouchableOpacity
              style={styles.glassCircleBtn}
              onPress={() => setShowShareModal(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="share-outline" size={17} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.glassCircleBtn}
              onPress={() => toggleSaveEvent(event).catch(() => {})}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
                size={17}
                color={isBookmarked ? '#6EE7B7' : '#FFFFFF'}
              />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Centered Hero Event Poster */}
        <View style={styles.posterFrame}>
          <Image source={posterSource} style={styles.posterImage} resizeMode="cover" />
        </View>

        <Text style={styles.eventTitleText}>{eventTitle}</Text>

        <TouchableOpacity
          onPress={onOpenCommunity}
          activeOpacity={0.82}
          style={styles.crewPill}
        >
          <Text style={styles.crewPillText}>{communityName} ›</Text>
        </TouchableOpacity>

        {/* 2-column Date/Time and Location/Distance Grid */}
        <View style={styles.metaGrid}>
          <View style={styles.metaCol}>
            <Text style={styles.metaEyebrow}>When</Text>
            <Text style={styles.metaMain}>{dateDisplay}</Text>
            <Text style={styles.metaSub}>{timeDisplay}</Text>
          </View>

          <View style={styles.metaDivider} />

          <View style={styles.metaCol}>
            <Text style={styles.metaEyebrow}>Where</Text>
            <Text style={styles.metaMain} numberOfLines={1}>
              {meetingPoint}
            </Text>
            <Text style={styles.metaSub}>{distanceLabel}</Text>
          </View>
        </View>

        {lateReg.isLateRegistrationOpen && (
          <View style={styles.lateRegBanner}>
            <Ionicons name="time-outline" size={16} color="#FDE68A" />
            <Text style={styles.lateRegBannerText}>
              {lateReg.secondsLeft <= 60
                ? `Started · Late entry open (${lateReg.secondsLeft}s left)`
                : `Started · Late entry open (${lateReg.lateRegistrationMinutesLeft} min left)`}
            </Text>
          </View>
        )}

        {lateReg.isRegistrationClosed && !existingTicket && (
          <View style={styles.closedRegBanner}>
            <Ionicons name="lock-closed-outline" size={15} color="#FCA5A5" />
            <Text style={styles.closedRegBannerText}>
              {event.status === 'cancelled'
                ? 'This event has been cancelled'
                : 'Registration closed 20 minutes after start'}
            </Text>
          </View>
        )}

        {/* Add to calendar + Directions Frosted Pills */}
        <View style={styles.actionPillsRow}>
          <TouchableOpacity
            onPress={() => setShowCalendarModal(true)}
            activeOpacity={0.84}
            style={styles.frostedPill}
          >
            <Ionicons name="calendar-outline" size={16} color="#FFFFFF" />
            <Text style={styles.frostedPillText}>Add to calendar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleOpenDirections}
            activeOpacity={0.84}
            style={styles.frostedPill}
          >
            <Ionicons name="navigate-outline" size={16} color="#FFFFFF" />
            <Text style={styles.frostedPillText}>Directions</Text>
          </TouchableOpacity>
        </View>

        {/* Going Section */}
        <TouchableOpacity
          onPress={() => setShowGoingModal(true)}
          activeOpacity={0.85}
          style={styles.goingSection}
        >
          <View style={styles.goingHeaderRow}>
            <Text style={styles.goingTitle}>{attendeeCount} going</Text>
            <Text style={styles.goingSpots}>
              {capacity > 0 ? `${spotsLeft} spots left` : 'Spots open'}
            </Text>
          </View>

          <View style={styles.paceBadgesRow}>
            <View style={styles.paceBadge}>
              <Text style={styles.paceBadgeText}>Chill · {paceStats.chill}</Text>
            </View>
            <View style={styles.paceBadge}>
              <Text style={styles.paceBadgeText}>Steady · {paceStats.steady}</Text>
            </View>
            <View style={styles.paceBadge}>
              <Text style={styles.paceBadgeText}>Push · {paceStats.push}</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* How the morning goes — Vertical Schedule Timeline (real event agenda only) */}
        {Array.isArray(event.agenda) && event.agenda.length > 0 && (
          <View style={styles.timelineSection}>
            <Text style={styles.sectionTitle}>How the morning goes</Text>
            <View style={styles.timelineList}>
              {event.agenda.map((step, idx, arr) => {
                const isLast = idx === arr.length - 1;
                return (
                  <View key={`${step.time}-${idx}`} style={styles.timelineRow}>
                    <Text style={styles.timelineTime} numberOfLines={2}>
                      {step.time}
                    </Text>
                    <View style={styles.timelineAxis}>
                      <View style={styles.timelineDot} />
                      {!isLast && <View style={styles.timelineLine} />}
                    </View>
                    <View style={styles.timelineBody}>
                      <Text style={styles.timelineTitle}>{step.title}</Text>
                      {Boolean(step.description) && (
                        <Text style={styles.timelineDesc}>{step.description}</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Last Time Photo Carousel */}
        <View style={styles.lastTimeSection}>
          <View style={styles.lastTimeHeader}>
            <Text style={styles.sectionTitle}>Last time</Text>
            <TouchableOpacity
              onPress={() => setPhotoViewerVisible(true)}
              activeOpacity={0.75}
            >
              <Text style={styles.allPhotosLink}>All {galleryItems.length} ›</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.galleryRow}
          >
            {galleryItems.map((item, idx) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.9}
                onPress={() => {
                  setActivePhotoIndex(idx);
                  setPhotoViewerVisible(true);
                }}
                style={styles.galleryCard}
              >
                <Image source={item.source} style={styles.galleryImg} resizeMode="cover" />
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Synced Thumbnail Strip */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbStrip}
          >
            {galleryItems.map((item, idx) => {
              const active = idx === activePhotoIndex;
              return (
                <TouchableOpacity
                  key={`thumb-${item.id}`}
                  onPress={() => {
                    setActivePhotoIndex(idx);
                    setPhotoViewerVisible(true);
                  }}
                  style={[styles.thumbItem, active && styles.thumbItemActive]}
                >
                  <Image source={item.source} style={styles.thumbImg} resizeMode="cover" />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </ScrollView>

      {/* Sticky Bottom Footer */}
      <View style={styles.stickyFooter}>
        <View>
          <Text style={styles.footerPrice}>{priceHeadline}</Text>
          <Text style={styles.footerSub}>
            {capacity > 0 ? `All in. ${spotsLeft} spots left` : 'All in. Spots open'}
          </Text>
        </View>

        {(() => {
          const hasSpotsRemaining = capacity <= 0 || spotsLeft > 0;
          const showViewTicket = Boolean(existingTicket && (!hasSpotsRemaining || lateReg.isRegistrationClosed));
          const isDisabled = !showViewTicket && lateReg.isRegistrationClosed;
          return (
            <TouchableOpacity
              style={[styles.getTicketBtn, isDisabled && styles.getTicketBtnDisabled]}
              activeOpacity={isDisabled ? 1 : 0.88}
              disabled={isDisabled}
              onPress={() => {
                if (showViewTicket && existingTicket && onOpenExistingTicket) {
                  onOpenExistingTicket(existingTicket);
                } else if (!lateReg.isRegistrationClosed) {
                  onGetTickets();
                }
              }}
            >
              <Text style={[styles.getTicketBtnText, isDisabled && styles.getTicketBtnTextDisabled]}>
                {showViewTicket
                  ? 'View ticket'
                  : lateReg.isRegistrationClosed
                  ? 'Registration closed'
                  : 'Get ticket'}
              </Text>
            </TouchableOpacity>
          );
        })()}
      </View>

      {/* Full-Screen Photo Viewer Modal */}
      <Modal
        visible={photoViewerVisible}
        transparent={false}
        animationType="fade"
        onRequestClose={() => setPhotoViewerVisible(false)}
      >
        <SafeAreaView style={styles.viewerRoot}>
          <View style={styles.viewerTopBar}>
            <Text style={styles.viewerCount}>
              {activePhotoIndex + 1} of {galleryItems.length}
            </Text>
            <TouchableOpacity
              onPress={() => setPhotoViewerVisible(false)}
              style={styles.glassCircleBtn}
            >
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.viewerStage}>
            <Image
              source={galleryItems[activePhotoIndex]?.source || posterSource}
              style={styles.viewerImg}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.viewerCaption}>
            {galleryItems[activePhotoIndex]?.caption || ''}
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.viewerThumbs}
          >
            {galleryItems.map((item, idx) => (
              <TouchableOpacity
                key={`v-${item.id}`}
                onPress={() => setActivePhotoIndex(idx)}
                style={[styles.thumbItem, idx === activePhotoIndex && styles.thumbItemActive]}
              >
                <Image source={item.source} style={styles.thumbImg} resizeMode="cover" />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <ShareSheetModal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
        posterSource={posterSource}
        eventTitle={eventTitle}
        shortUrl={shortShareUrl}
        onWhatsApp={() => {
          const text = `Join me for ${eventTitle}: ${fullShareUrl}`;
          Linking.openURL(`https://wa.me/?text=${encodeURIComponent(text)}`).catch(() => {});
        }}
        onStory={() => openOfficialInstagram()}
        onCopyLink={() => copyTextToClipboard(fullShareUrl)}
        onMoreShare={() =>
          Share.share({ title: eventTitle, message: `${eventTitle} — ${fullShareUrl}` }).catch(
            () => {}
          )
        }
      />

      <CalendarSheetModal
        visible={showCalendarModal}
        onClose={() => setShowCalendarModal(false)}
        whenLabel={whenCalendarText}
        whereLabel={meetingPoint}
        reminderLabel={buildDayBeforeReminderLabel(event.date)}
        onGoogleCalendar={handleGoogleCalendar}
        onAppleCalendar={() => setShowCalendarModal(false)}
        onDownloadIcs={() => setShowCalendarModal(false)}
      />

      <WhoIsGoingModal
        visible={showGoingModal}
        onClose={() => setShowGoingModal(false)}
        attendeeCount={attendeeCount}
        paceBuckets={paceBuckets}
        firstTimersCount={Math.round(attendeeCount * 0.17)}
        regularsCount={Math.max(0, attendeeCount - Math.round(attendeeCount * 0.17))}
        onGetTickets={() => {
          setShowGoingModal(false);
          onGetTickets();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: '#0D191B',
  },
  flexOne: {
    flex: 1,
  },
  topActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 8,
  },
  topRightBtns: {
    flexDirection: 'row',
    gap: 10,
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 110,
    alignItems: 'center',
  },
  posterFrame: {
    width: 230,
    height: 280,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#132225',
    marginBottom: 18,
  },
  posterImage: {
    width: '100%',
    height: '100%',
  },
  eventTitleText: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    lineHeight: 32,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 10,
  },
  crewPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 18,
  },
  crewPillText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  metaGrid: {
    width: '100%',
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  metaCol: {
    flex: 1,
  },
  metaDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    marginHorizontal: 14,
  },
  metaEyebrow: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 11.5,
    color: 'rgba(255, 255, 255, 0.65)',
    marginBottom: 4,
  },
  metaMain: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  metaSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.78)',
    marginTop: 2,
  },
  actionPillsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  frostedPill: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  frostedPillText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  goingSection: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 18,
    padding: 16,
    marginBottom: 22,
  },
  goingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  goingTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 19,
    color: '#FFFFFF',
  },
  goingSpots: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 12.5,
    color: '#6EE7B7',
  },
  paceBadgesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  paceBadge: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 999,
    paddingVertical: 8,
    alignItems: 'center',
  },
  paceBadgeText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  timelineSection: {
    width: '100%',
    marginBottom: 24,
  },
  timelineList: {
    marginTop: 12,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 54,
  },
  timelineTime: {
    width: 68,
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.78)',
    paddingTop: 1,
  },
  timelineAxis: {
    width: 22,
    alignItems: 'center',
  },
  timelineDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#FFFFFF',
    marginTop: 5,
  },
  timelineLine: {
    width: 1.5,
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginVertical: 4,
  },
  timelineBody: {
    flex: 1,
    paddingLeft: 8,
    paddingBottom: 16,
  },
  timelineTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  timelineDesc: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    lineHeight: 17.5,
    color: 'rgba(255, 255, 255, 0.68)',
    marginTop: 2,
  },
  lastTimeSection: {
    width: '100%',
  },
  lastTimeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 19,
    color: '#FFFFFF',
  },
  allPhotosLink: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  galleryRow: {
    gap: 10,
  },
  galleryCard: {
    width: 170,
    height: 190,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#132225',
  },
  galleryImg: {
    width: '100%',
    height: '100%',
  },
  thumbStrip: {
    gap: 8,
    marginTop: 10,
  },
  thumbItem: {
    width: 44,
    height: 44,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbItemActive: {
    borderColor: '#FFFFFF',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(13, 25, 27, 0.96)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerPrice: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
  },
  footerSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.72)',
  },
  getTicketBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  getTicketBtnDisabled: {
    backgroundColor: '#2A2D34',
  },
  getTicketBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#0A0A0B',
  },
  getTicketBtnTextDisabled: {
    color: '#8E929B',
  },
  lateRegBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.35)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
  },
  lateRegBannerText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#FDE68A',
  },
  closedRegBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(252, 165, 165, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
  },
  closedRegBannerText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#FCA5A5',
  },
  viewerRoot: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'space-between',
  },
  viewerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  viewerCount: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  viewerStage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  viewerImg: {
    width: '100%',
    height: '100%',
  },
  viewerCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: '#B8BBC4',
    textAlign: 'center',
    marginBottom: 10,
  },
  viewerThumbs: {
    paddingHorizontal: 20,
    paddingBottom: 22,
    gap: 8,
  },
});
