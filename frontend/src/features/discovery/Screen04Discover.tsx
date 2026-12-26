import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Image,
  RefreshControl,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent, Community } from '../../types';
import { useApp } from '../../store/AppContext';
import { communityService } from '../../services/communityService';
import { resolveEventCoverSource, resolveMediaUrl } from '../../services/apiClient';
import { extractDateParts, parseEventEndDateTime } from '../../utils/ticketQr';
import { LocationSelectorModal } from '../../components/common/LocationSelectorModal';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import {
  FiltersSheetModal,
  DiscoverFiltersState,
  DEFAULT_DISCOVER_FILTERS,
  MAX_DISCOVER_DISTANCE_KM,
  applyDiscoverFilters,
  countActiveFilters,
} from './FiltersSheetModal';

const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');
const DefaultCrewImg = require('../../../assets/discover_poster_2.jpg');

interface Screen04DiscoverProps {
  userActivities?: string[];
  highlightEventId?: string;
  onSelectEvent: (event: AltEvent) => void;
  onOpenSearch: () => void;
  onOpenTickets: () => void;
  onOpenCrews: () => void;
  onOpenProfile: () => void;
  onOpenNotifications?: () => void;
  onOpenSaved?: () => void;
  onOpenHostMode?: () => void;
}

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const formatEventPrice = (ev: Partial<AltEvent>): string => {
  const raw =
    ev.eventPrice !== undefined && ev.eventPrice !== null
      ? ev.eventPrice
      : ev.ticketTypes?.[0]?.price;
  const price = Number(raw);
  if (ev.isPaidEvent === false && (!Number.isFinite(price) || price <= 0)) return 'Free';
  if (!Number.isFinite(price) || price <= 0) return 'Free';
  return `₹${price}`;
};

const isEventExpired = (evt: AltEvent): boolean => {
  if (evt.status === 'cancelled' || evt.status === 'completed') return true;
  const dateStr = (evt.date || evt.dateDisplay || '').trim();
  if (!dateStr || !/\d/.test(dateStr)) return false;
  return Date.now() > parseEventEndDateTime(dateStr, evt.time, evt.duration).getTime();
};

const toIsoKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const getPosterSource = (ev: AltEvent & { localPoster?: any }) => {
  return resolveEventCoverSource(
    ev.coverImage,
    ev.localPoster || RunnerSunriseBg,
    ev.coverPageSettings?.coverTheme
  );
};

