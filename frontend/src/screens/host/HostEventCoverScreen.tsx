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
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { EventBuilderHeader, STONE_BG } from './EventBuilderHeader';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const DiscoverPoster3 = require('../../../assets/discover_poster_3.jpg');
const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');
const HostWelcomeHero = require('../../../assets/host_welcome_hero.jpg');

export type CoverTheme = 'orange' | 'cobalt' | 'green' | 'pink' | 'gray';

export interface HostEventCoverScreenProps {
  eventName?: string;
  dateTime?: string;
  initialTheme?: CoverTheme;
  initialCoverUri?: string | null;
  onBack: () => void;
  onExitBuilder?: () => void;
  onDeleteDraft?: () => void;
  onNext: (theme: CoverTheme, customUri?: string | null) => void;
  onQuickPublish?: (theme: CoverTheme, customUri?: string | null) => void;
  onOpenPhotoPicker?: () => void;
  onOpenPastPhotos?: (theme: CoverTheme, customUri?: string | null) => void;
}

const COVER_OPTIONS: { id: CoverTheme; image: any }[] = [
  { id: 'orange', image: DiscoverPoster1 },
  { id: 'cobalt', image: DiscoverPoster2 },
  { id: 'green', image: DiscoverPoster3 },
  { id: 'pink', image: WelcomeCollageImg },
  { id: 'gray', image: HostWelcomeHero },
];

export const HostEventCoverScreen: React.FC<HostEventCoverScreenProps> = ({
  eventName,
  initialTheme = 'orange',
  initialCoverUri = null,
  onBack,
  onExitBuilder,
  onDeleteDraft,
  onNext,
  onOpenPastPhotos,
}) => {
  const [selectedTheme, setSelectedTheme] = useState<CoverTheme>(initialTheme || 'orange');
  const [customUri, setCustomUri] = useState<string | null>(initialCoverUri);

  const handleUploadCover = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission needed',
          'Photo library access is required to upload a cover image.'
        );
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.72,
        base64: true,
      });
      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        let nextUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        if (nextUri && nextUri.startsWith('blob:') && typeof fetch !== 'undefined' && typeof FileReader !== 'undefined') {
          try {
            const blob = await (await fetch(nextUri)).blob();
            nextUri = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(String(reader.result || asset.uri));
              reader.onerror = reject;
              reader.readAsDataURL(blob);
            });
          } catch {}
        }
        setCustomUri(nextUri);
      }
    } catch {
      Alert.alert('Upload', 'Could not open photo library.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        <EventBuilderHeader
          currentStep={6}
          totalSteps={8}
          onBack={onBack}
          onExitBuilder={onExitBuilder}
          onDeleteDraft={onDeleteDraft}
          eventName={eventName}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>Pick a cover</Text>
          <Text style={styles.subtitle}>Choose one, or upload your own photo.</Text>

          {/* 3x2 Cover Grid */}
          <View style={styles.gridWrap}>
            {COVER_OPTIONS.map((opt) => {
              const isSelected = !customUri && selectedTheme === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => {
                    setCustomUri(null);
                    setSelectedTheme(opt.id);
                  }}
                  activeOpacity={0.88}
                  style={[styles.gridTile, isSelected && styles.gridTileSelected]}
                >
                  <Image source={opt.image} style={styles.tileImage} resizeMode="cover" />
                  {isSelected && (
                    <View style={styles.checkBadge}>
                      <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}

            {/* 6th Tile: Upload */}
            <TouchableOpacity
              onPress={handleUploadCover}
              activeOpacity={0.85}
              style={[
                styles.gridTile,
                styles.uploadTile,
                Boolean(customUri) && styles.gridTileSelected,
              ]}
            >
              {customUri ? (
                <>
                  <Image source={{ uri: customUri }} style={styles.tileImage} resizeMode="cover" />
                  <View style={styles.checkBadge}>
                    <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                  </View>
                </>
              ) : (
                <View style={styles.uploadInner}>
                  <Ionicons name="share-outline" size={20} color="#F3F4F2" />
                  <Text style={styles.uploadText}>Upload</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.captionText}>
            This shows on your event page and when people share it.
          </Text>

          {/* Add past event photos card */}
          <TouchableOpacity
            onPress={() => {
              if (onOpenPastPhotos) onOpenPastPhotos(selectedTheme, customUri);
              else onNext(selectedTheme, customUri);
            }}
            activeOpacity={0.86}
            style={styles.pastPhotosCard}
          >
            <Ionicons name="images-outline" size={20} color="#111214" style={{ marginRight: 12 }} />
            <View style={styles.pastPhotosCopy}>
              <Text style={styles.pastPhotosTitle}>Add past event photos</Text>
              <Text style={styles.pastPhotosSub}>
                Optional. People book more when they can see it.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#6D6C67" />
          </TouchableOpacity>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => onNext(selectedTheme, customUri)}
            activeOpacity={0.88}
            style={styles.blackPillBtn}
          >
            <Text style={styles.blackPillText}>Next</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  container: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: '#F3F4F2',
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: '#B9BCBF',
    marginTop: 6,
    marginBottom: 18,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  gridTile: {
    width: '31.5%',
    aspectRatio: 0.85,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#1D1D1F',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  gridTileSelected: {
    borderColor: '#F3F4F2',
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  checkBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTile: {
    backgroundColor: '#1D1D1F',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(243,244,242,0.36)',
  },
  uploadInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  uploadText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#F3F4F2',
  },
  captionText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#B9BCBF',
    marginTop: 12,
    marginBottom: 16,
  },
  pastPhotosCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  pastPhotosCopy: {
    flex: 1,
    paddingRight: 8,
  },
  pastPhotosTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
  },
  pastPhotosSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
  },
  blackPillBtn: {
    height: 56,
    borderRadius: 999,
    backgroundColor: '#F3F4F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15.5,
    color: '#0A0A0B',
  },
});
