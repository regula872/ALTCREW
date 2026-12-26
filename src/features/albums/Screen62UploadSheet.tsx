import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Image,
  ImageSourcePropType,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const DiscoverPoster3 = require('../../../assets/discover_poster_3.jpg');
const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');
const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_GAP = 6;
const CELL_SIZE = Math.floor((SCREEN_WIDTH - 36 - GRID_GAP * 2) / 3);

export interface UploadItem {
  id: string;
  label: string;
  progress: number;
  status: 'uploading' | 'completed' | 'failed';
  thumb: ImageSourcePropType;
}

export const BackgroundUploadCard: React.FC<{
  onDismiss?: () => void;
  uploadItems?: UploadItem[];
}> = ({ uploadItems }) => {
  const [items, setItems] = useState<UploadItem[]>(() =>
    uploadItems && uploadItems.length > 0 ? uploadItems : []
  );

  useEffect(() => {
    if (uploadItems && uploadItems.length > 0) {
      setItems(uploadItems);
    }
  }, [uploadItems]);

  const handleRetry = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: 'completed', progress: 1.0 }
          : item
      )
    );
  };

  if (items.length === 0) {
    return (
      <View style={styles.uploadCard}>
        <Text style={styles.uploadCardHeading}>Uploads complete</Text>
        <Text style={styles.uploadLabelText}>Your selected photos are live in the event album.</Text>
      </View>
    );
  }

  return (
    <View style={styles.uploadCard}>
      <Text style={styles.uploadCardHeading}>Adding {items.length}. Keep using the app</Text>

      <View style={styles.uploadRowsList}>
        {items.map((item) => (
          <View key={item.id} style={styles.uploadRow}>
            <Image source={item.thumb} style={styles.uploadThumb} resizeMode="cover" />

            {item.status === 'failed' ? (
              <>
                <Text style={styles.uploadErrorText} numberOfLines={1}>
                  {item.label}
                </Text>
                <TouchableOpacity
                  style={styles.retryPillBtn}
                  onPress={() => handleRetry(item.id)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.retryPillText}>Retry</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.uploadProgressCol}>
                  <Text style={styles.uploadLabelText}>{item.label}</Text>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${Math.round(item.progress * 100)}%` },
                      ]}
                    />
                  </View>
                </View>
                <Text style={styles.uploadStatusText}>
                  {item.status === 'completed' ? 'Done' : `${Math.round(item.progress * 100)}%`}
                </Text>
              </>
            )}
          </View>
        ))}
      </View>
    </View>
  );
};

export interface Screen62UploadSheetProps {
  eventTitle?: string;
  photoCount?: number;
  onClose: () => void;
  onBackToAlbum: () => void;
}

const PREVIEW_GRID = [
  { id: 'g1', source: DiscoverPoster1, pill: 'You' },
  { id: 'g2', source: DiscoverPoster2, pill: 'Just now' },
  { id: 'g3', source: WelcomeCollageImg },
  { id: 'g4', source: DiscoverPoster3 },
  { id: 'g5', source: RunnerSunriseBg },
  { id: 'g6', source: DiscoverPoster3 },
];

export const Screen62UploadSheet: React.FC<Screen62UploadSheetProps> = ({
  eventTitle = 'Event album',
  photoCount = 0,
  onClose,
  onBackToAlbum,
}) => {
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.darkCircleBtn} onPress={onClose} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color={ONBOARDING_COLORS.textPrimary} />
        </TouchableOpacity>

        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Live</Text>
        </View>

        <TouchableOpacity style={styles.darkCircleBtn} onPress={onBackToAlbum} activeOpacity={0.8}>
          <Ionicons name="ellipsis-horizontal" size={17} color={ONBOARDING_COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <View style={styles.albumHeaderRow}>
        <View>
          <Text style={styles.albumTitle}>Flash album</Text>
          <Text style={styles.albumMeta}>{eventTitle}</Text>
          <Text style={styles.albumMeta}>{photoCount} photos</Text>
        </View>
        <View style={styles.closesCol}>
          <Text style={styles.closesLabel}>Closes in</Text>
          <Text style={styles.closesClock}>24:00:00</Text>
        </View>
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <BackgroundUploadCard />

        <View style={styles.previewGrid}>
          {PREVIEW_GRID.map((tile) => (
            <TouchableOpacity
              key={tile.id}
              style={styles.gridCell}
              onPress={onBackToAlbum}
              activeOpacity={0.86}
            >
              <Image source={tile.source} style={styles.cellImg} resizeMode="cover" />
              {tile.pill && (
                <View style={styles.cellPill}>
                  <Text style={styles.cellPillText}>{tile.pill}</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={styles.floatingBtnWrap}>
        <TouchableOpacity style={styles.addPhotosPill} onPress={onBackToAlbum} activeOpacity={0.88}>
          <Ionicons name="add" size={18} color="#090A0D" />
          <Text style={styles.addPhotosText}>Add photos</Text>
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
  albumTitle: {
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
    paddingBottom: 88,
  },

  // Inline Upload Card (Screen 62)
  uploadCard: {
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    padding: 14,
    marginBottom: 14,
  },
  uploadCardHeading: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.bold,
    marginBottom: 12,
  },
  uploadRowsList: {
    gap: 12,
  },
  uploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  uploadThumb: {
    width: 34,
    height: 34,
    borderRadius: 7,
  },
  uploadProgressCol: {
    flex: 1,
    gap: 5,
  },
  uploadLabelText: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 12.5,
    fontFamily: ONBOARDING_FONTS.medium,
  },
  progressTrack: {
    height: 2.5,
    borderRadius: 2,
    backgroundColor: '#2A2D36',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#F5F5F7',
  },
  uploadStatusText: {
    width: 38,
    textAlign: 'right',
    color: ONBOARDING_COLORS.textSecondary,
    fontSize: 12,
    fontFamily: ONBOARDING_FONTS.medium,
  },
  uploadErrorText: {
    flex: 1,
    color: '#D25247',
    fontSize: 12,
    fontFamily: ONBOARDING_FONTS.medium,
  },
  retryPillBtn: {
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  retryPillText: {
    color: ONBOARDING_COLORS.pillWhiteText,
    fontSize: 12,
    fontFamily: ONBOARDING_FONTS.bold,
  },

  // Preview Grid
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
  },
  gridCell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  cellImg: {
    width: '100%',
    height: '100%',
  },
  cellPill: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    backgroundColor: 'rgba(9,10,13,0.78)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  cellPillText: {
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
