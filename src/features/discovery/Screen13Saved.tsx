import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent } from '../../types';
import { useApp } from '../../store/AppContext';
import { resolveEventCoverSource } from '../../services/apiClient';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';

const DefaultPosterImg = require('../../../assets/runner_sunrise_bg.jpg');

interface Screen13SavedProps {
  onBack: () => void;
  onSelectEvent: (event: Partial<AltEvent>) => void;
  initialSaved?: SavedEventItem[];
}

interface SavedEventItem {
  id: string;
  title: string;
  dateTime: string;
  crewMeta: string;
  location: string;
  community: string;
  isSaved: boolean;
  coverImage?: string;
  coverTheme?: string;
  fullEvent?: AltEvent;
}

export const Screen13Saved: React.FC<Screen13SavedProps> = ({
  onBack,
  onSelectEvent,
  initialSaved = [],
}) => {
  const { savedEvents, events, toggleSaveEvent } = useApp();

  const savedList = useMemo<SavedEventItem[]>(() => {
    if (savedEvents.length > 0) {
      return savedEvents.map((saved) => {
        const live = events.find((e) => e.id === saved.id) || saved;
        const dateTime = [live.dateDisplay || live.date, live.time]
          .filter(Boolean)
          .join(', ') || 'Date TBA';
        const crewMeta = [
          live.communityName,
          typeof live.attendeeCount === 'number' ? `${live.attendeeCount} going` : '',
        ]
          .filter(Boolean)
          .join(' · ');
        return {
          id: live.id,
          title: live.title || 'Event',
          dateTime,
          crewMeta: crewMeta || live.activity || 'Crew session',
          location: live.meetingPoint || live.locationCity || '',
          community: live.communityName || '',
          isSaved: true,
          coverImage: live.coverImage,
          coverTheme: live.coverPageSettings?.coverTheme,
          fullEvent: live,
        };
      });
    }
    return initialSaved;
  }, [savedEvents, events, initialSaved]);

  const toggleSave = (item: SavedEventItem) => {
    toggleSaveEvent(item.fullEvent || item.id).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* Top Header Row */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={onBack}
            style={styles.backCircle}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color={ONBOARDING_COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Saved</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.pageTitle}>Saved events</Text>
          <Text style={styles.subtitle}>
            We remind you a day before tickets run out.
          </Text>

          <View style={styles.cardGroup}>
            {savedList.length === 0 ? (
              <View style={[styles.eventRow, { justifyContent: 'center', paddingVertical: 28 }]}>
                <Text style={styles.eventDate}>No saved events yet</Text>
              </View>
            ) : (
              savedList.map((item, idx) => (
              <React.Fragment key={item.id}>
                <TouchableOpacity
                  onPress={() =>
                    onSelectEvent(
                      item.fullEvent || {
                        id: item.id,
                        title: item.title,
                        communityName: item.community,
                        meetingPoint: item.location,
                      }
                    )
                  }
                  activeOpacity={0.82}
                  style={styles.eventRow}
                >
                  <Image
                    source={resolveEventCoverSource(
                      item.coverImage,
                      DefaultPosterImg,
                      item.coverTheme
                    )}
                    style={styles.thumbImg}
                    resizeMode="cover"
                  />

                  <View style={styles.eventInfo}>
                    <Text style={styles.eventTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.eventDate} numberOfLines={1}>
                      {item.dateTime}
                    </Text>
                    <Text style={styles.eventCrew} numberOfLines={1}>
                      {item.crewMeta}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => toggleSave(item)}
                    style={styles.heartBtn}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Remove saved event"
                  >
                    <Ionicons
                      name={item.isSaved ? 'bookmark' : 'bookmark-outline'}
                      size={20}
                      color={item.isSaved ? '#5AE082' : ONBOARDING_COLORS.textMuted}
                    />
                  </TouchableOpacity>
                </TouchableOpacity>
                {idx < savedList.length - 1 && <View style={styles.rowDivider} />}
              </React.Fragment>
            ))
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  container: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
  },
  backCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ONBOARDING_COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: ONBOARDING_COLORS.textPrimary,
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 110,
  },
  pageTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: ONBOARDING_COLORS.textSecondary,
    marginBottom: 20,
  },
  cardGroup: {
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    overflow: 'hidden',
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
  },
  thumbImg: {
    width: 54,
    height: 54,
    borderRadius: 10,
    backgroundColor: '#1E2028',
    marginRight: 12,
  },
  eventInfo: {
    flex: 1,
    marginRight: 8,
  },
  eventTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 2,
  },
  eventDate: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: ONBOARDING_COLORS.textSecondary,
    marginBottom: 1,
  },
  eventCrew: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: ONBOARDING_COLORS.textMuted,
  },
  heartBtn: {
    padding: 8,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#22242C',
    marginHorizontal: 13,
  },
});
