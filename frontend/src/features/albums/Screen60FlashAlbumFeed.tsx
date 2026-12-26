import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Dimensions,
  Image,
  ImageSourcePropType,
  StatusBar,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { albumService } from '../../services/albumService';
import { resolveMediaUrl } from '../../services/apiClient';
import { useApp } from '../../store/AppContext';

import { Screen61PickPhotos } from './Screen61PickPhotos';
import { BackgroundUploadCard, UploadItem } from './Screen62UploadSheet';
import { Screen63PhotoViewer } from './Screen63PhotoViewer';
import { Screen64ShareStory } from './Screen64ShareStory';
import { Screen67AskToRemove } from './Screen67AskToRemove';
import { Screen68AlbumLocked } from './Screen68AlbumLocked';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const DiscoverPoster3 = require('../../../assets/discover_poster_3.jpg');
const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');
const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_GAP = 6;
const CELL_SIZE = Math.floor((SCREEN_WIDTH - 36 - GRID_GAP * 2) / 3);

export interface FeedItem {
  id: string;
  eventId?: string;
  isMine?: boolean;
  uploader: string;
  timeAgo: string;
  expiresAt?: string;
  pillLabel?: string;
  source: ImageSourcePropType;
}

export interface Screen60FlashAlbumFeedProps {
  eventId?: string;
  eventTitle?: string;
  checkedInAt?: string;
  initialPhotos?: FeedItem[];
  participantsCount?: number;
  onBack: () => void;
  onOpenMyTickets?: () => void;
  onFindNextEvent?: () => void;
}

const FLASH_ALBUM_WINDOW_MS = 24 * 60 * 60 * 1000;

const computeSecondsLeftFromCheckIn = (checkedInAt?: string): number => {
  if (!checkedInAt) return 24 * 3600;
  const parsed = new Date(checkedInAt).getTime();
  if (Number.isNaN(parsed)) return 24 * 3600;
  return Math.max(0, Math.floor((parsed + FLASH_ALBUM_WINDOW_MS - Date.now()) / 1000));
};

