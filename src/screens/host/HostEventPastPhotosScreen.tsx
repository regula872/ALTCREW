import React, { useCallback, useState } from 'react';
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

export interface HostEventPastPhotosScreenProps {
  initialPhotos?: string[];
  eventName?: string;
  onBack: () => void;
  onExitBuilder?: () => void;
  onDeleteDraft?: () => void;
  onNext: (photos: string[]) => void;
  onSkip?: () => void;
}

export const HostEventPastPhotosScreen: React.FC<HostEventPastPhotosScreenProps> = ({
  initialPhotos = [],
  eventName,
  onBack,
  onExitBuilder,
  onDeleteDraft,
  onNext,
  onSkip,
}) => {
  const [photos, setPhotos] = useState<string[]>(initialPhotos);

  const pickPhotos = useCallback(async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission needed',
          'Photo library access is required to choose past event photos.'
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 25,
        quality: 0.72,
        base64: true,
      });
      if (!result.canceled && result.assets?.length) {
        const uris = result.assets
          .map((a) => (a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri))
          .filter(Boolean);
        setPhotos((prev) => Array.from(new Set([...prev, ...uris])).slice(0, 30));
      }
    } catch {
      Alert.alert('Upload', 'Could not open your photo library.');
    }
  }, []);

  const removePhotoAt = (idx: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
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
          {photos.length === 0 ? (
            /* H26b: Past event photos empty state */
            <View>
              <Text style={styles.heading}>Past event photos</Text>
              <Text style={styles.subtitle}>
                They show on your event page once it&apos;s live. People book more when they can see what a morning with you looks like.
              </Text>

              <TouchableOpacity
                onPress={pickPhotos}
                activeOpacity={0.86}
                style={styles.uploadDropCard}
              >
                <Ionicons name="images-outline" size={26} color="#111214" />
                <Text style={styles.uploadDropText}>Up to 30, from your phone</Text>
              </TouchableOpacity>

              <Text style={styles.captionText}>
                Only photos you took or are allowed to share.
              </Text>
            </View>
          ) : (
            /* H26c: Past photos picked */
            <View>
              <Text style={styles.heading}>
                {photos.length} {photos.length === 1 ? 'photo' : 'photos'} added
              </Text>

              <View style={styles.photosGrid}>
                {photos.map((uri, idx) => (
                  <TouchableOpacity
                    key={`${uri}-${idx}`}
                    onLongPress={() => removePhotoAt(idx)}
                    activeOpacity={0.9}
                    style={styles.photoCell}
                  >
                    <Image source={{ uri }} style={styles.photoImg} resizeMode="cover" />
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                onPress={pickPhotos}
                activeOpacity={0.86}
                style={styles.addMorePill}
              >
                <Ionicons name="add" size={18} color="#111214" />
                <Text style={styles.addMoreText}>Add more</Text>
              </TouchableOpacity>

              <Text style={styles.captionText}>
                They appear under &quot;Past events&quot; on the event page. People in them can ask you to take them down.
              </Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.bottomBar}>
          {photos.length === 0 ? (
            <>
              <TouchableOpacity
                onPress={pickPhotos}
                activeOpacity={0.88}
                style={styles.blackPillBtn}
              >
                <Text style={styles.blackPillText}>Choose photos</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  if (onSkip) onSkip();
                  else onNext([]);
                }}
                activeOpacity={0.75}
                style={styles.skipBtn}
              >
                <Text style={styles.skipText}>Skip for now</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              onPress={() => onNext(photos)}
              activeOpacity={0.88}
              style={styles.blackPillBtn}
            >
              <Text style={styles.blackPillText}>Next</Text>
            </TouchableOpacity>
          )}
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
    marginBottom: 12,
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#B9BCBF',
    marginBottom: 20,
  },
  uploadDropCard: {
    height: 170,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  uploadDropText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
  },
  captionText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: '#B9BCBF',
    marginTop: 12,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
    marginBottom: 14,
  },
  photoCell: {
    width: '31.6%',
    aspectRatio: 1,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#E5E3DB',
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  addMorePill: {
    height: 48,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addMoreText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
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
  skipBtn: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 4,
  },
  skipText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#F3F4F2',
    textDecorationLine: 'underline',
  },
});