export const Screen04Discover: React.FC<Screen04DiscoverProps> = ({
  highlightEventId,
  onSelectEvent,
  onOpenSearch,
  onOpenCrews,
  onOpenNotifications,
  onOpenHostMode,
}) => {
  const { width } = useWindowDimensions();
  const {
    user,
    events,
    refreshEvents,
    unreadNotifCount,
    userLocation,
    setUserLocation,
    savedEventIds,
    toggleSaveEvent,
    updateProfile,
  } = useApp();

  const [refreshing, setRefreshing] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [notifyNewEvents, setNotifyNewEvents] = useState(false);

  const initialRadius =
    typeof user?.preferredRadiusKm === 'number' && user.preferredRadiusKm > 0
      ? user.preferredRadiusKm
      : DEFAULT_DISCOVER_FILTERS.distanceKm;

  const [filters, setFilters] = useState<DiscoverFiltersState>({
    ...DEFAULT_DISCOVER_FILTERS,
    distanceKm: initialRadius,
  });

  const [selectedDayKey, setSelectedDayKey] = useState<string>(() => toIsoKey(new Date()));
  const [activeCarouselIdx, setActiveCarouselIdx] = useState(0);
  const carouselRef = useRef<any>(null);

  const loadCommunities = async () => {
    try {
      const list = await communityService.getCommunities();
      setCommunities(list);
    } catch {
      // ignore offline community lookup errors
    }
  };

  useEffect(() => {
    refreshEvents?.();
    loadCommunities();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshEvents?.(), loadCommunities()]);
    setRefreshing(false);
  };

  const combinedEvents = useMemo<(AltEvent & { localPoster?: any })[]>(
    () => events.filter((evt) => !isEventExpired(evt)),
    [events]
  );

  const activeFilterCount = useMemo(() => countActiveFilters(filters), [filters]);

  const filteredEvents = useMemo(
    () => applyDiscoverFilters(combinedEvents, filters, 'All', userLocation),
    [combinedEvents, filters, userLocation]
  );

  const orderedEvents = useMemo(() => {
    const list = filteredEvents;
    if (highlightEventId && list.length > 0) {
      const idx = list.findIndex((e) => e.id === highlightEventId);
      if (idx > 0) {
        return [list[idx], ...list.slice(0, idx), ...list.slice(idx + 1)];
      }
    }
    return list;
  }, [filteredEvents, highlightEventId]);

  const eventDateKeys = useMemo(() => {
    const set = new Set<string>();
    for (const evt of orderedEvents) {
      const { year, month, day } = extractDateParts(evt.date || evt.dateDisplay || '');
      set.add(toIsoKey(new Date(year, month, day)));
    }
    return set;
  }, [orderedEvents]);

  const calendarDays = useMemo(() => {
    const list: Array<{ key: string; dayLabel: string; dateNum: number; hasEvents: boolean }> = [];
    const base = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      const key = toIsoKey(d);
      list.push({
        key,
        dayLabel: SHORT_DAYS[d.getDay()],
        dateNum: d.getDate(),
        hasEvents: eventDateKeys.has(key),
      });
    }
    return list;
  }, [eventDateKeys]);

  const cardWidth = Math.min(340, Math.max(270, width - 48));
  const cardGap = 12;
  const snapInterval = cardWidth + cardGap;

  const handleSelectDay = (dayKey: string) => {
    setSelectedDayKey(dayKey);
    const matchIdx = orderedEvents.findIndex((evt) => {
      const { year, month, day } = extractDateParts(evt.date || evt.dateDisplay || '');
      return toIsoKey(new Date(year, month, day)) === dayKey;
    });
    if (matchIdx >= 0) {
      setActiveCarouselIdx(matchIdx);
      carouselRef.current?.scrollTo({ x: matchIdx * snapInterval, animated: true });
    }
  };

  const handleCarouselScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const nextIdx = Math.max(0, Math.min(orderedEvents.length, Math.round(offsetX / snapInterval)));
    setActiveCarouselIdx(nextIdx);
  };

  const activeEvent =
    activeCarouselIdx < orderedEvents.length
      ? orderedEvents[activeCarouselIdx]
      : orderedEvents[0];

  const computePaceCounts = (evt?: AltEvent) => {
    const attendees = Array.isArray(evt?.attendees) ? evt.attendees : [];
    let chill = 0;
    let steady = 0;
    let push = 0;
    for (const a of attendees) {
      const tier = (a.ticketTier || '').toLowerCase();
      if (tier.includes('easy') || tier.includes('chill')) chill++;
      else if (tier.includes('fast') || tier.includes('push')) push++;
      else steady++;
    }
    return { chill, steady, push, total: evt?.attendeeCount || attendees.length || 0 };
  };

  const handleToggleFollowCrew = async (crewId: string) => {
    setCommunities((prev) =>
      prev.map((c) =>
        c.id === crewId
          ? {
              ...c,
              isJoined: !c.isJoined,
              memberCount: c.isJoined ? Math.max(0, c.memberCount - 1) : c.memberCount + 1,
            }
          : c
      )
    );
    try {
      const updated = await communityService.toggleJoinCommunity(crewId);
      if (updated) {
        setCommunities((prev) => prev.map((c) => (c.id === crewId ? updated : c)));
      }
    } catch {
      // handled optimistically
    }
  };

  const locationLabel = userLocation?.neighborhood || userLocation?.city || 'Your area';
  const radiusLabel =
    filters.distanceKm >= MAX_DISCOVER_DISTANCE_KM
      ? `${locationLabel}`
      : `${locationLabel}, ${filters.distanceKm} km`;

  const paceStats = computePaceCounts(activeEvent);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={() => setShowLocationModal(true)}
            activeOpacity={0.8}
            style={styles.locationPill}
          >
            <Ionicons name="location-outline" size={14} color="#FFFFFF" />
            <Text style={styles.locationPillText} numberOfLines={1}>
              {radiusLabel}
            </Text>
            <Ionicons name="chevron-down" size={13} color="#8E929B" />
          </TouchableOpacity>

          <View style={styles.topRightIcons}>
            <TouchableOpacity
              onPress={onOpenSearch}
              activeOpacity={0.82}
              style={styles.iconCircle}
              accessibilityRole="button"
              accessibilityLabel="Search events"
            >
              <Ionicons name="search" size={18} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowFiltersModal(true)}
              activeOpacity={0.82}
              style={styles.iconCircle}
              accessibilityRole="button"
              accessibilityLabel="Filter events"
            >
              <Ionicons name="options-outline" size={18} color="#FFFFFF" />
              {activeFilterCount > 0 && <View style={styles.activeDot} />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onOpenNotifications}
              activeOpacity={0.82}
              style={styles.iconCircle}
              accessibilityRole="button"
              accessibilityLabel="Notifications"
            >
              <Ionicons name="notifications-outline" size={18} color="#FFFFFF" />
              {unreadNotifCount > 0 && <View style={styles.activeDot} />}
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#FFFFFF" />
          }
        >
          {/* Horizontal 7-day Calendar Strip */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.calendarRow}
          >
            {calendarDays.map((d) => {
              const active = selectedDayKey === d.key;
              return (
                <TouchableOpacity
                  key={d.key}
                  onPress={() => handleSelectDay(d.key)}
                  activeOpacity={0.82}
                  style={[styles.dayPill, active && styles.dayPillActive]}
                >
                  <Text style={[styles.dayLabel, active && styles.dayLabelActive]}>
                    {d.dayLabel}
                  </Text>
                  <Text style={[styles.dayNum, active && styles.dayNumActive]}>
                    {d.dateNum}
                  </Text>
                  {d.hasEvents ? (
                    <View style={[styles.dayEventDot, active && styles.dayEventDotActive]} />
                  ) : (
                    <View style={styles.dayEventDotSpacer} />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Large Horizontally Swipeable Poster Carousel */}
          <ScrollView
            ref={carouselRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={snapInterval}
            snapToAlignment="start"
            contentContainerStyle={styles.carouselContent}
            onMomentumScrollEnd={handleCarouselScrollEnd}
            onScrollEndDrag={handleCarouselScrollEnd}
          >
            {orderedEvents.map((evt) => {
              const isSaved = savedEventIds.includes(evt.id);
              return (
                <TouchableOpacity
                  key={evt.id}
                  activeOpacity={0.92}
                  onPress={() => onSelectEvent(evt)}
                  style={[styles.posterCard, { width: cardWidth }]}
                >
                  <Image
                    source={getPosterSource(evt)}
                    style={styles.posterImg}
                    resizeMode="cover"
                  />
                  <TouchableOpacity
                    style={styles.bookmarkBtn}
                    activeOpacity={0.85}
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      toggleSaveEvent(evt).catch(() => {});
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={isSaved ? 'Remove bookmark' : 'Bookmark event'}
                  >
                    <Ionicons
                      name={isSaved ? 'bookmark' : 'bookmark-outline'}
                      size={18}
                      color={isSaved ? '#6EE7B7' : '#FFFFFF'}
                    />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}

            {/* End Card: Hear first when a new one goes up */}
            <View style={[styles.endNotifyCard, { width: cardWidth }]}>
              <Ionicons name="notifications-outline" size={28} color="#FFFFFF" />
              <Text style={styles.endNotifyTitle}>Hear first when a new one goes up</Text>
              <Text style={styles.endNotifySub}>
                We&apos;ll ping you as soon as crews near {locationLabel} post a new session.
              </Text>
              <TouchableOpacity
                onPress={() => setNotifyNewEvents((v) => !v)}
                activeOpacity={0.85}
                style={[styles.tellYouBtn, notifyNewEvents && styles.tellYouBtnActive]}
              >
                <Text
                  style={[styles.tellYouText, notifyNewEvents && styles.tellYouTextActive]}
                >
                  {notifyNewEvents ? '✓ Alerts on' : "We'll tell you"}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Active Event Metadata Block */}
          {activeEvent && (
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => onSelectEvent(activeEvent)}
              style={styles.activeMetaBlock}
            >
              <View style={styles.activeMetaTop}>
                <View style={styles.activeMetaTextCol}>
                  <Text style={styles.activeTitle} numberOfLines={2}>
                    {activeEvent.title}
                  </Text>
                  <Text style={styles.activeSub} numberOfLines={1}>
                    {[
                      activeEvent.dateDisplay || activeEvent.date,
                      activeEvent.time,
                      activeEvent.meetingPoint,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>

                <View style={styles.pricePill}>
                  <Text style={styles.pricePillText}>{formatEventPrice(activeEvent)}</Text>
                  <Ionicons name="chevron-forward" size={14} color="#0A0A0B" />
                </View>
              </View>

              <View style={styles.paceSummaryRow}>
                <Text style={styles.paceBreakdownText}>
                  Chill {paceStats.chill} · Steady {paceStats.steady} · Push {paceStats.push}
                </Text>
                <Text style={styles.seeAllText}>See all {paceStats.total} ›</Text>
              </View>
            </TouchableOpacity>
          )}

          {/* Good for a first time */}
          {orderedEvents.length > 0 && (
            <View style={styles.sectionWrap}>
              <Text style={styles.sectionHeading}>Good for a first time</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.firstTimeRow}
              >
                {orderedEvents.slice(0, 6).map((evt) => {
                  const firstTimers = Math.max(1, Math.round((evt.attendeeCount || 12) * 0.25));
                  return (
                    <TouchableOpacity
                      key={`ft-${evt.id}`}
                      activeOpacity={0.9}
                      onPress={() => onSelectEvent(evt)}
                      style={styles.firstTimeCard}
                    >
                      <View style={styles.firstTimeLeft}>
                        <Text style={styles.firstTimersCount}>{firstTimers} first-timers</Text>
                        <Text style={styles.firstTimeTitle} numberOfLines={2}>
                          {evt.title}
                        </Text>
                        <Text style={styles.firstTimeDate} numberOfLines={1}>
                          {evt.dateDisplay || evt.date}
                        </Text>
                      </View>
                      <Image
                        source={getPosterSource(evt)}
                        style={styles.firstTimeThumb}
                        resizeMode="cover"
                      />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Crews near you */}
          {communities.length > 0 && (
            <View style={styles.sectionWrap}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionHeading}>Crews near you</Text>
                <TouchableOpacity onPress={onOpenCrews} activeOpacity={0.75}>
                  <Text style={styles.seeAllLink}>See all</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.crewsRow}
              >
                {communities.map((comm) => {
                  const coverUri = resolveMediaUrl(comm.coverUrl || comm.logoUrl);
                  const nextEvt = orderedEvents.find((e) => e.communityId === comm.id);
                  return (
                    <View key={comm.id} style={styles.crewCard}>
                      <Image
                        source={coverUri ? { uri: coverUri } : DefaultCrewImg}
                        style={styles.crewPhoto}
                        resizeMode="cover"
                      />
                      <Text style={styles.crewName} numberOfLines={1}>
                        {comm.name}
                      </Text>
                      <Text style={styles.crewNextLabel} numberOfLines={1}>
                        {nextEvt
                          ? `Next: ${nextEvt.dateDisplay || nextEvt.date}`
                          : `${comm.memberCount || 0} members`}
                      </Text>
                      <TouchableOpacity
                        onPress={() => void handleToggleFollowCrew(comm.id)}
                        activeOpacity={0.85}
                        style={[
                          styles.followBtn,
                          comm.isJoined && styles.followingBtn,
                        ]}
                      >
                        <Text
                          style={[
                            styles.followBtnText,
                            comm.isJoined && styles.followingBtnText,
                          ]}
                        >
                          {comm.isJoined ? '✓ Following' : 'Follow'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Bottom Want more card */}
          <View style={styles.wantMoreCard}>
            <Text style={styles.wantMoreTitle}>
              Want more than {orderedEvents.length} events?
            </Text>
            <Text style={styles.wantMoreSub}>
              Widen your search radius or start your own crew in minutes.
            </Text>
            <View style={styles.wantMoreBtns}>
              <TouchableOpacity
                onPress={() => {
                  setFilters((f) => ({ ...f, distanceKm: 25 }));
                  updateProfile?.({ preferredRadiusKm: 25 }).catch(() => {});
                }}
                activeOpacity={0.85}
                style={styles.wantMoreWhitePill}
              >
                <Text style={styles.wantMoreWhiteText}>Look within 25 km</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onOpenHostMode || onOpenCrews}
                activeOpacity={0.85}
                style={styles.wantMoreDarkPill}
              >
                <Text style={styles.wantMoreDarkText}>Start a crew</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        <FiltersSheetModal
          visible={showFiltersModal}
          onClose={() => setShowFiltersModal(false)}
          filters={filters}
          onChangeFilters={setFilters}
          totalCount={filteredEvents.length}
          events={combinedEvents}
        />

        <LocationSelectorModal
          visible={showLocationModal}
          currentSelected={userLocation}
          onClose={() => setShowLocationModal(false)}
          onSelectLocation={async (loc) => {
            if (setUserLocation) {
              await setUserLocation(loc);
            }
            setShowLocationModal(false);
          }}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  container: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#242730',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: '58%',
  },
  locationPillText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  topRightIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#242730',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#6EE7B7',
  },
  scrollContent: {
    paddingBottom: 110,
  },
  calendarRow: {
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 14,
  },
  dayPill: {
    width: 52,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#242730',
    alignItems: 'center',
  },
  dayPillActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  dayLabel: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 11,
    color: '#8E929B',
  },
  dayLabelActive: {
    color: '#5F6470',
  },
  dayNum: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 16,
    color: '#FFFFFF',
    marginTop: 2,
  },
  dayNumActive: {
    color: '#0A0A0B',
  },
  dayEventDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#6EE7B7',
    marginTop: 4,
  },
  dayEventDotActive: {
    backgroundColor: '#0A0A0B',
  },
  dayEventDotSpacer: {
    height: 9,
  },
  carouselContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  posterCard: {
    height: 320,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#15171C',
    position: 'relative',
  },
  posterImg: {
    width: '100%',
    height: '100%',
  },
  bookmarkBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(10, 10, 11, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  endNotifyCard: {
    height: 320,
    borderRadius: 22,
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#262A34',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endNotifyTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  endNotifySub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: '#8E929B',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  tellYouBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 11,
  },
  tellYouBtnActive: {
    backgroundColor: '#6EE7B7',
  },
  tellYouText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#0A0A0B',
  },
  tellYouTextActive: {
    color: '#0A0A0B',
  },
  activeMetaBlock: {
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 22,
  },
  activeMetaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  activeMetaTextCol: {
    flex: 1,
  },
  activeTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  activeSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    color: '#8E929B',
  },
  pricePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  pricePillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#0A0A0B',
  },
  paceSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#1B1D24',
  },
  paceBreakdownText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 12.5,
    color: '#B8BBC4',
  },
  seeAllText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  sectionWrap: {
    marginBottom: 24,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 16,
  },
  sectionHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 19,
    color: '#FFFFFF',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  seeAllLink: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#8E929B',
    marginBottom: 12,
  },
  firstTimeRow: {
    paddingHorizontal: 16,
    gap: 12,
  },
  firstTimeCard: {
    width: 268,
    backgroundColor: '#F3F2EE',
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  firstTimeLeft: {
    flex: 1,
  },
  firstTimersCount: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 20,
    color: '#0A0A0B',
    marginBottom: 4,
  },
  firstTimeTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#0A0A0B',
    marginBottom: 2,
  },
  firstTimeDate: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#5F6470',
  },
  firstTimeThumb: {
    width: 64,
    height: 78,
    borderRadius: 12,
    backgroundColor: '#DCDAD3',
  },
  crewsRow: {
    paddingHorizontal: 16,
    gap: 12,
  },
  crewCard: {
    width: 164,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#242730',
    borderRadius: 18,
    padding: 10,
  },
  crewPhoto: {
    width: '100%',
    height: 104,
    borderRadius: 12,
    backgroundColor: '#20232B',
    marginBottom: 10,
  },
  crewName: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  crewNextLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: '#8E929B',
    marginBottom: 10,
  },
  followBtn: {
    width: '100%',
    height: 36,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  followingBtn: {
    backgroundColor: '#1F232C',
    borderWidth: 1,
    borderColor: '#343A47',
  },
  followBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 12.5,
    color: '#0A0A0B',
  },
  followingBtnText: {
    color: '#6EE7B7',
  },
  wantMoreCard: {
    marginHorizontal: 16,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#242730',
    borderRadius: 20,
    padding: 18,
  },
  wantMoreTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 20,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  wantMoreSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    color: '#8E929B',
    marginBottom: 14,
  },
  wantMoreBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  wantMoreWhitePill: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wantMoreWhiteText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#0A0A0B',
  },
  wantMoreDarkPill: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#1E2026',
    borderWidth: 1,
    borderColor: '#2D313D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wantMoreDarkText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
});
