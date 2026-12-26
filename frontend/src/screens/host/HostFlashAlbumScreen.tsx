import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';
import { albumService } from '../../services/albumService';
import { resolveMediaUrl } from '../../services/apiClient';
import {
  ALTRCEW_INSTAGRAM_HANDLE,
  buildPublicRsvpUrl,
  shareToInstagramStory,
} from '../../services/instagramService';
import { AlbumPhoto } from '../../types';
import { FlashAlbumRemovalRequest } from './HostFlashAlbumRemovalRequestsScreen';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const DiscoverPoster3 = require('../../../assets/discover_poster_3.jpg');
const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');
const HostWelcomeHero = require('../../../assets/host_welcome_hero.jpg');
const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');

const FALLBACK_POSTERS = [
  DiscoverPoster2,
  DiscoverPoster3,
  DiscoverPoster1,
  WelcomeCollageImg,
  HostWelcomeHero,
  RunnerSunriseBg,
];

function formatCountdown(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}

const formatEventLabel = (raw: string): string => {
  const cleaned = (raw || 'Event').replace(/\n/g, ' ').trim();
  if (!cleaned) return 'Event';
  if (cleaned === cleaned.toUpperCase()) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
  }
  return cleaned;
};

export interface HostFlashAlbumScreenProps {
  eventId?: string;
  eventName?: string;
  checkedInCount?: number;
  removalRequests?: FlashAlbumRemovalRequest[];
  onBack: () => void;
  onOpenRemovalRequests: () => void;
  onRemovalRequestsChange?: (requests: FlashAlbumRemovalRequest[]) => void;
}

