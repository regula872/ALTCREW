import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  StatusBar,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AltCrewLogo } from '../../components/common/AltCrewGraphics';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { resolveMediaUrl } from '../../services/apiClient';
import { shoeLockerStore, promptShoePhotoSource } from './shoeLockerState';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const DiscoverPoster3 = require('../../../assets/discover_poster_3.jpg');

export interface Screen74ShoeHealthProps {
  shoeName?: string;
  currentKm?: number;
  thresholdKm?: number;
  onBack?: () => void;
  onSetReminder?: (km: number) => void;
  onRetirePair?: () => void;
  onNavigateBoard9Screen?: (screenId: string) => void;
}

export const Screen74ShoeHealth: React.FC<Screen74ShoeHealthProps> = ({
  shoeName: propShoeName,
  currentKm: propCurrentKm,
  thresholdKm: propThresholdKm,
  onBack,
  onSetReminder,
  onRetirePair,
  onNavigateBoard9Screen,
}) => {
  const insets = useSafeAreaInsets();
  const [selectedShoe, setSelectedShoe] = useState(() => shoeLockerStore.getSelectedShoe());
  const [todayPhotoUrl, setTodayPhotoUrl] = useState<string | undefined>(undefined);
  const [retiredView, setRetiredView] = useState(false);

  useEffect(() => {
    setSelectedShoe(shoeLockerStore.getSelectedShoe());
    return shoeLockerStore.subscribe(() => {
      setSelectedShoe(shoeLockerStore.getSelectedShoe());
    });
  }, []);

  const displayName = propShoeName || selectedShoe?.name || 'Running pair';
  const currentKm = propCurrentKm ?? selectedShoe?.currentKm ?? 0;
  const thresholdKm = propThresholdKm ?? selectedShoe?.limitKm ?? 600;
  const isTimeToCheck = currentKm >= (selectedShoe?.remindAtKm ?? thresholdKm);
  const dayOneUri = selectedShoe?.photoUrl
    ? resolveMediaUrl(selectedShoe.photoUrl) || selectedShoe.photoUrl
    : undefined;
  const todayUri = todayPhotoUrl
    ? resolveMediaUrl(todayPhotoUrl) || todayPhotoUrl
    : selectedShoe?.todayPhotoUrl
    ? resolveMediaUrl(selectedShoe.todayPhotoUrl) || selectedShoe.todayPhotoUrl
    : undefined;

  const handleMoreKm = () => {
    const nextRemind = Math.max(currentKm + 50, (selectedShoe?.remindAtKm ?? thresholdKm) + 50);
    if (selectedShoe?.id) {
      shoeLockerStore.setReminder(selectedShoe.id, nextRemind);
    }
    Alert.alert(
      'Reminder updated',
      `We will remind you again when ${displayName} reaches ${nextRemind} km.`,
      [{ text: 'OK', onPress: () => onSetReminder?.(nextRemind) }]
    );
  };

  const handleRetireConfirm = () => {
    if (selectedShoe?.id) {
      shoeLockerStore.archiveShoe(selectedShoe.id);
    }
    setRetiredView(true);
  };

  const handleShareRetired = () => {
    Share.share({
      message: `Retired my ${displayName} after ${currentKm} km together on AltCrew!`,
    }).catch(() => {});
  };

  if (retiredView) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="light-content" />

        <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
          <TouchableOpacity
            style={styles.circleBtn}
            onPress={() => {
              if (onRetirePair) onRetirePair();
              else onBack?.();
            }}
          >
            <Ionicons name="close" size={19} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Well worn</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 20 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Warm Off-White Shareable Retired Card */}
          <View style={styles.retiredCard}>
            <View style={styles.retiredBrandRow}>
              <AltCrewLogo size={20} textColor="#0A0A0B" showText />
              <View style={styles.retiredBadge}>
                <Text style={styles.retiredBadgeText}>Retired</Text>
              </View>
            </View>

            <View style={styles.retiredHeroBox}>
              {todayUri || dayOneUri ? (
                <Image
                  source={{ uri: todayUri || dayOneUri }}
                  style={styles.retiredHeroImg}
                  resizeMode="contain"
                />
              ) : (
                <Ionicons name="footsteps-outline" size={64} color="rgba(10,10,11,0.35)" />
              )}
            </View>

            <Text style={styles.retiredPairName}>{displayName}</Text>

            {/* 3-Column Stats */}
            <View style={styles.retiredStatsStrip}>
              <View style={styles.retiredStatCol}>
                <Text style={styles.retiredStatVal}>{currentKm}</Text>
                <Text style={styles.retiredStatLabel}>km together</Text>
              </View>
              <View style={styles.retiredStatDivider} />
              <View style={styles.retiredStatCol}>
                <Text style={styles.retiredStatVal}>{Math.max(1, Math.round(currentKm / 10))}</Text>
                <Text style={styles.retiredStatLabel}>events</Text>
              </View>
              <View style={styles.retiredStatDivider} />
              <View style={styles.retiredStatCol}>
                <Text style={styles.retiredStatVal}>2026</Text>
                <Text style={styles.retiredStatLabel}>season</Text>
              </View>
            </View>

            {/* Mini Poster Strip */}
            <View style={styles.miniPosterStrip}>
              <Image source={DiscoverPoster1} style={styles.miniPoster} />
              <Image source={DiscoverPoster2} style={styles.miniPoster} />
              <Image source={DiscoverPoster3} style={styles.miniPoster} />
            </View>
          </View>

          <View style={styles.dualBottomRow}>
            <TouchableOpacity style={styles.darkPillBtn} onPress={handleShareRetired}>
              <Ionicons name="share-outline" size={16} color="#FFFFFF" />
              <Text style={styles.darkPillText}>Share</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.whitePillBtn}
              onPress={() => {
                if (onNavigateBoard9Screen) onNavigateBoard9Screen('72_add_pair');
                else if (onRetirePair) onRetirePair();
                else onBack?.();
              }}
            >
              <Text style={styles.whitePillText}>Add a new pair</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <TouchableOpacity style={styles.circleBtn} onPress={onBack} activeOpacity={0.82}>
          <Ionicons name="chevron-back" size={19} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {displayName}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Side-by-Side Comparison Cards */}
        <View style={styles.compareRow}>
          <View style={[styles.compareCard, { backgroundColor: '#DCE7ED' }]}>
            <View style={styles.compareBadge}>
              <Text style={styles.compareBadgeText}>Day one</Text>
            </View>
            {dayOneUri ? (
              <Image source={{ uri: dayOneUri }} style={styles.compareImg} resizeMode="contain" />
            ) : (
              <Ionicons name="footsteps-outline" size={48} color="rgba(10,10,11,0.35)" />
            )}
            <Text style={styles.compareKmText}>0 km</Text>
          </View>

          <TouchableOpacity
            style={[styles.compareCard, { backgroundColor: '#17191F' }]}
            activeOpacity={0.86}
            onPress={() =>
              promptShoePhotoSource((url) => {
                setTodayPhotoUrl(url);
                if (selectedShoe?.id) shoeLockerStore.updateTodayPhoto(selectedShoe.id, url);
              })
            }
          >
            <View style={[styles.compareBadge, { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
              <Text style={[styles.compareBadgeText, { color: '#FFFFFF' }]}>Today</Text>
            </View>
            {todayUri ? (
              <Image source={{ uri: todayUri }} style={styles.compareImg} resizeMode="contain" />
            ) : (
              <View style={styles.addNowCircleWrap}>
                <View style={styles.addNowCircle}>
                  <Ionicons name="camera-outline" size={22} color="#FFFFFF" />
                </View>
                <Text style={styles.addNowText}>Add a photo of them now</Text>
              </View>
            )}
            <Text style={[styles.compareKmText, { color: '#FFFFFF' }]}>{currentKm} km</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.mainHeading}>
          {isTimeToCheck
            ? `${currentKm} km. Time to check them.`
            : `${currentKm} km. Still going strong.`}
        </Text>
        <Text style={styles.bodyCopy}>
          Most pairs last 500 to 800 km. Have a look at yours, then you decide.
        </Text>

        {/* Bottom 2-Column Pills */}
        <View style={styles.dualBottomRow}>
          <TouchableOpacity
            style={styles.darkPillBtn}
            onPress={handleMoreKm}
            activeOpacity={0.85}
          >
            <Text style={styles.darkPillText}>50 more km</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.whitePillBtn}
            onPress={handleRetireConfirm}
            activeOpacity={0.88}
          >
            <Text style={styles.whitePillText}>Retire them</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0A0A0B' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#252832',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  compareRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  compareCard: {
    flex: 1,
    height: 270,
    borderRadius: 22,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#252832',
  },
  compareBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(10,10,11,0.1)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  compareBadgeText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 11,
    color: '#0A0A0B',
  },
  compareImg: {
    width: '92%',
    height: 150,
  },
  addNowCircleWrap: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 6,
  },
  addNowCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#252832',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addNowText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 11.5,
    color: '#8E929B',
    textAlign: 'center',
  },
  compareKmText: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 18,
    color: '#0A0A0B',
  },
  mainHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    lineHeight: 33,
    color: '#FFFFFF',
    marginBottom: 8,
  },
  bodyCopy: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: '#8E929B',
    marginBottom: 28,
  },
  dualBottomRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  darkPillBtn: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#2B2F3A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  darkPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  whitePillBtn: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whitePillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#0A0A0B',
  },
  retiredCard: {
    backgroundColor: '#F5F4F0',
    borderRadius: 26,
    padding: 20,
    marginBottom: 18,
  },
  retiredBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  retiredBadge: {
    backgroundColor: '#0A0A0B',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  retiredBadgeText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 11,
    color: '#FFFFFF',
  },
  retiredHeroBox: {
    height: 170,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  retiredHeroImg: {
    width: '90%',
    height: '100%',
  },
  retiredPairName: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#0A0A0B',
    textAlign: 'center',
    marginBottom: 14,
  },
  retiredStatsStrip: {
    flexDirection: 'row',
    backgroundColor: '#EAE8E2',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  retiredStatCol: {
    flex: 1,
    alignItems: 'center',
  },
  retiredStatDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(10,10,11,0.12)',
  },
  retiredStatVal: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 20,
    color: '#0A0A0B',
  },
  retiredStatLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11,
    color: '#63625C',
  },
  miniPosterStrip: {
    flexDirection: 'row',
    gap: 8,
  },
  miniPoster: {
    flex: 1,
    height: 66,
    borderRadius: 12,
  },
});
