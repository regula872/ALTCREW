import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent } from '../../types';
import { useApp } from '../../store/AppContext';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { resolveEventCoverSource } from '../../services/apiClient';
import {
  getEventPrice,
  matchesWhenFilter,
  extractEventGoodForTags,
} from './FiltersSheetModal';

const DefaultPosterImg = require('../../../assets/runner_sunrise_bg.jpg');

interface Screen05SearchFilterProps {
  onBack: () => void;
  onSelectEvent: (event: AltEvent) => void;
  onStartOwnCrew?: () => void;
}

const FILTER_CHIPS = ['Weekend', 'Free', 'First-timers', 'Within 2 km'] as const;
type FilterChip = (typeof FILTER_CHIPS)[number];

const DAY_LABELS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const formatIsoDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const Screen05SearchFilter: React.FC<Screen05SearchFilterProps> = ({
  onBack,
  onSelectEvent,
  onStartOwnCrew,
}) => {
  const { events, refreshEvents } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedDateIso, setSelectedDateIso] = useState<string | null>(null);
  const [activeChips, setActiveChips] = useState<FilterChip[]>([]);
  const [expandedRadiusKm, setExpandedRadiusKm] = useState<number | null>(null);

  useEffect(() => {
    refreshEvents?.();
  }, []);

  const liveEvents = useMemo(
    () => (events || []).filter((e) => e.status !== 'cancelled' && e.status !== 'completed'),
    [events]
  );

  // Build 7-day calendar strip starting today
  const weekDays = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      const iso = formatIsoDate(d);
      const count = liveEvents.filter((e) => (e.date || '').slice(0, 10) === iso).length;
      return {
        iso,
        dayShort: DAY_LABELS[d.getDay()],
        dateNum: d.getDate(),
        count,
      };
    });
  }, [liveEvents]);

  const toggleChip = (chip: FilterChip) => {
    setActiveChips((prev) =>
      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]
    );
    if (chip === 'Within 2 km') {
      setExpandedRadiusKm(null);
    }
  };

  const isFiltered =
    Boolean(selectedDateIso) || activeChips.length > 0 || query.trim().length > 0;

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return liveEvents.filter((evt) => {
      if (selectedDateIso && (evt.date || '').slice(0, 10) !== selectedDateIso) {
        return false;
      }
      if (activeChips.includes('Weekend') && !matchesWhenFilter(evt, 'This weekend')) {
        return false;
      }
      if (activeChips.includes('Free') && getEventPrice(evt) > 0) {
        return false;
      }
      if (
        activeChips.includes('First-timers') &&
        !extractEventGoodForTags(evt).includes('First-timers')
      ) {
        return false;
      }
      if (activeChips.includes('Within 2 km')) {
        const dist = typeof evt.distanceKm === 'number' ? evt.distanceKm : 99;
        if (dist > 2) return false;
      }
      if (expandedRadiusKm !== null && typeof evt.distanceKm === 'number') {
        if (evt.distanceKm > expandedRadiusKm) return false;
      }
      if (q) {
        const haystack = [
          evt.title,
          evt.communityName,
          evt.meetingPoint,
          evt.locationCity,
          evt.activity,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [liveEvents, selectedDateIso, activeChips, expandedRadiusKm, query]);

  // Group events by dateDisplay
  const groupedEvents = useMemo(() => {
    const map = new Map<string, AltEvent[]>();
    for (const evt of filteredEvents) {
      const key = (evt.dateDisplay || evt.date || 'Upcoming').trim();
      const bucket = map.get(key) || [];
      bucket.push(evt);
      map.set(key, bucket);
    }
    return Array.from(map.entries());
  }, [filteredEvents]);

  const headerTitle = isFiltered
    ? `${filteredEvents.length} ${filteredEvents.length === 1 ? 'event' : 'events'}`
    : 'All events';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.root}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={onBack}
            style={styles.circleBtn}
            activeOpacity={0.82}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={19} color="#FFFFFF" />
          </TouchableOpacity>

          <Text style={styles.topTitle} numberOfLines={1}>
            {headerTitle}
          </Text>

          <TouchableOpacity
            onPress={() => {
              setSearchOpen((prev) => {
                if (prev) setQuery('');
                return !prev;
              });
            }}
            style={styles.circleBtn}
            activeOpacity={0.82}
            accessibilityRole="button"
            accessibilityLabel="Toggle search"
          >
            <Ionicons name={searchOpen ? 'close' : 'search'} size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Inline Search Pill */}
        {searchOpen && (
          <View style={styles.searchPillWrap}>
            <Ionicons name="search" size={16} color="#8E929B" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search events, crews, or places"
              placeholderTextColor="#6E727C"
              style={styles.searchInput}
              autoFocus
              autoCorrect={false}
              autoCapitalize="none"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')} activeOpacity={0.75}>
                <Ionicons name="close-circle" size={16} color="#8E929B" />
              </TouchableOpacity>
            )}
          </View>
        )}

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 7-Day Horizontal Calendar Strip */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.calendarRow}
          >
            {weekDays.map((day) => {
              const isActive = selectedDateIso === day.iso;
              const dotCount = Math.min(day.count, 3);
              return (
                <TouchableOpacity
                  key={day.iso}
                  onPress={() =>
                    setSelectedDateIso((prev) => (prev === day.iso ? null : day.iso))
                  }
                  activeOpacity={0.85}
                  style={[styles.dayPill, isActive && styles.dayPillActive]}
                >
                  <Text style={[styles.dayShort, isActive && styles.dayShortActive]}>
                    {day.dayShort}
                  </Text>
                  <Text style={[styles.dayNum, isActive && styles.dayNumActive]}>
                    {day.dateNum}
                  </Text>
                  <View style={styles.dotRow}>
                    {dotCount > 0 ? (
                      Array.from({ length: dotCount }).map((_, idx) => (
                        <View
                          key={idx}
                          style={[styles.dayDot, isActive && styles.dayDotActive]}
                        />
                      ))
                    ) : (
                      <View style={[styles.dayDot, { opacity: 0 }]} />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Horizontal Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {FILTER_CHIPS.map((chip) => {
              const active = activeChips.includes(chip);
              return (
                <TouchableOpacity
                  key={chip}
                  onPress={() => toggleChip(chip)}
                  activeOpacity={0.84}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {chip}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Date-Grouped Event Rows */}
          {groupedEvents.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="calendar-outline" size={30} color="#6E727C" />
              <Text style={styles.emptyTitle}>No events match these filters</Text>
              <Text style={styles.emptySub}>
                Try clearing a filter or looking within a wider radius.
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setSelectedDateIso(null);
                  setActiveChips([]);
                  setQuery('');
                  setExpandedRadiusKm(null);
                }}
                style={styles.clearBtn}
                activeOpacity={0.84}
              >
                <Text style={styles.clearBtnText}>Clear filters</Text>
              </TouchableOpacity>
            </View>
          ) : (
            groupedEvents.map(([dateLabel, items]) => (
              <View key={dateLabel} style={styles.groupSection}>
                <Text style={styles.dateGroupHeading}>{dateLabel}</Text>
                {items.map((evt) => {
                  const priceVal = getEventPrice(evt);
                  const priceText = priceVal <= 0 ? 'Free' : `₹${priceVal}`;
                  const going = Math.max(0, evt.attendeeCount || 0);
                  const firstTimers = Math.max(0, Math.round(going * 0.3));
                  const chillCount = Math.max(0, Math.round(going * 0.45));
                  const steadyCount = Math.max(0, Math.round(going * 0.35));
                  const pushCount = Math.max(0, going - chillCount - steadyCount);
                  const venueText = evt.meetingPoint || evt.locationCity || 'Location TBA';
                  const distText =
                    typeof evt.distanceKm === 'number' && evt.distanceKm > 0
                      ? `${evt.distanceKm.toFixed(1)} km`
                      : '';

                  return (
                    <TouchableOpacity
                      key={evt.id}
                      onPress={() => onSelectEvent(evt)}
                      activeOpacity={0.86}
                      style={styles.eventCardRow}
                    >
                      <Image
                        source={resolveEventCoverSource(
                          evt.coverImage,
                          DefaultPosterImg,
                          evt.activity
                        )}
                        style={styles.posterThumb}
                        resizeMode="cover"
                      />

                      <View style={styles.eventInfo}>
                        <Text style={styles.eventTopMeta} numberOfLines={1}>
                          {(evt.time || 'Time TBA').trim()} · {priceText}
                        </Text>
                        <Text style={styles.eventTitle} numberOfLines={2}>
                          {evt.title}
                        </Text>
                        <Text style={styles.eventVenue} numberOfLines={1}>
                          {distText ? `${venueText} · ${distText}` : venueText}
                        </Text>
                        {firstTimers > 0 && (
                          <Text style={styles.firstTimersText}>
                            {firstTimers} first-timers
                          </Text>
                        )}
                        <Text style={styles.paceCountsText} numberOfLines={1}>
                          Chill {chillCount} · Steady {steadyCount} · Push {pushCount}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))
          )}

          {/* Bottom Footer Card */}
          <View style={styles.wantMoreCard}>
            <Text style={styles.wantMoreHeading}>
              Want more than {filteredEvents.length}{' '}
              {filteredEvents.length === 1 ? 'event' : 'events'}?
            </Text>
            <Text style={styles.wantMoreSub}>
              Expand your search radius or launch your own crew session nearby.
            </Text>
            <View style={styles.wantMoreActions}>
              <TouchableOpacity
                onPress={() => {
                  setActiveChips((prev) => prev.filter((c) => c !== 'Within 2 km'));
                  setExpandedRadiusKm(25);
                }}
                style={styles.wantMoreWhitePill}
                activeOpacity={0.86}
              >
                <Text style={styles.wantMoreWhiteText}>Look within 25 km</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => onStartOwnCrew?.()}
                style={styles.wantMoreDarkPill}
                activeOpacity={0.86}
              >
                <Text style={styles.wantMoreDarkText}>Start a crew</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  root: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#242730',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
  },
  searchPillWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 18,
    marginBottom: 12,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#262A34',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
  },
  scrollContent: {
    paddingBottom: 42,
  },
  calendarRow: {
    paddingHorizontal: 18,
    gap: 8,
    paddingBottom: 14,
  },
  dayPill: {
    width: 52,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#14161B',
    borderWidth: 1,
    borderColor: '#242730',
    alignItems: 'center',
  },
  dayPillActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  dayShort: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 10.5,
    color: '#8E929B',
  },
  dayShortActive: {
    color: '#5C5F66',
  },
  dayNum: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 19,
    color: '#FFFFFF',
    marginTop: 2,
  },
  dayNumActive: {
    color: '#0A0A0B',
  },
  dotRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 5,
    height: 5,
    alignItems: 'center',
  },
  dayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#6EE7B7',
  },
  dayDotActive: {
    backgroundColor: '#0A0A0B',
  },
  chipsRow: {
    paddingHorizontal: 18,
    gap: 8,
    paddingBottom: 18,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#262A34',
  },
  filterChipActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  filterChipText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  filterChipTextActive: {
    color: '#0A0A0B',
  },
  groupSection: {
    paddingHorizontal: 18,
    marginBottom: 18,
  },
  dateGroupHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 20,
    color: '#FFFFFF',
    marginBottom: 12,
  },
  eventCardRow: {
    flexDirection: 'row',
    gap: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  posterThumb: {
    width: 82,
    height: 98,
    borderRadius: 14,
    backgroundColor: '#1A1D24',
  },
  eventInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  eventTopMeta: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12,
    color: '#6EE7B7',
    marginBottom: 3,
  },
  eventTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 18,
    lineHeight: 21,
    color: '#FFFFFF',
    marginBottom: 3,
  },
  eventVenue: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: '#A1A5B0',
  },
  firstTimersText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 11.5,
    color: '#D4D6DC',
    marginTop: 4,
  },
  paceCountsText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: '#8E929B',
    marginTop: 3,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 28,
    gap: 8,
  },
  emptyTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 16,
    color: '#FFFFFF',
    marginTop: 6,
  },
  emptySub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    color: '#8E929B',
    textAlign: 'center',
  },
  clearBtn: {
    marginTop: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  clearBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#0A0A0B',
  },
  wantMoreCard: {
    marginHorizontal: 18,
    marginTop: 10,
    backgroundColor: '#14161B',
    borderWidth: 1,
    borderColor: '#242730',
    borderRadius: 20,
    padding: 18,
  },
  wantMoreHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  wantMoreSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    lineHeight: 18,
    color: '#9A9EA8',
    marginBottom: 14,
  },
  wantMoreActions: {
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
    backgroundColor: '#1E2129',
    borderWidth: 1,
    borderColor: '#2E323E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wantMoreDarkText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
});
