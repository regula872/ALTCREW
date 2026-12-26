import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton, HostTicketStubCard } from './HostUI';
import { resolveMediaUrl } from '../../services/apiClient';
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

export interface HostEventPreviewScreenProps {
  eventName?: string;
  crewName?: string;
  activityKind?: string;
  duration?: string;
  dateStr?: string;
  locationStr?: string;
  price?: number;
  capacity?: number;
  coverTheme?: CoverTheme | null;
  coverUri?: string | null;
  hasCover?: boolean;
  hasPaceGroups?: boolean;
  hasWaiver?: boolean;
  refundLabel?: string;
  onBack: () => void;
  onEdit?: () => void;
  onFixCover?: () => void;
  onFixLocation?: () => void;
  onPublish: () => Promise<void> | void;
}

export const HostEventPreviewScreen: React.FC<HostEventPreviewScreenProps> = ({
  eventName = '',
  crewName = '',
  dateStr = '',
  locationStr = '',
  price = 0,
  capacity = 0,
  coverTheme = 'orange',
  coverUri = null,
  hasCover = true,
  hasPaceGroups = false,
  hasWaiver = false,
  refundLabel = '',
  onBack,
  onEdit,
  onFixCover,
  onFixLocation,
  onPublish,
}) => {
  const [isPublishing, setIsPublishing] = useState(false);
  const displayTitle = eventName.trim() ? eventName.replace(/\n/g, ' ').trim() : 'Untitled event';
  const coverSelected = hasCover && (Boolean(coverUri) || Boolean(coverTheme));
  const hasLocation = Boolean(locationStr && locationStr.trim().length > 0);
  const canPublish = coverSelected && hasLocation;

  const resolvedCover = resolveMediaUrl(coverUri);
  const posterSource = resolvedCover
    ? { uri: resolvedCover }
    : coverTheme
    ? COVER_IMAGE_MAP[coverTheme] || DiscoverPoster1
    : DiscoverPoster1;

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Poster-tinted gradient backdrop (#2A0B0E -> #0A0A0B) */}
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="previewTint" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={HOST_COLORS.eventTintRed} stopOpacity="1" />
            <Stop offset="55%" stopColor="#14080A" stopOpacity="1" />
            <Stop offset="100%" stopColor={HOST_COLORS.black} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#previewTint)" />
      </Svg>

      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader onBack={onBack} title="Preview" />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Poster Card with inline edit pencil */}
          <View style={styles.posterWrap}>
            {coverSelected ? (
              <Image source={posterSource} style={styles.posterImg} resizeMode="cover" />
            ) : (
              <View style={styles.noCoverBox}>
                <Text style={styles.noCoverText}>No cover yet</Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.pencilBtn}
              onPress={onFixCover || onEdit}
              activeOpacity={0.85}
            >
              <Ionicons name="pencil" size={14} color={HOST_COLORS.black} />
            </TouchableOpacity>
          </View>

          {/* Title + inline edit pencil */}
          <View style={styles.titleRow}>
            <Text style={styles.eventTitle}>{displayTitle}</Text>
            {onEdit && (
              <TouchableOpacity style={styles.titleEditBtn} onPress={onEdit} activeOpacity={0.8}>
                <Ionicons name="pencil" size={14} color={HOST_COLORS.paper} />
              </TouchableOpacity>
            )}
          </View>
          {crewName ? <Text style={styles.crewByline}>Hosted by {crewName}</Text> : null}

          {/* Detail Pills */}
          {(hasPaceGroups || hasWaiver || Boolean(refundLabel)) && (
            <View style={styles.pillsRow}>
              {hasPaceGroups && (
                <View style={styles.infoPill}>
                  <Text style={styles.infoPillText}>Pace groups set</Text>
                </View>
              )}
              {hasWaiver && (
                <View style={styles.infoPill}>
                  <Text style={styles.infoPillText}>Waiver on</Text>
                </View>
              )}
              {Boolean(refundLabel) && (
                <View style={styles.infoPill}>
                  <Text style={styles.infoPillText}>{refundLabel}</Text>
                </View>
              )}
            </View>
          )}

          {/* Ticket Stub */}
          <HostTicketStubCard
            notchBg="#12080A"
            style={{ marginBottom: 16 }}
            left={
              <View>
                <Text style={styles.stubLabel}>{dateStr || 'Date not set'}</Text>
                <Text style={styles.stubLocation} numberOfLines={1}>
                  {hasLocation ? locationStr : 'Set meeting place'}
                </Text>
              </View>
            }
            right={
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.stubPrice}>{price > 0 ? `₹${price}` : 'FREE'}</Text>
                <Text style={styles.stubSpots}>{capacity} spots</Text>
              </View>
            }
            onPress={!hasLocation ? onFixLocation || onEdit : undefined}
          />

          <Text style={styles.footerNote}>
            {canPublish
              ? 'Public: people see it right away once published.'
              : 'Pick a cover and set the meeting place to publish.'}
          </Text>
        </ScrollView>

        <View style={styles.bottomBar}>
          <HostPillButton
            label={isPublishing ? 'Putting it up...' : 'Put it up'}
            variant="paper"
            loading={isPublishing}
            disabled={!canPublish}
            onPress={async () => {
              if (!canPublish || isPublishing) return;
              setIsPublishing(true);
              try {
                await onPublish();
              } finally {
                setIsPublishing(false);
              }
            }}
          />
        </View>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 },
  posterWrap: {
    width: '100%',
    height: 290,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: HOST_COLORS.card,
    position: 'relative',
    marginBottom: 18,
  },
  posterImg: { width: '100%', height: '100%' },
  noCoverBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  noCoverText: { fontFamily: HOST_FONTS.medium, fontSize: 14, color: HOST_COLORS.grey },
  pencilBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  eventTitle: {
    flex: 1,
    fontFamily: HOST_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: HOST_COLORS.paper,
  },
  titleEditBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(243,244,242,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  crewByline: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 13.5,
    color: HOST_COLORS.grey,
    marginTop: 4,
    marginBottom: 12,
  },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  infoPill: {
    backgroundColor: 'rgba(243,244,242,0.12)',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  infoPillText: { fontFamily: HOST_FONTS.semibold, fontSize: 12, color: HOST_COLORS.paper },
  stubLabel: { fontFamily: HOST_FONTS.bold, fontSize: 14, color: HOST_COLORS.black },
  stubLocation: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12.5,
    color: HOST_COLORS.greyOnPaper,
    marginTop: 2,
  },
  stubPrice: { fontFamily: HOST_FONTS.heading, fontSize: 24, color: HOST_COLORS.black },
  stubSpots: { fontFamily: HOST_FONTS.medium, fontSize: 11.5, color: HOST_COLORS.greyOnPaper },
  footerNote: { fontFamily: HOST_FONTS.regular, fontSize: 12.5, color: HOST_COLORS.grey },
  bottomBar: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 22 },
});