export const HostFlashAlbumScreen: React.FC<HostFlashAlbumScreenProps> = ({
  eventId = '',
  eventName = '',
  checkedInCount = 0,
  removalRequests: removalRequestsProp,
  onBack,
  onOpenRemovalRequests,
  onRemovalRequestsChange,
}) => {
  const [photos, setPhotos] = useState<AlbumPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(21 * 3600 + 14 * 60);
  const [localRequests, setLocalRequests] = useState<FlashAlbumRemovalRequest[]>(
    removalRequestsProp ?? []
  );
  const [deleteTarget, setDeleteTarget] = useState<AlbumPhoto | null>(null);
  const [uploading, setUploading] = useState(false);

  const removalRequests = removalRequestsProp ?? localRequests;
  const pendingPhotoIds = useMemo(
    () => new Set(removalRequests.map((r) => r.photoId)),
    [removalRequests]
  );

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    try {
      const fetched = eventId ? await albumService.getPhotos(eventId) : [];
      setPhotos(fetched);
      if (eventId) {
        const removals = await albumService.getRemovalRequests(eventId);
        if (onRemovalRequestsChange) onRemovalRequestsChange(removals);
        else setLocalRequests(removals);
      }
    } finally {
      setLoading(false);
    }
  }, [eventId, onRemovalRequestsChange]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const updateRequests = (next: FlashAlbumRemovalRequest[]) => {
    if (onRemovalRequestsChange) onRemovalRequestsChange(next);
    else setLocalRequests(next);
  };

  const handleAddPhotos = async () => {
    if (!eventId || uploading) return;
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Photo library access is required to add event photos.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 25,
        quality: 0.6,
        base64: true,
      });
      if (!res.canceled && res.assets?.length) {
        setUploading(true);
        const uris = res.assets
          .map((a) => (a.base64 ? `data:image/jpeg;base64,${a.base64}` : a.uri))
          .filter(Boolean);
        const result = await albumService.uploadBatch(eventId, 'usr_host', 'Host', uris);
        if (result?.uploaded?.length) {
          setPhotos((prev) => [...result.uploaded, ...prev]);
        }
      }
    } catch (err: any) {
      Alert.alert('Upload', err?.message || 'Could not upload photos right now.');
    } finally {
      setUploading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await albumService.deletePhoto(deleteTarget.id, eventId);
    setPhotos((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    updateRequests(removalRequests.filter((r) => r.photoId !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const handleShareInstagram = async () => {
    try {
      const trackingUrl = buildPublicRsvpUrl(displayEventName, 'ig_story');
      const caption = `⚡ ${displayEventName.toUpperCase()} — Flash Album\n📸 ${displayPhotoTotal} photos from ${displayCheckedIn} people checked in\n🔗 ${trackingUrl}\n\nTag ${ALTRCEW_INSTAGRAM_HANDLE} to get featured!\n#AltCrew #FlashAlbum`;
      const result = await shareToInstagramStory(caption, trackingUrl);
      if (result?.message) {
        Alert.alert('Share to Instagram', result.message);
      }
    } catch {
      Alert.alert('Share to Instagram', 'Could not open Instagram right now.');
    }
  };

  const openCount = removalRequests.length;
  const displayEventName = formatEventLabel(eventName);
  const displayCheckedIn = checkedInCount;
  const displayPhotoTotal = photos.length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.82}
            style={styles.backCircleBtn}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.countdownWrap}>
            <Text style={styles.closesInLabel}>Closes in</Text>
            <Text style={styles.countdownVal}>{formatCountdown(secondsLeft)}</Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>Flash album</Text>
          <Text style={styles.subtitle}>
            {displayEventName}. {displayPhotoTotal} photos and videos from {displayCheckedIn} people checked in
          </Text>

          {/* Removal Requests White Card */}
          <TouchableOpacity
            onPress={onOpenRemovalRequests}
            activeOpacity={0.88}
            style={styles.requestsCard}
          >
            <View style={styles.reqCountBadge}>
              <Text style={styles.reqCountText}>{openCount}</Text>
            </View>
            <View style={styles.reqCopy}>
              <Text style={styles.reqTitle}>Removal requests</Text>
              <Text style={styles.reqSub}>
                {openCount > 0
                  ? 'Guests asked you to take these down'
                  : 'All clear for now'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#6D6C67" />
          </TouchableOpacity>

          <Text style={styles.gridCaption}>You can remove any photo. Tap to open.</Text>

          <TouchableOpacity
            onPress={handleAddPhotos}
            disabled={uploading || !eventId}
            activeOpacity={0.86}
            style={styles.addPhotosBtn}
          >
            {uploading ? (
              <ActivityIndicator size="small" color="#111214" />
            ) : (
              <>
                <Ionicons name="add" size={18} color="#111214" />
                <Text style={styles.addPhotosText}>Add photos</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleShareInstagram}
            activeOpacity={0.86}
            style={styles.shareInstagramBtn}
            accessibilityRole="button"
            accessibilityLabel="Share to Instagram"
          >
            <Ionicons name="logo-instagram" size={18} color="#FFFFFF" />
            <Text style={styles.shareInstagramText}>Share to Instagram</Text>
          </TouchableOpacity>

          {loading ? (
            <ActivityIndicator color="#FFFFFF" style={{ marginTop: 32 }} />
          ) : photos.length === 0 ? (
            <View style={{ paddingVertical: 32, alignItems: 'center' }}>
              <Text style={styles.subtitle}>No photos shared yet.</Text>
            </View>
          ) : (
            <View style={styles.gridWrap}>
              {photos.map((photo, idx) => {
                const isAsked = pendingPhotoIds.has(photo.id);
                const resolvedUri = resolveMediaUrl(photo.uri);
                const imgSource = resolvedUri
                  ? { uri: resolvedUri }
                  : FALLBACK_POSTERS[idx % FALLBACK_POSTERS.length];

                return (
                  <TouchableOpacity
                    key={photo.id}
                    onPress={() => setDeleteTarget(photo)}
                    activeOpacity={0.86}
                    style={styles.gridTile}
                  >
                    <Image source={imgSource} style={styles.gridImg} resizeMode="cover" />
                    {isAsked && (
                      <View style={styles.askedPill}>
                        <Text style={styles.askedText}>Asked</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </ScrollView>
      </View>

      {/* H64b: Delete a photo floating modal */}
      <Modal
        visible={Boolean(deleteTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteTarget(null)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setDeleteTarget(null)}>
          <Pressable style={styles.sheetCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.trashIconCircle}>
              <Ionicons name="trash-outline" size={20} color="#111214" />
            </View>

            <Text style={styles.deleteHeading}>
              Delete {deleteTarget?.uploaderName ? `${deleteTarget.uploaderName}'s` : 'this'} photo?
            </Text>
            <Text style={styles.deleteSubtitle}>
              As the host you can remove any photo, whoever added it.{' '}
              {deleteTarget?.uploaderName || 'The uploader'} gets told it was taken down. People who saved it keep their copy.
            </Text>

            <TouchableOpacity
              onPress={confirmDelete}
              activeOpacity={0.88}
              style={styles.redPillBtn}
            >
              <Text style={styles.redPillText}>Delete for everyone</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setDeleteTarget(null)}
              activeOpacity={0.75}
              style={styles.keepBtn}
            >
              <Text style={styles.keepText}>Keep it</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B0C0E',
  },
  container: {
    flex: 1,
    backgroundColor: '#0B0C0E',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 6,
  },
  backCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#222327',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownWrap: {
    alignItems: 'flex-end',
  },
  closesInLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11,
    color: '#9A9994',
  },
  countdownVal: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 16,
    color: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 28,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: '#FFFFFF',
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#9A9994',
    marginTop: 6,
    marginBottom: 16,
  },
  requestsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 14,
  },
  reqCountBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  reqCountText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  reqCopy: {
    flex: 1,
    paddingRight: 8,
  },
  reqTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
  },
  reqSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
  },
  gridCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#9A9994',
    marginBottom: 12,
  },
  addPhotosBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    height: 44,
    gap: 6,
    marginBottom: 10,
  },
  addPhotosText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
  },
  shareInstagramBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#181A1F',
    borderWidth: 1,
    borderColor: '#2B2E38',
    borderRadius: 999,
    height: 44,
    gap: 8,
    marginBottom: 14,
  },
  shareInstagramText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  gridTile: {
    width: '32%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#1E1F23',
  },
  gridImg: {
    width: '100%',
    height: '100%',
  },
  askedPill: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    backgroundColor: 'rgba(15, 16, 18, 0.86)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  askedText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 10.5,
    color: '#FFFFFF',
  },

  /* H64b Delete modal */
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.56)',
    justifyContent: 'flex-end',
    paddingHorizontal: 18,
    paddingBottom: 42,
  },
  sheetCard: {
    backgroundColor: STONE_BG,
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 22,
    alignItems: 'center',
  },
  trashIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  deleteHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
    lineHeight: 28,
    color: '#111214',
    textAlign: 'center',
  },
  deleteSubtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#6D6C67',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  redPillBtn: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: '#B4281E',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  redPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  keepBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  keepText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
    textDecorationLine: 'underline',
  },
});
