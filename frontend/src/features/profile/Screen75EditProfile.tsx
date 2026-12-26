import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  StatusBar,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { resolveMediaUrl } from '../../services/apiClient';
import { STONE_BG } from '../tickets/BookingConfirmationViews';

export interface Screen75EditProfileProps {
  initialName?: string;
  initialPhone?: string;
  initialInterests?: string[];
  initialAvatarUri?: string | null;
  onBack?: () => void;
  onSave?: (name: string, interests: string[], avatarUri?: string | null) => Promise<void> | void;
  onNavigateBoard9Screen?: (screenId: string) => void;
}

const DEFAULT_INTERESTS = ['Running', 'Trekking', 'Yoga'];
const EXTRA_INTERESTS = ['Cycling', 'Swimming', 'Trail Running'];

export const Screen75EditProfile: React.FC<Screen75EditProfileProps> = ({
  initialName = '',
  initialPhone = '',
  initialInterests = [],
  initialAvatarUri = null,
  onBack,
  onSave,
  onNavigateBoard9Screen,
}) => {
  const [name, setName] = useState(
    initialName ? initialName.charAt(0).toUpperCase() + initialName.slice(1).toLowerCase() : ''
  );
  const [phoneDigits, setPhoneDigits] = useState(
    initialPhone ? initialPhone.replace(/^\+91\s*/, '') : ''
  );
  const [interests, setInterests] = useState<string[]>(initialInterests);
  const [availableTags, setAvailableTags] = useState<string[]>(() =>
    Array.from(new Set([...DEFAULT_INTERESTS, ...initialInterests]))
  );
  const [avatarUri, setAvatarUri] = useState<string | null>(initialAvatarUri || null);
  const [imageLoadError, setImageLoadError] = useState(false);
  const [isPickingPhoto, setIsPickingPhoto] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setAvatarUri(initialAvatarUri || null);
    setImageLoadError(false);
  }, [initialAvatarUri]);

  const toDataUrlFromUri = async (uri: string): Promise<string> => {
    if (uri.startsWith('data:image/')) return uri;
    try {
      const resp = await fetch(uri);
      const blob = await resp.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      if (dataUrl.startsWith('data:image/')) return dataUrl;
    } catch {}
    return uri;
  };

  const pickViaHtmlInput = (): Promise<string | null> => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      let settled = false;
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) {
          settled = true;
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          settled = true;
          resolve(typeof reader.result === 'string' ? reader.result : null);
        };
        reader.onerror = () => {
          settled = true;
          resolve(null);
        };
        reader.readAsDataURL(file);
      };
      const onFocus = () => {
        setTimeout(() => {
          if (!settled) resolve(null);
        }, 500);
      };
      window.addEventListener('focus', onFocus, { once: true });
      input.click();
    });
  };

  const toggleInterest = (tag: string) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handlePickPhoto = async () => {
    if (isPickingPhoto) return;
    setIsPickingPhoto(true);
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission needed', 'Photo library access is required to change your photo.');
          return;
        }
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: Platform.OS !== 'web',
        aspect: [1, 1],
        quality: 0.72,
        base64: true,
      });

      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        if (asset.base64) {
          const mime = asset.mimeType || 'image/jpeg';
          setImageLoadError(false);
          setAvatarUri(`data:${mime};base64,${asset.base64}`);
        } else if (asset.uri) {
          const converted = await toDataUrlFromUri(asset.uri);
          setImageLoadError(false);
          setAvatarUri(converted);
        }
      }
    } catch {
      if (Platform.OS === 'web') {
        const fallbackUri = await pickViaHtmlInput();
        if (fallbackUri) {
          setAvatarUri(fallbackUri);
          return;
        }
      }
      Alert.alert('Photo', 'Could not open your photo library.');
    } finally {
      setIsPickingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    setAvatarUri('');
  };

  const handleEditInterests = () => {
    const nextExtra = EXTRA_INTERESTS.find((item) => !availableTags.includes(item));
    if (nextExtra) {
      setAvailableTags((prev) => Array.from(new Set([...prev, nextExtra])));
      setInterests((prev) => Array.from(new Set([...prev, nextExtra])));
    } else {
      onNavigateBoard9Screen?.('03_pick_activities');
    }
  };

  const handleSave = async () => {
    if (isSaving) return;
    if (onSave) {
      setIsSaving(true);
      try {
        await onSave(name.trim(), interests, avatarUri);
      } finally {
        setIsSaving(false);
      }
    } else if (onBack) {
      onBack();
    }
  };

  const resolvedAvatar = resolveMediaUrl(avatarUri);
  const avatarInitial = (name || initialName || '').trim().charAt(0).toUpperCase();

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.whiteCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color="#111214" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit profile</Text>
        <View style={styles.topSpacer} />
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Avatar & Change Photo */}
        <View style={styles.avatarBlock}>
          <TouchableOpacity
            onPress={handlePickPhoto}
            activeOpacity={0.82}
            disabled={isPickingPhoto}
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
          >
            {resolvedAvatar && !imageLoadError ? (
              <Image
                source={{ uri: resolvedAvatar }}
                style={styles.avatarCircle}
                resizeMode="cover"
                onError={() => setImageLoadError(true)}
              />
            ) : (
              <View style={[styles.avatarCircle, styles.avatarPlaceholder]}>
                {avatarInitial ? (
                  <Text style={styles.avatarInitialText}>{avatarInitial}</Text>
                ) : (
                  <Ionicons name="person-outline" size={32} color="#6F6E6A" />
                )}
              </View>
            )}
          </TouchableOpacity>
          <View style={styles.photoActionsRow}>
            <TouchableOpacity onPress={handlePickPhoto} activeOpacity={0.75} disabled={isPickingPhoto}>
              <Text style={styles.changePhotoText}>
                {isPickingPhoto ? 'Opening photos...' : resolvedAvatar ? 'Change photo' : 'Add photo'}
              </Text>
            </TouchableOpacity>
            {Boolean(resolvedAvatar) && (
              <>
                <Text style={styles.photoActionDot}>·</Text>
                <TouchableOpacity onPress={handleRemovePhoto} activeOpacity={0.75}>
                  <Text style={styles.removePhotoText}>Remove</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        <Text style={styles.fieldLabel}>First name</Text>
        <TextInput
          style={styles.whiteInput}
          value={name}
          onChangeText={setName}
          placeholder="First name"
          placeholderTextColor="#9A9994"
        />

        <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Phone</Text>
        <View style={styles.phoneInputCard}>
          <Text style={styles.phonePrefix}>+91</Text>
          <TextInput
            style={styles.phoneInput}
            value={phoneDigits}
            editable={false}
            placeholder="Enter 10-digit number"
            placeholderTextColor="#9A9994"
          />
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Phone verification', 'OTP verification is required to switch numbers.')
            }
            activeOpacity={0.75}
          >
            <Text style={styles.changePhoneText}>Change</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.fieldLabel, { marginTop: 18 }]}>What moves you</Text>
        <View style={styles.pillsWrap}>
          {availableTags.map((tag, idx) => {
            const active = interests.includes(tag);
            return (
              <TouchableOpacity
                key={`${tag}-${idx}`}
                style={[styles.activityPill, active && styles.activityPillActive]}
                onPress={() => toggleInterest(tag)}
                activeOpacity={0.82}
              >
                <Text style={[styles.activityPillText, active && styles.activityPillTextActive]}>
                  {tag}
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            style={styles.activityEditPill}
            onPress={handleEditInterests}
            activeOpacity={0.82}
          >
            <Text style={styles.activityEditText}>+ Edit</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={styles.bottomActions}>
        <TouchableOpacity
          style={[styles.blackPillBtn, isSaving && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={isSaving}
          activeOpacity={0.88}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.blackPillText}>Save</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.deleteLinkWrap}
          onPress={() => onNavigateBoard9Screen?.('77_delete_account')}
          activeOpacity={0.75}
        >
          <Text style={styles.deleteLinkText}>Delete account</Text>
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
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
  },
  whiteCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  topSpacer: {
    width: 36,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
  },
  avatarBlock: {
    alignItems: 'center',
    marginBottom: 22,
  },
  avatarCircle: {
    width: 86,
    height: 86,
    borderRadius: 43,
    marginBottom: 10,
    backgroundColor: '#E5E3DC',
  },
  avatarPlaceholder: {
    backgroundColor: '#E5E3DC',
    borderWidth: 1,
    borderColor: '#D4D2CA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitialText: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 30,
    color: '#111214',
  },
  photoActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  photoActionDot: {
    fontSize: 13,
    color: '#8C8B86',
  },
  removePhotoText: {
    fontSize: 13,
    color: '#B43C3C',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  changePhotoText: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    textDecorationLine: 'underline',
  },
  fieldLabel: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.bold,
    marginBottom: 8,
  },
  whiteInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    height: 50,
    paddingHorizontal: 14,
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  phoneInputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    height: 50,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  phonePrefix: {
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  phoneInput: {
    flex: 1,
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  changePhoneText: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  pillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  activityPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  activityPillActive: {
    backgroundColor: '#111214',
  },
  activityPillText: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  activityPillTextActive: {
    color: '#FFFFFF',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  activityEditPill: {
    backgroundColor: '#E8E7E1',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  activityEditText: {
    fontSize: 13,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.semibold,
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
  deleteLinkWrap: {
    alignSelf: 'center',
  },
  deleteLinkText: {
    fontSize: 13.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.semibold,
    textDecorationLine: 'underline',
  },
});
