import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  PanResponder,
  LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { AltEvent, UserLocation } from '../../types';
import { useWebModalBackHandler } from '../../components/common/LocationSelectorModal';

export interface DiscoverFiltersState {
  when: 'Any' | 'Today' | 'Tomorrow' | 'This weekend' | 'Next 7 days';
  distanceKm: number;
  price: 'Free' | 'Under ₹300' | 'Any';
  goodFor: string[];
}

export const MIN_DISCOVER_DISTANCE_KM = 2;
export const MAX_DISCOVER_DISTANCE_KM = 50;

export const DEFAULT_DISCOVER_FILTERS: DiscoverFiltersState = {
  when: 'Any',
  distanceKm: MAX_DISCOVER_DISTANCE_KM,
  price: 'Any',
  goodFor: [],
};

export interface FiltersSheetModalProps {
  visible: boolean;
  onClose: () => void;
  filters: DiscoverFiltersState;
  onChangeFilters: (next: DiscoverFiltersState) => void;
  totalCount: number;
  events?: AltEvent[];
}

const WHEN_OPTIONS: DiscoverFiltersState['when'][] = [
  'Any',
  'Today',
  'Tomorrow',
  'This weekend',
  'Next 7 days',
];

const PRICE_OPTIONS: DiscoverFiltersState['price'][] = [
  'Any',
  'Free',
  'Under ₹300',
];

const DEFAULT_GOOD_FOR_OPTIONS = [
  'First-timers',
  'Women only',
  'Kids welcome',
  'Dogs welcome',
];

export const getEventPrice = (evt: Partial<AltEvent>): number => {
  const rawPrice =
    evt.eventPrice !== undefined && evt.eventPrice !== null
      ? evt.eventPrice
      : evt.ticketTypes?.[0]?.price;
  const parsed = Number(rawPrice);
  const price = Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
  if (evt.isPaidEvent === false && price === 0) return 0;
  if (price > 0) return price;
  const tierPrices = Array.isArray(evt.ticketTypes)
    ? evt.ticketTypes.map((t) => Number(t.price)).filter((n) => Number.isFinite(n) && n > 0)
    : [];
  if (evt.isPaidEvent && tierPrices.length > 0) return Math.min(...tierPrices);
  return 0;
};

const toRad = (deg: number) => (deg * Math.PI) / 180;

