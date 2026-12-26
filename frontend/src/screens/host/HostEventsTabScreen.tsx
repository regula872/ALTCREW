import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Image,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TabBar, TabName } from '../../components/headliner';
import { resolveEventCoverSource } from '../../services/apiClient';
import { HOST_COLORS, HOST_FONTS, HOST_METRICS } from './hostDesign';
import { HostFadeScreen, HostPillButton } from './HostUI';
import { HostCreateSheet } from './HostCreateSheet';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const HostWelcomeHero = require('../../../assets/host_welcome_hero.jpg');

export interface HostEventItem {
  id: string;
  title: string;
  dateStr: string;
  bookedStr: string;
  priceStr: string;
  status: 'LIVE' | 'DRAFT' | 'PAST' | 'CANCELLED';
  theme: 'orange' | 'pink' | 'cobalt';
  coverImage?: string;
}

export interface HostEventsTabScreenProps {
  currentTab?: TabName;
  events?: HostEventItem[];
  onTabPress: (tab: TabName) => void;
  onPlusPress?: () => void;
  onCreateEvent: () => void;
  onCreateMembership?: () => void;
  onBroadcast?: () => void;
  onCreateAnotherCrew?: () => void;
  onManageEvent?: (eventId: string) => void;
  onOpenRecap?: (eventId?: string) => void;
}

type EventsFilter = 'COMING_UP' | 'PAST' | 'DRAFTS';

const FILTER_OPTIONS: { id: EventsFilter; label: string }[] = [
  { id: 'COMING_UP', label: 'Coming up' },
  { id: 'PAST', label: 'Past' },
  { id: 'DRAFTS', label: 'Drafts' },
];

const formatEventName = (raw: string): string => {
  const cleaned = raw.trim();
  if (!cleaned) return 'Untitled event';
  if (cleaned === cleaned.toUpperCase()) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
  }
  return cleaned;
};

