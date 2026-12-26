import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
  Image,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const DiscoverPoster3 = require('../../../assets/discover_poster_3.jpg');
const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');
const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');

export interface Screen68AlbumLockedProps {
  eventTitle?: string;
  crewName?: string;
  reason?: 'not_checked_in' | 'expired_24h';
  onBack: () => void;
  onShowTicket?: () => void;
  onTextHost?: () => void;
}

const MOSAIC_TILES = [
  DiscoverPoster1,
  DiscoverPoster2,
  WelcomeCollageImg,
  DiscoverPoster3,
  RunnerSunriseBg,
  DiscoverPoster2,
  WelcomeCollageImg,
  DiscoverPoster1,
  DiscoverPoster3,
];

export const Screen68AlbumLocked: React.FC<Screen68AlbumLockedProps> = ({
  eventTitle = 'Event',
  crewName = 'the host',
  reason = 'not_checked_in',
  onBack,
  onTextHost,
}) => {
  const isExpired = reason === 'expired_24h';
  const handleMessageHost = () => {
    if (onTextHost) {
      onTextHost();
      return;
    }
    const msg = `Hi ${crewName}, I had a ticket for ${eventTitle} and would like to check in to unlock the Flash Album.`;
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    Linking.openURL(url).catch(() =>
      Alert.alert(`Message ${crewName}`, 'Opening host chat for manual check-in verification.')
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.darkCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color={ONBOARDING_COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {eventTitle}
        </Text>
        <View style={styles.topSpacer} />
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Blurred 3x3 Preview Collage with Center Lock Icon */}
        <View style={styles.mosaicFrame}>
          <View style={styles.mosaicGrid}>
            {MOSAIC_TILES.map((src, idx) => (
              <Image
                key={`tile-${idx}`}
                source={src}
                style={styles.mosaicTile}
                resizeMode="cover"
                blurRadius={20}
              />
            ))}
          </View>
          <View style={styles.mosaicScrim} />
          <View style={styles.lockCenterCircle}>
            <Ionicons name="lock-closed-outline" size={22} color="#F5F5F7" />
          </View>
        </View>

        <Text style={styles.heading}>
          {isExpired ? 'Flash album locked' : 'Opens at check-in'}
        </Text>
        <Text style={styles.bodyText}>
          {isExpired
            ? 'This flash album closed 24 hours after your check-in and is now in lock mode.'
            : "This album is only for people whose ticket was scanned. You had a ticket, but you weren't checked in."}
        </Text>
        {!isExpired && (
          <Text style={styles.bodyText}>
            Got there late? Ask the host to check you in by hand. You have until the album closes.
          </Text>
        )}
      </ScrollView>

      {!isExpired && (
        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.whitePillBtn} onPress={handleMessageHost} activeOpacity={0.88}>
            <Ionicons name="chatbubble-outline" size={17} color="#090A0D" />
            <Text style={styles.whitePillText}>Message {crewName}</Text>
          </TouchableOpacity>
        </View>
      )}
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
  topBar: {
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
  headerTitle: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 14.5,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  topSpacer: {
    width: 38,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  mosaicFrame: {
    height: 248,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: ONBOARDING_COLORS.surface,
    marginBottom: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mosaicGrid: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  mosaicTile: {
    width: '33.33%',
    height: '33.33%',
  },
  mosaicScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(9,10,13,0.45)',
  },
  lockCenterCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(22,24,30,0.85)',
    borderWidth: 1,
    borderColor: '#3A3D47',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 10,
  },
  bodyText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: ONBOARDING_COLORS.textSecondary,
    fontFamily: ONBOARDING_FONTS.regular,
    marginBottom: 14,
  },
  bottomBar: {
    paddingHorizontal: 18,
    paddingBottom: 22,
  },
  whitePillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  whitePillText: {
    color: ONBOARDING_COLORS.pillWhiteText,
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
});
