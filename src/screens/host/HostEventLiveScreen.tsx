import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  Image,
  Share,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostPillButton, HostCheckPop } from './HostUI';
import { resolveMediaUrl } from '../../services/apiClient';
import { copyTextToClipboard } from '../../services/instagramService';
import type { CoverTheme } from './HostEventCoverScreen';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const DiscoverPoster3 = require('../../../assets/discover_poster_3.jpg');
const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');
const HostWelcomeHero = require('../../../assets/host_welcome_hero.jpg');

const COVER_IMAGE_MAP: Record<CoverTheme, any> = {
  orange: DiscoverPoster1,
  cobalt: DiscoverPoster2,
  green: DiscoverPoster3,
  pink: WelcomeCollageImg,
  gray: HostWelcomeHero,
};

export interface HostEventLiveScreenProps {
  eventName?: string;
  dateTime?: string;
  crewMemberCount?: number;
  coverTheme?: CoverTheme;
  coverUri?: string | null;
  shareUrl?: string;
  onClose: () => void;
  onManageEvent: () => void;
  onShare?: () => void;
  onViewAsAttendee?: () => void;
  onNextStep?: () => void;
  nextStepLabel?: string;
}

export const HostEventLiveScreen: React.FC<HostEventLiveScreenProps> = ({
  eventName = '',
  dateTime = '',
  coverTheme = 'orange',
  coverUri = null,
  shareUrl = 'https://altcrew.in',
  onClose,
  onManageEvent,
  onShare,
}) => {
  const [copied, setCopied] = useState(false);
  const insets = useSafeAreaInsets();

  const resolvedCover = resolveMediaUrl(coverUri);
  const posterSource = resolvedCover
    ? { uri: resolvedCover }
    : COVER_IMAGE_MAP[coverTheme] || DiscoverPoster1;

  const displayUrl = shareUrl.replace(/^https?:\/\//i, '');
  const cleanTitle = eventName.replace(/\n/g, ' ').trim();

  const handleInstagramShare = async () => {
    if (onShare) {
      onShare();
      return;
    }
    try {
      await Share.share({
        message: `Join our event: ${cleanTitle} on ${dateTime}! ${shareUrl}`,
      });
    } catch {}
  };

  const handleCopyLink = async () => {
    await copyTextToClipboard(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    Alert.alert('Link copied', shareUrl);
  };

  const handleWhatsAppShare = async () => {
    const text = encodeURIComponent(`Join us for ${cleanTitle} on ${dateTime}! ${shareUrl}`);
    const waUrl = `whatsapp://send?text=${text}`;
    try {
      const supported = await Linking.canOpenURL(waUrl);
      if (supported) await Linking.openURL(waUrl);
      else await Share.share({ message: `Join us for ${cleanTitle} on ${dateTime}! ${shareUrl}` });
    } catch {
      Alert.alert('Share', shareUrl);
    }
  };

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Full-bleed poster filling the entire screen */}
      <Image source={posterSource} style={styles.bgPoster} resizeMode="cover" />

      {/* Exact requested gradient scrim */}
      <Svg width="100%" height="100%" style={styles.bgScrim} pointerEvents="none">
        <Defs>
          <LinearGradient id="liveScrim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="rgba(10,10,11,0.28)" />
            <Stop offset="42%" stopColor="rgba(10,10,11,0.18)" />
            <Stop offset="66%" stopColor="rgba(10,10,11,0.82)" />
            <Stop offset="100%" stopColor="rgba(10,10,11,0.98)" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#liveScrim)" />
      </Svg>

      <SafeAreaView style={styles.safeArea}>
        {/* Top bar: close on LEFT, HostCheckPop (size 44) on RIGHT */}
        <View style={[styles.topHeader, { paddingTop: Math.max(insets.top, 12) }]}>
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.82}
            style={styles.closeCircleBtn}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Ionicons name="close" size={20} color={HOST_COLORS.paper} />
          </TouchableOpacity>

          <HostCheckPop size={44} bgColor={HOST_COLORS.paper} iconColor={HOST_COLORS.black} showRipple />
        </View>

        {/* Bottom overlay block */}
        <View style={[styles.bottomSection, { paddingBottom: Math.max(insets.bottom, 16) + 10 }]}>
          {cleanTitle ? (
            <Text style={styles.eventNameLabel} numberOfLines={2}>
              {cleanTitle}
            </Text>
          ) : null}

          <Text style={styles.heading}>It is up</Text>
          <Text style={styles.subtitle}>It is on your crew page and in search</Text>

          <TouchableOpacity onPress={handleCopyLink} activeOpacity={0.85} style={styles.linkRow}>
            <Text style={styles.linkText} numberOfLines={1}>
              {displayUrl}
            </Text>
            <Ionicons
              name={copied ? 'checkmark-circle' : 'copy-outline'}
              size={18}
              color={copied ? HOST_COLORS.success : HOST_COLORS.paper}
            />
          </TouchableOpacity>

          <HostPillButton
            label="Share on Instagram"
            variant="paper"
            leftIcon="logo-instagram"
            onPress={handleInstagramShare}
            style={styles.fullBtn}
          />

          <View style={styles.secondaryRow}>
            <HostPillButton
              label="WhatsApp"
              variant="card"
              leftIcon="logo-whatsapp"
              onPress={handleWhatsAppShare}
              style={styles.halfBtn}
            />
            <HostPillButton
              label="Done"
              variant="outline"
              onPress={onManageEvent}
              style={styles.halfBtn}
            />
          </View>
        </View>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: HOST_COLORS.black,
    overflow: 'hidden',
    position: 'relative',
  },
  bgPoster: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  bgScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 2,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
  },
  closeCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(10,10,11,0.58)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomSection: {
    width: '100%',
    gap: 12,
    paddingBottom: 24,
  },
  eventNameLabel: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 15,
    color: HOST_COLORS.paper,
    opacity: 0.9,
  },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 40,
    lineHeight: 43,
    color: HOST_COLORS.paper,
  },
  subtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: HOST_COLORS.grey,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: 'rgba(29,29,31,0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 999,
    minHeight: 50,
    paddingHorizontal: 18,
    paddingVertical: 10,
    overflow: 'hidden',
  },
  linkText: {
    flex: 1,
    minWidth: 0,
    fontFamily: HOST_FONTS.semibold,
    fontSize: 13.5,
    color: HOST_COLORS.paper,
  },
  fullBtn: {
    width: '100%',
  },
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  halfBtn: {
    flex: 1,
    minWidth: 0,
  },
});
