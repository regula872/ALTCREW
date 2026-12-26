import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Share,
  Linking,
  Alert,
  Image,
  ImageSourcePropType,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');

export interface Screen64ShareStoryProps {
  eventTitle?: string;
  photoUri?: string;
  photoSource?: ImageSourcePropType;
  onBack: () => void;
  onShareComplete?: () => void;
}

export const Screen64ShareStory: React.FC<Screen64ShareStoryProps> = ({
  eventTitle = 'Event',
  photoUri,
  photoSource,
  onBack,
  onShareComplete,
}) => {
  const [format, setFormat] = useState<'story' | 'post' | 'original'>('story');

  const resolvedPreview: ImageSourcePropType = photoSource
    ? photoSource
    : photoUri && (photoUri.startsWith('http') || photoUri.startsWith('file:'))
    ? { uri: photoUri }
    : DiscoverPoster1;

  const handleShareInstagram = async () => {
    try {
      const igUrl = 'instagram-stories://share';
      const canOpen = await Linking.canOpenURL(igUrl).catch(() => false);
      if (canOpen) {
        await Linking.openURL(igUrl);
      } else {
        await Share.share({
          message: `${eventTitle} on AltCrew`,
        });
      }
      if (onShareComplete) onShareComplete();
    } catch {
      Alert.alert('Share to Instagram', 'Ready to share your branded AltCrew moment.');
    }
  };

  const handleSaveToPhone = async () => {
    try {
      await Share.share({
        title: `${eventTitle} (${format})`,
        message: `${eventTitle} on AltCrew${photoUri ? ` — ${photoUri}` : ''}`,
        ...(photoUri ? { url: photoUri } : {}),
      });
      if (onShareComplete) onShareComplete();
    } catch {
      Alert.alert('Save Photo', 'Unable to open system save/share sheet on this device.');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.darkCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="close" size={18} color={ONBOARDING_COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Share or save</Text>
        <View style={styles.topSpacer} />
      </View>

      {/* 3-way Format Toggle: Story | Post | Original */}
      <View style={styles.segmentWrap}>
        {(['story', 'post', 'original'] as const).map((tab) => {
          const active = format === tab;
          const label = tab.charAt(0).toUpperCase() + tab.slice(1);
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              onPress={() => setFormat(tab)}
              activeOpacity={0.85}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Branded Watermark Preview Card */}
      <View style={styles.previewWrap}>
        <View style={styles.previewCard}>
          <Image source={resolvedPreview} style={styles.previewImage} resizeMode="cover" />

          <View style={styles.watermarkBar}>
            <View style={styles.watermarkLeft}>
              <View style={styles.crewWhiteCircle}>
                <Text style={styles.crewInitials}>SC</Text>
              </View>
              <Text style={styles.watermarkTitle} numberOfLines={1}>
                {eventTitle}
              </Text>
            </View>
            <Text style={styles.watermarkBrand}>altcrew</Text>
          </View>
        </View>

        <Text style={styles.footnote}>
          Every save and share carries the crew logo and the altcrew mark. It can't be turned off.
        </Text>
      </View>

      {/* Bottom CTAs */}
      <View style={styles.bottomActions}>
        <TouchableOpacity
          style={styles.whitePillBtn}
          onPress={handleShareInstagram}
          activeOpacity={0.88}
        >
          <Ionicons name="logo-instagram" size={18} color="#090A0D" />
          <Text style={styles.whitePillText}>Share to Instagram</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.darkOutlinedBtn}
          onPress={handleSaveToPhone}
          activeOpacity={0.85}
        >
          <Ionicons name="share-outline" size={18} color={ONBOARDING_COLORS.textPrimary} />
          <Text style={styles.darkOutlinedText}>Save to phone</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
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
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  topSpacer: {
    width: 38,
  },
  segmentWrap: {
    marginHorizontal: 18,
    marginBottom: 18,
    backgroundColor: '#16171C',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    padding: 4,
    flexDirection: 'row',
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: ONBOARDING_COLORS.pillWhite,
  },
  segmentText: {
    color: ONBOARDING_COLORS.textSecondary,
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  segmentTextActive: {
    color: ONBOARDING_COLORS.pillWhiteText,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  previewWrap: {
    flex: 1,
    paddingHorizontal: 18,
  },
  previewCard: {
    width: '86%',
    aspectRatio: 0.94,
    alignSelf: 'center',
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: ONBOARDING_COLORS.surface,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  watermarkBar: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    backgroundColor: 'rgba(12,13,17,0.82)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  watermarkLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  crewWhiteCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crewInitials: {
    color: '#111214',
    fontSize: 9.5,
    fontFamily: ONBOARDING_FONTS.extrabold,
  },
  watermarkTitle: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  watermarkBrand: {
    color: '#C2C4CA',
    fontSize: 11.5,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  footnote: {
    fontSize: 12,
    lineHeight: 17,
    color: ONBOARDING_COLORS.textSecondary,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 18,
  },
  bottomActions: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    gap: 10,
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
  darkOutlinedBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: ONBOARDING_COLORS.surface,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  darkOutlinedText: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
});
