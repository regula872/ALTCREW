import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  Alert,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {
  AuthOnboardingHeader,
  ONBOARDING_FONTS,
} from './AuthOnboardingHeader';
import { OnboardingReveal } from './OnboardingMotion';
import { getActivityEmoji } from './Screen06Activities';

export interface Screen05PhotoProps {
  userName?: string;
  initialPhotoUri?: string;
  selectedActivities?: string[];
  onBack: () => void;
  onSkip: () => void;
  onSubmit: (photoUri: string) => void;
}

export const Screen05Photo: React.FC<Screen05PhotoProps> = ({
  userName = '',
  initialPhotoUri,
  selectedActivities = [],
  onBack,
  onSkip,
  onSubmit,
}) => {
  const [photoUri, setPhotoUri] = useState<string | undefined>(initialPhotoUri);
  const [sheetVisible, setSheetVisible] = useState(false);

  const handlePickFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Please allow gallery access to choose a profile photo.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.72,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const nextUri = asset.base64
          ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
          : asset.uri;
        setPhotoUri(nextUri);
        setSheetVisible(false);
      }
    } catch {
      setSheetVisible(false);
      Alert.alert('Photo', 'Could not open your photo library.');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Please allow camera access to take a photo.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.72,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const nextUri = asset.base64
          ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
          : asset.uri;
        setPhotoUri(nextUri);
        setSheetVisible(false);
      }
    } catch {
      setSheetVisible(false);
      Alert.alert('Camera', 'Could not open your camera.');
    }
  };

  const handleContinue = () => {
    if (photoUri) onSubmit(photoUri);
    else onSkip();
  };

  const displayActivities = (selectedActivities || []).slice(0, 3);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* Hanging Lanyard Strap */}
        <View style={styles.lanyardStrapWrap} pointerEvents="none">
          <View style={styles.lanyardStrap} />
        </View>

        <AuthOnboardingHeader currentStep={6} totalSteps={6} onBack={onBack} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {/* Full Hanging White Pass Preview Card */}
          <OnboardingReveal index={0}>
            <View style={styles.passCard}>
              <View style={styles.lanyardSlotCutout} />

              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => setSheetVisible(true)}
                style={styles.photoArea}
                accessibilityRole="button"
                accessibilityLabel="Choose profile photo"
              >
                {photoUri ? (
                  <Image source={{ uri: photoUri }} style={styles.fullBleedPhoto} resizeMode="cover" />
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <Ionicons name="camera-outline" size={32} color="#6D6C67" />
                    <Text style={styles.photoPlaceholderText}>Tap to add photo</Text>
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.passBody}>
                <Text style={styles.passName} numberOfLines={1}>
                  {userName.trim() || 'Your name'}
                </Text>

                {displayActivities.length > 0 && (
                  <View style={styles.passActivitiesRow}>
                    {displayActivities.map((act) => (
                      <View key={act} style={styles.passActivityPill}>
                        <Text style={styles.passActivityText}>
                          {getActivityEmoji(act)} {act}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.passFooterRow}>
                  <Text style={styles.passWordmark}>altcrew</Text>
                  <Text style={styles.passGuestText}>Guest</Text>
                </View>
              </View>
            </View>
          </OnboardingReveal>

          <OnboardingReveal index={1}>
            <Text style={styles.title}>That&apos;s you</Text>
            <Text style={styles.subtitle}>
              Hosts and people at your pace will see you like this.
            </Text>
          </OnboardingReveal>

          <View style={styles.bottomSpacer} />

          <OnboardingReveal index={2}>
            <TouchableOpacity
              onPress={handleContinue}
              activeOpacity={0.88}
              style={styles.primaryPill}
            >
              <Text style={styles.primaryPillText}>Continue</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setSheetVisible(true)}
              activeOpacity={0.75}
              style={styles.changePhotoBtn}
            >
              <Text style={styles.changePhotoText}>
                {photoUri ? 'Change photo' : 'Add photo'}
              </Text>
            </TouchableOpacity>
          </OnboardingReveal>
        </ScrollView>
      </View>

      {/* Photo Picker Modal */}
      <Modal
        visible={sheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSheetVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.flexOne} onPress={() => setSheetVisible(false)} />
          <View style={styles.sheetCard}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Profile photo</Text>

            <TouchableOpacity
              style={styles.sheetActionBtn}
              onPress={handlePickFromGallery}
              activeOpacity={0.85}
            >
              <Ionicons name="image-outline" size={20} color="#FFFFFF" />
              <Text style={styles.sheetActionText}>Choose from gallery</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetActionBtn}
              onPress={handleTakePhoto}
              activeOpacity={0.85}
            >
              <Ionicons name="camera-outline" size={20} color="#FFFFFF" />
              <Text style={styles.sheetActionText}>Take a photo</Text>
            </TouchableOpacity>

            {photoUri && (
              <TouchableOpacity
                style={styles.sheetActionBtn}
                onPress={() => {
                  setPhotoUri(undefined);
                  setSheetVisible(false);
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="trash-outline" size={20} color="#E06C65" />
                <Text style={[styles.sheetActionText, { color: '#E06C65' }]}>Remove photo</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  flexOne: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  lanyardStrapWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 0,
  },
  lanyardStrap: {
    width: 24,
    height: 92,
    backgroundColor: '#1B1D24',
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingBottom: 24,
  },
  passCard: {
    backgroundColor: '#F6F5F2',
    borderRadius: 24,
    padding: 14,
    marginBottom: 24,
  },
  lanyardSlotCutout: {
    alignSelf: 'center',
    width: 44,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0A0A0B',
    marginBottom: 12,
  },
  photoArea: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#E5E3DC',
    marginBottom: 14,
  },
  fullBleedPhoto: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  photoPlaceholderText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: '#6D6C67',
  },
  passBody: {
    paddingHorizontal: 4,
  },
  passName: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#0A0A0B',
    marginBottom: 8,
  },
  passActivitiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  passActivityPill: {
    backgroundColor: '#E7E5DE',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  passActivityText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12,
    color: '#0A0A0B',
  },
  passFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E3DC',
  },
  passWordmark: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 16,
    color: '#0A0A0B',
  },
  passGuestText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 11.5,
    color: '#6D6C67',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 30,
    lineHeight: 34,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    color: '#8E929B',
    textAlign: 'center',
  },
  bottomSpacer: {
    flex: 1,
    minHeight: 22,
  },
  primaryPill: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#0A0A0B',
  },
  changePhotoBtn: {
    alignSelf: 'center',
    paddingVertical: 14,
  },
  changePhotoText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14,
    color: '#FFFFFF',
    textDecorationLine: 'underline',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#15171C',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
    gap: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#363A45',
    marginBottom: 6,
  },
  sheetTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  sheetActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#1E2128',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  sheetActionText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 15,
    color: '#FFFFFF',
  },
});
