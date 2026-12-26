import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent } from '../../types';
import { eventService } from '../../services/eventService';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { STONE_BG, resolveBookingPoster } from './BookingConfirmationViews';

export interface Screen42WaitlistProps {
  event?: AltEvent;
  queuePosition?: number;
  onBack: () => void;
  onBackToDiscover: () => void;
  onLeaveWaitlist?: () => void;
}

export const Screen42Waitlist: React.FC<Screen42WaitlistProps> = ({
  event,
  queuePosition = 1,
  onBack,
  onBackToDiscover,
  onLeaveWaitlist,
}) => {
  const [livePosition, setLivePosition] = useState<number>(queuePosition);
  const [spotsOpened, setSpotsOpened] = useState<number>(0);

  useEffect(() => {
    setLivePosition(queuePosition);
  }, [queuePosition]);

  useEffect(() => {
    if (!event?.id) return;
    let active = true;
    eventService.getWaitlistStatus(event.id).then((st) => {
      if (!active) return;
      if (typeof st.queuePosition === 'number' && st.queuePosition > 0) {
        setLivePosition(st.queuePosition);
      } else if (st.waitingCount > 0) {
        setLivePosition(st.waitingCount);
      }
      if (typeof st.spotsOpened === 'number') {
        setSpotsOpened(st.spotsOpened);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [event?.id]);

  const eventTitle = event?.title || 'Event';
  const dateDisplay = event?.dateDisplay || event?.date || 'Date TBA';
  const timeDisplay = event?.time || '';
  const venueStr = event?.meetingPoint || event?.locationName || 'Location TBA';
  const shortVenue = venueStr.includes(',') ? venueStr.split(',').slice(-1)[0].trim() : venueStr;
  const posterSource = useMemo(() => resolveBookingPoster(event), [event]);

  const handleLeaveWaitlist = () => {
    Alert.alert(
      'Leave waitlist',
      'Are you sure you want to give up your spot in line?',
      [
        { text: 'Keep my spot', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            if (event?.id) {
              await eventService.leaveWaitlist(event.id);
            }
            if (onLeaveWaitlist) onLeaveWaitlist();
            else onBackToDiscover();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.whiteCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="close" size={18} color="#111214" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.heading}>You're on the waitlist</Text>
        <Text style={styles.subtitle}>
          If someone cancels, we hold the spot for you for 2 hours and text you. You only pay if a spot opens.
        </Text>

        {/* Black Rank Card */}
        <View style={styles.rankCard}>
          <Text style={styles.rankLabel}>Your place</Text>
          <Text style={styles.rankNumber}>No. {livePosition}</Text>
        </View>

        {/* White Event Mini-Card */}
        <View style={styles.eventCard}>
          <Image source={posterSource} style={styles.eventThumb} resizeMode="cover" />
          <View style={styles.flexOne}>
            <Text style={styles.eventTitle} numberOfLines={1}>
              {eventTitle}
            </Text>
            <Text style={styles.eventMeta} numberOfLines={1}>
              {dateDisplay}, {timeDisplay}, {shortVenue}
            </Text>
          </View>
        </View>

        {/* Stats Rows */}
        <View style={styles.statsRows}>
          <View style={styles.statRow}>
            <Text style={styles.statKey}>Spots opened so far</Text>
            <Text style={styles.statVal}>{spotsOpened}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statKey}>Usually moves</Text>
            <Text style={styles.statVal}>1 to 2 a day before the run</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.blackPillBtn} onPress={onBackToDiscover} activeOpacity={0.88}>
          <Text style={styles.blackPillText}>Done</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.underlineWrap} onPress={handleLeaveWaitlist} activeOpacity={0.75}>
          <Text style={styles.underlineText}>Leave the waitlist</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  topBar: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 6,
  },
  whiteCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#111214',
    lineHeight: 33,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 6,
    marginBottom: 18,
  },
  rankCard: {
    backgroundColor: '#111214',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 14,
    alignSelf: 'flex-start',
    minWidth: 112,
    marginBottom: 14,
  },
  rankLabel: {
    color: '#9C9CA1',
    fontSize: 12,
    fontFamily: ONBOARDING_FONTS.regular,
  },
  rankNumber: {
    color: '#FFFFFF',
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 30,
    marginTop: 2,
  },
  eventCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  eventThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  eventTitle: {
    fontSize: 15,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  eventMeta: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  statsRows: {
    gap: 8,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statKey: {
    fontSize: 13,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  statVal: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  bottomActions: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    gap: 12,
  },
  blackPillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  underlineWrap: {
    alignSelf: 'center',
  },
  underlineText: {
    color: '#111214',
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.semibold,
    textDecorationLine: 'underline',
  },
});