export const HostEventsTabScreen: React.FC<HostEventsTabScreenProps> = ({
  currentTab = 'EVENTS',
  events = [],
  onTabPress,
  onPlusPress,
  onCreateEvent,
  onCreateMembership,
  onBroadcast,
  onCreateAnotherCrew,
  onManageEvent,
  onOpenRecap,
}) => {
  const [activeFilter, setActiveFilter] = useState<EventsFilter>('COMING_UP');
  const [createSheetVisible, setCreateSheetVisible] = useState(false);

  const listFade = useRef(new Animated.Value(1)).current;
  const listTranslateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    listFade.setValue(0);
    listTranslateY.setValue(10);
    Animated.parallel([
      Animated.timing(listFade, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(listTranslateY, {
        toValue: 0,
        duration: 230,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [activeFilter, listFade, listTranslateY]);

  const comingUpItems = events.filter((e) => e.status === 'LIVE');
  const pastItems = events.filter((e) => e.status === 'PAST' || e.status === 'CANCELLED');
  const draftItems = events.filter((e) => e.status === 'DRAFT');

  const visibleItems =
    activeFilter === 'COMING_UP'
      ? comingUpItems
      : activeFilter === 'PAST'
        ? pastItems
        : draftItems;

  const emptyCopy =
    activeFilter === 'PAST'
      ? {
          heading: 'No past events',
          subtitle: 'Completed events and recaps show up here once your sessions wrap up.',
        }
      : activeFilter === 'DRAFTS'
        ? {
            heading: 'No drafts yet',
            subtitle: 'Drafts auto-save as you build. Start with just a name and a poster.',
          }
        : {
            heading: 'No events yet',
            subtitle: 'Start with just a name and a poster. You can add tickets, waivers, and pace groups later.',
          };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <HostFadeScreen style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Header Row */}
          <View style={styles.headerRow}>
            <Text style={styles.heading}>Events</Text>
            <TouchableOpacity
              onPress={onCreateEvent}
              activeOpacity={0.86}
              style={styles.newPillBtn}
              accessibilityRole="button"
              accessibilityLabel="Create new event"
            >
              <Ionicons name="add" size={18} color={HOST_COLORS.black} />
              <Text style={styles.newPillText}>New</Text>
            </TouchableOpacity>
          </View>

          {/* Segmented Filter Bar */}
          <View style={styles.segmentedTrack}>
            {FILTER_OPTIONS.map((opt) => {
              const isActive = activeFilter === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => setActiveFilter(opt.id)}
                  activeOpacity={0.85}
                  style={[styles.segmentBtn, isActive && styles.segmentBtnActive]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                >
                  <Text style={[styles.segmentText, isActive && styles.segmentTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Animated List / Empty State */}
          <Animated.View
            style={{
              opacity: listFade,
              transform: [{ translateY: listTranslateY }],
            }}
          >
            {visibleItems.length === 0 ? (
              <View style={styles.emptyWrap}>
                <TouchableOpacity
                  onPress={onCreateEvent}
                  activeOpacity={0.85}
                  style={styles.dashedBox}
                  accessibilityRole="button"
                  accessibilityLabel="Your first event"
                >
                  <View style={styles.dashedIconCircle}>
                    <Ionicons name="add" size={24} color={HOST_COLORS.paper} />
                  </View>
                  <Text style={styles.dashedLabel}>Your first event</Text>
                </TouchableOpacity>

                <Text style={styles.emptyHeading}>{emptyCopy.heading}</Text>
                <Text style={styles.emptySubtitle}>{emptyCopy.subtitle}</Text>

                <HostPillButton
                  label="Make an event"
                  variant="paper"
                  onPress={onCreateEvent}
                  style={styles.emptyCta}
                />
              </View>
            ) : (
              <View style={styles.listContainer}>
                {visibleItems.map((evt, idx) => {
                  const isLast = idx === visibleItems.length - 1;
                  const isCancelled = evt.status === 'CANCELLED';
                  const isDraft = evt.status === 'DRAFT';
                  const isPast = evt.status === 'PAST';
                  const thumbImg = resolveEventCoverSource(
                    evt.coverImage,
                    idx % 2 === 0 ? DiscoverPoster1 : HostWelcomeHero
                  );

                  return (
                    <TouchableOpacity
                      key={evt.id}
                      onPress={() => {
                        if (isPast) {
                          if (onOpenRecap) onOpenRecap(evt.id);
                          else onManageEvent?.(evt.id);
                        } else {
                          onManageEvent?.(evt.id);
                        }
                      }}
                      activeOpacity={0.82}
                      style={[styles.eventRow, !isLast && styles.eventRowBorder]}
                    >
                      {isDraft && !evt.coverImage ? (
                        <View style={styles.draftThumb}>
                          <Ionicons name="document-text-outline" size={22} color={HOST_COLORS.greyDim} />
                        </View>
                      ) : (
                        <Image
                          source={thumbImg}
                          style={styles.eventThumb}
                          resizeMode="cover"
                        />
                      )}

                      <View style={styles.eventCopy}>
                        <Text style={styles.eventTitle} numberOfLines={1}>
                          {formatEventName(evt.title)}
                        </Text>
                        <Text style={styles.eventMeta} numberOfLines={1}>
                          {evt.dateStr}
                        </Text>
                        <Text style={styles.eventMeta} numberOfLines={1}>
                          {evt.bookedStr}
                        </Text>
                      </View>

                      <View style={styles.eventRight}>
                        <Text
                          style={[
                            styles.eventPrice,
                            isCancelled && styles.eventPriceCancelled,
                          ]}
                          numberOfLines={1}
                        >
                          {isCancelled ? 'Cancelled' : evt.priceStr}
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={16}
                          color={HOST_COLORS.greyDim}
                        />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </Animated.View>
        </ScrollView>

        <TabBar
          currentTab={currentTab}
          onTabPress={onTabPress}
          onPlusPress={() => setCreateSheetVisible(true)}
        />

        <HostCreateSheet
          visible={createSheetVisible}
          onClose={() => setCreateSheetVisible(false)}
          onCreateEvent={() => {
            setCreateSheetVisible(false);
            if (onCreateEvent) onCreateEvent();
            else if (onPlusPress) onPlusPress();
          }}
          onCreateMembership={() => {
            setCreateSheetVisible(false);
            onCreateMembership?.();
          }}
          onBroadcast={() => {
            setCreateSheetVisible(false);
            onBroadcast?.();
          }}
          onAddCoHost={() => setCreateSheetVisible(false)}
          onCreateAnotherCrew={
            onCreateAnotherCrew
              ? () => {
                  setCreateSheetVisible(false);
                  onCreateAnotherCrew();
                }
              : undefined
          }
        />
      </HostFadeScreen>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: HOST_COLORS.black,
  },
  container: {
    flex: 1,
    backgroundColor: HOST_COLORS.black,
  },
  scrollContent: {
    paddingHorizontal: HOST_METRICS.screenPaddingX,
    paddingTop: 14,
    paddingBottom: 28,
    flexGrow: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: HOST_COLORS.paper,
    letterSpacing: 0.2,
  },
  newPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 40,
    gap: 5,
  },
  newPillText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 13.5,
    color: HOST_COLORS.black,
  },
  segmentedTrack: {
    flexDirection: 'row',
    backgroundColor: HOST_COLORS.card,
    borderRadius: 999,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  segmentBtn: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: HOST_COLORS.paper,
  },
  segmentText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 13,
    color: HOST_COLORS.grey,
  },
  segmentTextActive: {
    fontFamily: HOST_FONTS.bold,
    color: HOST_COLORS.black,
  },
  listContainer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.10)',
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  eventRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.10)',
  },
  eventThumb: {
    width: 56,
    height: 68,
    borderRadius: 12,
    backgroundColor: HOST_COLORS.card,
  },
  draftThumb: {
    width: 56,
    height: 68,
    borderRadius: 12,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.20)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventCopy: {
    flex: 1,
    marginHorizontal: 14,
    minWidth: 0,
  },
  eventTitle: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 15.5,
    color: HOST_COLORS.paper,
    marginBottom: 4,
  },
  eventMeta: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12.5,
    lineHeight: 17,
    color: HOST_COLORS.grey,
  },
  eventRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
    paddingLeft: 6,
  },
  eventPrice: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14,
    color: HOST_COLORS.paper,
  },
  eventPriceCancelled: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 12,
    color: HOST_COLORS.errorOnBlack,
  },
  emptyWrap: {
    paddingTop: 20,
    alignItems: 'center',
  },
  dashedBox: {
    width: '100%',
    height: 150,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: 'rgba(29,29,31,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 24,
  },
  dashedIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashedLabel: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 14,
    color: HOST_COLORS.grey,
  },
  emptyHeading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 26,
    lineHeight: 30,
    color: HOST_COLORS.paper,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: HOST_COLORS.grey,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: 24,
  },
  emptyCta: {
    width: '100%',
  },
});