export const Screen60FlashAlbumFeed: React.FC<Screen60FlashAlbumFeedProps> = ({
  eventId = '',
  eventTitle = 'Event',
  checkedInAt,
  initialPhotos = [],
  participantsCount = 0,
  onBack,
  onFindNextEvent,
}) => {
  const { user } = useApp();
  const [photos, setPhotos] = useState<FeedItem[]>(initialPhotos);
  const [secondsLeft, setSecondsLeft] = useState(() => computeSecondsLeftFromCheckIn(checkedInAt));
  const [isAlbumClosed, setIsAlbumClosed] = useState(
    () => Boolean(checkedInAt) && computeSecondsLeftFromCheckIn(checkedInAt) <= 0
  );
  const [showInlineUpload, setShowInlineUpload] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadItem[]>([]);

  const [showPickModal, setShowPickModal] = useState(false);
  const [activePhoto, setActivePhoto] = useState<FeedItem | null>(null);
  const [showShareStoryModal, setShowShareStoryModal] = useState(false);
  const [showAskRemoveModal, setShowAskRemoveModal] = useState(false);

  useEffect(() => {
    if (!eventId) return;
    let mounted = true;
    albumService
      .getPhotos(eventId)
      .then((list) => {
        if (!mounted || !Array.isArray(list)) return;
        const loaded: FeedItem[] = list.map((p) => {
          const resolved = resolveMediaUrl(p.uri);
          const mine = Boolean(
            (user?.id && p.uploaderId === user.id) ||
              (user?.name && p.uploaderName?.toLowerCase() === user.name.toLowerCase()) ||
              p.uploaderName === 'You'
          );
          return {
            id: p.id,
            eventId: p.eventId || eventId,
            isMine: mine,
            uploader: mine ? 'You' : (p.uploaderName || 'Attendee'),
            timeAgo: 'In vault',
            expiresAt:
              p.expiresAt ||
              new Date(
                (p.timestamp ? new Date(p.timestamp).getTime() : Date.now()) + FLASH_ALBUM_WINDOW_MS
              ).toISOString(),
            pillLabel: mine ? 'You' : (p.uploaderName === 'Host' ? 'Host' : 'Runner'),
            source: resolved ? { uri: resolved } : DiscoverPoster1,
          };
        });
        setPhotos(loaded);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [eventId]);

  useEffect(() => {
    if (!checkedInAt) return;
    const next = computeSecondsLeftFromCheckIn(checkedInAt);
    setSecondsLeft(next);
    setIsAlbumClosed(next <= 0);
  }, [checkedInAt]);

  useEffect(() => {
    if (isAlbumClosed) return;
    const timer = setInterval(() => {
      const nowMs = Date.now();
      setPhotos((prev) => {
        const next = prev.filter((item) => {
          if (!item.expiresAt) return true;
          const expMs = new Date(item.expiresAt).getTime();
          return Number.isNaN(expMs) || expMs > nowMs;
        });
        return next.length === prev.length ? prev : next;
      });
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsAlbumClosed(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isAlbumClosed]);

  const pad = (n: number) => n.toString().padStart(2, '0');
  const hrs = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  const countdownText = `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;

  const handleAddedPhotos = async (selectedIds: string[]) => {
    setShowPickModal(false);
    const uris = selectedIds.filter(Boolean).slice(0, 25);
    if (uris.length === 0) return;

    const initialQueue: UploadItem[] = uris.map((uri, idx) => ({
      id: `up_${Date.now()}_${idx}`,
      label: `Photo ${idx + 1}`,
      progress: 0.45,
      status: 'uploading',
      thumb: resolveMediaUrl(uri) ? { uri: resolveMediaUrl(uri)! } : (uri === '3' ? WelcomeCollageImg : DiscoverPoster1),
    }));
    setUploadQueue(initialQueue);
    setShowInlineUpload(true);

    if (eventId) {
      try {
        const res = await albumService.uploadBatch(
          eventId,
          user?.id || 'usr_current',
          user?.name || 'You',
          uris
        );
        if (res?.uploaded?.length) {
          const fallbackExpiry = new Date(Date.now() + FLASH_ALBUM_WINDOW_MS).toISOString();
          const uploadedItems: FeedItem[] = res.uploaded.map((p) => ({
            id: p.id,
            eventId: p.eventId || eventId,
            isMine: true,
            uploader: p.uploaderName || 'You',
            timeAgo: 'Added just now',
            expiresAt: p.expiresAt || fallbackExpiry,
            pillLabel: 'You',
            source: resolveMediaUrl(p.uri) ? { uri: resolveMediaUrl(p.uri)! } : DiscoverPoster1,
          }));
          setPhotos((prev) => [...uploadedItems, ...prev]);
          setUploadQueue((prev) => prev.map((q) => ({ ...q, progress: 1, status: 'completed' })));
          return;
        }
      } catch (err: any) {
        setUploadQueue((prev) => prev.map((q) => ({ ...q, status: 'failed' })));
        Alert.alert(
          'Upload failed',
          err?.message || 'Could not save photos to the database. Please try again.'
        );
        return;
      }
    }

    setUploadQueue((prev) => prev.map((q) => ({ ...q, status: 'failed' })));
    Alert.alert('Upload failed', 'Event ID is missing, so photos could not be saved.');
  };

  if (isAlbumClosed) {
    return (
      <Screen68AlbumLocked
        eventTitle={eventTitle}
        reason="expired_24h"
        onBack={onBack}
      />
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.darkCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color={ONBOARDING_COLORS.textPrimary} />
        </TouchableOpacity>

        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Live</Text>
        </View>

        <TouchableOpacity
          style={styles.darkCircleBtn}
          onPress={() => setShowInlineUpload((p) => !p)}
          activeOpacity={0.8}
        >
          <Ionicons name="ellipsis-horizontal" size={17} color={ONBOARDING_COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Album Info + Closes In Clock */}
      <View style={styles.albumHeaderRow}>
        <View>
          <Text style={styles.albumHeading}>Flash album</Text>
          <Text style={styles.albumMeta}>{eventTitle}</Text>
          <Text style={styles.albumMeta}>
            {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
            {participantsCount > 0 ? ` from ${participantsCount} people` : ''}
          </Text>
        </View>
        <View style={styles.closesCol}>
          <Text style={styles.closesLabel}>Closes in</Text>
          <Text style={styles.closesClock}>{countdownText}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Screen 62 Inline Background Upload Progress */}
        {showInlineUpload && <BackgroundUploadCard uploadItems={uploadQueue} />}

        {/* 3-Column Photo Mosaic */}
        {photos.length === 0 ? (
          <View style={{ paddingVertical: 48, alignItems: 'center', paddingHorizontal: 24 }}>
            <Text style={styles.albumMeta}>No photos yet. Tap + Add photos to share the first moment.</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {photos.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.gridCell}
                onPress={() => setActivePhoto(item)}
                activeOpacity={0.86}
              >
                <Image source={item.source} style={styles.cellImg} resizeMode="cover" />
                {item.pillLabel && (
                  <View style={styles.cellBadgePill}>
                    <Text style={styles.cellBadgeText}>{item.pillLabel}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Bottom Floating White Pill: + Add photos */}
      <View style={styles.floatingBtnWrap}>
        <TouchableOpacity
          style={styles.addPhotosPill}
          onPress={() => setShowPickModal(true)}
          activeOpacity={0.88}
        >
          <Ionicons name="add" size={18} color="#090A0D" />
          <Text style={styles.addPhotosText}>Add photos</Text>
        </TouchableOpacity>
      </View>

      {/* Screen 61: Pick Photos Modal */}
      <Modal
        visible={showPickModal}
        animationType="slide"
        onRequestClose={() => setShowPickModal(false)}
      >
        <Screen61PickPhotos
          onBack={() => setShowPickModal(false)}
          onProceedToAdd={handleAddedPhotos}
        />
      </Modal>

      {/* Screen 63 / 63m / 66 / 66d: Fullscreen Photo Viewer */}
      <Modal
        visible={Boolean(activePhoto) && !showShareStoryModal && !showAskRemoveModal}
        animationType="fade"
        onRequestClose={() => setActivePhoto(null)}
      >
        {activePhoto && (
          <Screen63PhotoViewer
            isOwnPhoto={Boolean(activePhoto.isMine)}
            uploaderName={activePhoto.uploader}
            uploadTime={activePhoto.timeAgo}
            photoSource={activePhoto.source}
            onClose={() => setActivePhoto(null)}
            onOpenInstagramShare={() => setShowShareStoryModal(true)}
            onAskToRemove={() => setShowAskRemoveModal(true)}
            onDeletePhoto={() => {
              setPhotos((prev) => prev.filter((p) => p.id !== activePhoto.id));
              setActivePhoto(null);
            }}
          />
        )}
      </Modal>

      {/* Screen 64: Share or save */}
      <Modal
        visible={showShareStoryModal}
        animationType="slide"
        onRequestClose={() => setShowShareStoryModal(false)}
      >
        <Screen64ShareStory
          eventTitle={eventTitle}
          photoSource={activePhoto?.source}
          onBack={() => setShowShareStoryModal(false)}
          onShareComplete={() => setShowShareStoryModal(false)}
        />
      </Modal>

      {/* Screen 67: Ask to remove */}
      <Modal
        visible={showAskRemoveModal}
        animationType="slide"
        onRequestClose={() => setShowAskRemoveModal(false)}
      >
        <Screen67AskToRemove
          eventId={eventId}
          photoId={activePhoto?.id}
          uploaderName={activePhoto?.uploader || 'this guest'}
          uploadTime={activePhoto?.timeAgo}
          photoSource={activePhoto?.source}
          onBack={() => setShowAskRemoveModal(false)}
          onRequestSubmitted={() => {
            setShowAskRemoveModal(false);
            setActivePhoto(null);
          }}
        />
      </Modal>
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
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: ONBOARDING_COLORS.surface,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2DB56A',
  },
  liveText: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 12,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  albumHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 14,
  },
  albumHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 29,
    color: ONBOARDING_COLORS.textPrimary,
  },
  albumMeta: {
    color: ONBOARDING_COLORS.textSecondary,
    fontSize: 12.5,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 1,
  },
  closesCol: {
    alignItems: 'flex-end',
  },
  closesLabel: {
    color: ONBOARDING_COLORS.textSecondary,
    fontSize: 11.5,
    fontFamily: ONBOARDING_FONTS.regular,
  },
  closesClock: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 17,
    fontFamily: ONBOARDING_FONTS.bold,
    marginTop: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 92,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
  },
  gridCell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: ONBOARDING_COLORS.surface,
    position: 'relative',
  },
  cellImg: {
    width: '100%',
    height: '100%',
  },
  cellBadgePill: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    backgroundColor: 'rgba(9,10,13,0.78)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  cellBadgeText: {
    color: '#F5F5F7',
    fontSize: 10.5,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  floatingBtnWrap: {
    position: 'absolute',
    bottom: 22,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  addPhotosPill: {
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    borderRadius: 999,
    paddingHorizontal: 22,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addPhotosText: {
    color: ONBOARDING_COLORS.pillWhiteText,
    fontSize: 14.5,
    fontFamily: ONBOARDING_FONTS.bold,
  },
});