export const getEventDistanceKm = (
  evt: Partial<AltEvent>,
  userLocation?: UserLocation | null
): number => {
  const uLat = Number(userLocation?.coordinates?.latitude);
  const uLng = Number(userLocation?.coordinates?.longitude);
  const eLat = Number(evt.coordinates?.latitude);
  const eLng = Number(evt.coordinates?.longitude);

  if (
    Number.isFinite(uLat) &&
    Number.isFinite(uLng) &&
    Number.isFinite(eLat) &&
    Number.isFinite(eLng) &&
    (uLat !== 0 || uLng !== 0) &&
    (eLat !== 0 || eLng !== 0)
  ) {
    const dLat = toRad(eLat - uLat);
    const dLng = toRad(eLng - uLng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(uLat)) *
        Math.cos(toRad(eLat)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(6371 * c * 10) / 10;
  }

  const fallbackDist = Number(evt.distanceKm);
  return Number.isFinite(fallbackDist) ? fallbackDist : 0;
};

const parseLocalEventDate = (evt: Partial<AltEvent>): Date | null => {
  if (evt.date && /^\d{4}-\d{2}-\d{2}/.test(evt.date)) {
    const [y, m, d] = evt.date.slice(0, 10).split('-').map(Number);
    if (y && m && d) {
      return new Date(y, m - 1, d);
    }
  }
  if (evt.dateDisplay) {
    const parsed = new Date(evt.dateDisplay);
    if (!isNaN(parsed.getTime())) {
      return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    }
  }
  return null;
};

export const matchesWhenFilter = (
  evt: Partial<AltEvent>,
  when: DiscoverFiltersState['when']
): boolean => {
  if (when === 'Any') return true;

  const eventDate = parseLocalEventDate(evt);
  if (!eventDate) {
    const label = (evt.dateDisplay || evt.date || '').toLowerCase();
    if (when === 'This weekend') return /\b(sat|sun|saturday|sunday)\b/.test(label);
    return false;
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((eventDate.getTime() - today.getTime()) / 86400000);

  if (when === 'Today') return diffDays === 0;
  if (when === 'Tomorrow') return diffDays === 1;
  if (when === 'This weekend') {
    const day = eventDate.getDay();
    return diffDays >= 0 && diffDays <= 7 && (day === 0 || day === 6);
  }
  if (when === 'Next 7 days') return diffDays >= 0 && diffDays <= 7;
  return true;
};

export const extractEventGoodForTags = (evt: Partial<AltEvent>): string[] => {
  const levelText = (evt.levels || [])
    .map((l) => `${l.name || ''} ${l.description || ''}`)
    .join(' ');
  const questionText = (evt.questionnaire || []).map((q) => q.question || '').join(' ');
  const haystack = [
    evt.title,
    evt.description,
    evt.communityName,
    evt.refundPolicy,
    levelText,
    questionText,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const tags: string[] = [];
  if (
    /first[- ]?timer|beginner|all pace|easy|open pace|open level|newcomer|casual/.test(
      haystack
    )
  ) {
    tags.push('First-timers');
  }
  if (/women|ladies|female|girls only/.test(haystack)) {
    tags.push('Women only');
  }
  if (/\bkids?\b|family|children|junior/.test(haystack)) {
    tags.push('Kids welcome');
  }
  if (/\bdogs?\b|\bpets?\b|\bpup/.test(haystack)) {
    tags.push('Dogs welcome');
  }
  return tags;
};

export const countActiveFilters = (filters: DiscoverFiltersState): number => {
  let count = 0;
  if (filters.when !== 'Any') count += 1;
  if (filters.distanceKm < MAX_DISCOVER_DISTANCE_KM) count += 1;
  if (filters.price !== 'Any') count += 1;
  if (filters.goodFor.length > 0) count += filters.goodFor.length;
  return count;
};

export const applyDiscoverFilters = (
  events: AltEvent[],
  filters: DiscoverFiltersState,
  category: string = 'All',
  userLocation?: UserLocation | null,
  searchQuery: string = ''
): AltEvent[] => {
  const cleanQ = searchQuery.trim().toLowerCase();

  return events.filter((evt) => {
    if (evt.status === 'cancelled') return false;

    if (cleanQ) {
      const haystack = [
        evt.title,
        evt.activity,
        evt.communityName,
        evt.hostName,
        evt.meetingPoint,
        evt.locationCity,
        evt.description,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(cleanQ)) return false;
    }

    if (category && category !== 'All') {
      const cat = category.toLowerCase();
      const act = (evt.activity || '').toLowerCase();
      const matchesCat =
        act === cat ||
        cat.startsWith(act) ||
        act.startsWith(cat) ||
        (cat === 'trekking' && (act === 'trek' || act.includes('hike'))) ||
        (cat === 'cycling' && (act === 'cycle' || act.includes('ride'))) ||
        (cat === 'running' && (act === 'run' || act.includes('jog')));
      if (!matchesCat) return false;
    }

    if (!matchesWhenFilter(evt, filters.when)) return false;

    if (filters.distanceKm < MAX_DISCOVER_DISTANCE_KM) {
      const distKm = getEventDistanceKm(evt, userLocation);
      if (distKm > filters.distanceKm) return false;
    }

    const price = getEventPrice(evt);
    if (filters.price === 'Free' && price > 0) return false;
    if (filters.price === 'Under ₹300' && price > 300) return false;

    if (filters.goodFor.length > 0) {
      const tags = extractEventGoodForTags(evt);
      if (!filters.goodFor.every((wanted) => tags.includes(wanted))) {
        return false;
      }
    }

    return true;
  });
};

export const FiltersSheetModal: React.FC<FiltersSheetModalProps> = ({
  visible,
  onClose,
  filters,
  onChangeFilters,
  totalCount,
  events = [],
}) => {
  useWebModalBackHandler(visible, onClose);
  const [trackWidth, setTrackWidth] = useState(280);
  const trackWidthRef = useRef(280);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const onChangeFiltersRef = useRef(onChangeFilters);
  onChangeFiltersRef.current = onChangeFilters;

  const goodForOptions = useMemo(() => {
    const activeEvents = events.filter((e) => e.status !== 'cancelled');
    if (activeEvents.length === 0) return DEFAULT_GOOD_FOR_OPTIONS;
    const matched = DEFAULT_GOOD_FOR_OPTIONS.filter((opt) =>
      activeEvents.some((ev) => extractEventGoodForTags(ev).includes(opt))
    );
    return matched.length > 0 ? matched : DEFAULT_GOOD_FOR_OPTIONS;
  }, [events]);

  const updateDistanceFromX = (x: number) => {
    const w = Math.max(trackWidthRef.current, 1);
    const ratio = Math.min(1, Math.max(0, x / w));
    const km = Math.round(
      MIN_DISCOVER_DISTANCE_KM +
        ratio * (MAX_DISCOVER_DISTANCE_KM - MIN_DISCOVER_DISTANCE_KM)
    );
    const current = filtersRef.current;
    if (km !== current.distanceKm) {
      onChangeFiltersRef.current({ ...current, distanceKm: km });
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        updateDistanceFromX(evt.nativeEvent.locationX);
      },
      onPanResponderMove: (evt) => {
        updateDistanceFromX(evt.nativeEvent.locationX);
      },
    })
  ).current;

  const onTrackLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) {
      trackWidthRef.current = w;
      setTrackWidth(w);
    }
  };

  const toggleGoodFor = (tag: string) => {
    const exists = filters.goodFor.includes(tag);
    const next = exists
      ? filters.goodFor.filter((t) => t !== tag)
      : [...filters.goodFor, tag];
    onChangeFilters({ ...filters, goodFor: next });
  };

  const handleClearAll = () => {
    onChangeFilters({ ...DEFAULT_DISCOVER_FILTERS });
  };

  const clampedKm = Math.min(
    MAX_DISCOVER_DISTANCE_KM,
    Math.max(MIN_DISCOVER_DISTANCE_KM, filters.distanceKm)
  );
  const ratio =
    (clampedKm - MIN_DISCOVER_DISTANCE_KM) /
    (MAX_DISCOVER_DISTANCE_KM - MIN_DISCOVER_DISTANCE_KM);
  const thumbLeft = Math.max(0, Math.min(trackWidth - 20, ratio * (trackWidth - 20)));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View
          style={styles.sheet}
          onStartShouldSetResponder={() => true}
        >
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.headerRow}>
            <Text style={styles.sheetTitle}>Filters</Text>
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.8}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Close filters"
            >
              <Ionicons name="close" size={18} color="#090A0D" />
            </TouchableOpacity>
          </View>

          {/* When */}
          <Text style={styles.sectionLabel}>When</Text>
          <View style={styles.pillWrap}>
            {WHEN_OPTIONS.map((opt) => {
              const selected = filters.when === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => onChangeFilters({ ...filters, when: opt })}
                  activeOpacity={0.82}
                  style={[styles.pill, selected && styles.pillSelected]}
                >
                  <Text style={[styles.pillText, selected && styles.pillTextSelected]}>
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Distance Slider */}
          <View style={styles.distanceHeader}>
            <Text style={styles.sectionLabelNoMargin}>Distance</Text>
            <Text style={styles.distanceValue}>
              {filters.distanceKm >= MAX_DISCOVER_DISTANCE_KM
                ? 'Any distance'
                : `Up to ${filters.distanceKm} km`}
            </Text>
          </View>

          <View
            style={styles.sliderContainer}
            onLayout={onTrackLayout}
            {...panResponder.panHandlers}
          >
            <View style={styles.sliderTrackBg} />
            <View style={[styles.sliderTrackFill, { width: thumbLeft + 10 }]} />
            <View style={[styles.sliderThumb, { left: thumbLeft }]} />
          </View>

          {/* Price */}
          <Text style={styles.sectionLabel}>Price</Text>
          <View style={styles.pillWrap}>
            {PRICE_OPTIONS.map((opt) => {
              const selected = filters.price === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => onChangeFilters({ ...filters, price: opt })}
                  activeOpacity={0.82}
                  style={[styles.pill, selected && styles.pillSelected]}
                >
                  <Text style={[styles.pillText, selected && styles.pillTextSelected]}>
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Good for */}
          <Text style={styles.sectionLabel}>Good for</Text>
          <View style={styles.pillWrap}>
            {goodForOptions.map((opt) => {
              const selected = filters.goodFor.includes(opt);
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => toggleGoodFor(opt)}
                  activeOpacity={0.82}
                  style={[styles.pill, selected && styles.pillSelected]}
                >
                  <Text style={[styles.pillText, selected && styles.pillTextSelected]}>
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Footer Buttons */}
          <View style={styles.footerRow}>
            <TouchableOpacity
              onPress={handleClearAll}
              activeOpacity={0.82}
              style={styles.clearBtn}
            >
              <Text style={styles.clearBtnText}>Clear all</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.88}
              style={styles.showBtn}
            >
              <Text style={styles.showBtnText}>
                Show {totalCount} {totalCount === 1 ? 'event' : 'events'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#F3F2EE',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#C4C4C9',
    alignSelf: 'center',
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  sheetTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
    color: '#090A0D',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#090A0D',
    marginBottom: 10,
    marginTop: 6,
  },
  sectionLabelNoMargin: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#090A0D',
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  pill: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E2E6',
  },
  pillSelected: {
    backgroundColor: '#090A0D',
    borderColor: '#090A0D',
  },
  pillText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 13,
    color: '#27272A',
  },
  pillTextSelected: {
    fontFamily: ONBOARDING_FONTS.semibold,
    color: '#FFFFFF',
  },
  distanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 10,
  },
  distanceValue: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 12.5,
    color: '#71717A',
  },
  sliderContainer: {
    height: 28,
    justifyContent: 'center',
    marginBottom: 14,
    position: 'relative',
  },
  sliderTrackBg: {
    height: 3,
    borderRadius: 2,
    backgroundColor: '#D4D4D8',
    width: '100%',
  },
  sliderTrackFill: {
    position: 'absolute',
    left: 0,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#090A0D',
  },
  sliderThumb: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#090A0D',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  clearBtn: {
    flex: 0.36,
    height: 50,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E2E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14,
    color: '#090A0D',
  },
  showBtn: {
    flex: 0.64,
    height: 50,
    borderRadius: 999,
    backgroundColor: '#090A0D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  showBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
});
