import React, { useState } from 'react';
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
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_GAP = 6;
const ITEM_SIZE = Math.floor((SCREEN_WIDTH - 36 - GRID_GAP * 2) / 3);

export interface PickerMediaItem {
  id: string;
  source: ImageSourcePropType;
  disabledBadge?: string;
  takenAt?: number;
}

export interface Screen61PickPhotosProps {
  initialItems?: PickerMediaItem[];
  onBack: () => void;
  onProceedToAdd: (selectedIds: string[]) => void;
}

export const Screen61PickPhotos: React.FC<Screen61PickPhotosProps> = ({
  initialItems = [],
  onBack,
  onProceedToAdd,
}) => {
  const [tab, setTab] = useState<'today' | 'all'>('today');
  const [items, setItems] = useState<PickerMediaItem[]>(initialItems);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleChooseFromDevice = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 25,
        quality: 0.6,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const nowTs = Date.now();
        const picked: PickerMediaItem[] = result.assets.map((asset, idx) => ({
          id: asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : (asset.uri || `media_${nowTs}_${idx}`),
          source: { uri: asset.uri },
          takenAt: nowTs,
          disabledBadge:
            asset.duration && asset.duration > 120000 ? 'Over 2 min' : undefined,
        }));
        setItems((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          return [...picked.filter((p) => !existingIds.has(p.id)), ...prev];
        });
        setSelectedIds((prev) => [
          ...prev,
          ...picked
            .filter((p) => !p.disabledBadge && !prev.includes(p.id))
            .map((p) => p.id),
        ]);
      }
    } catch (err) {
      console.warn('[MEDIA] Photo picker error:', err);
    }
  };

  const toggleItem = (item: PickerMediaItem) => {
    if (item.disabledBadge) return;
    setSelectedIds((prev) =>
      prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
    );
  };

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const displayList =
    tab === 'today'
      ? items.filter((item) => !item.takenAt || item.takenAt >= startOfToday.getTime())
      : [...items];

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.darkCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="close" size={18} color={ONBOARDING_COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add to the album</Text>
        <View style={styles.topSpacer} />
      </View>

      {/* Segmented Control */}
      <View style={styles.segmentWrap}>
        <TouchableOpacity
          style={[styles.segmentBtn, tab === 'today' && styles.segmentBtnActive]}
          onPress={() => setTab('today')}
          activeOpacity={0.85}
        >
          <Text style={[styles.segmentText, tab === 'today' && styles.segmentTextActive]}>
            Today
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, tab === 'all' && styles.segmentBtnActive]}
          onPress={() => setTab('all')}
          activeOpacity={0.85}
        >
          <Text style={[styles.segmentText, tab === 'all' && styles.segmentTextActive]}>
            All photos
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.subtitle}>
        Select up to 25 photos at a time. Photos added today show first under Today.
      </Text>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.gridScroll}
        showsVerticalScrollIndicator={false}
      >
        {displayList.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Ionicons name="images-outline" size={34} color={ONBOARDING_COLORS.textSecondary} />
            <Text style={styles.emptyTitle}>No photos selected yet</Text>
            <Text style={styles.emptySub}>
              Choose photos or videos from your device library to add to the album.
            </Text>
            <TouchableOpacity
              style={styles.chooseLibraryBtn}
              onPress={handleChooseFromDevice}
              activeOpacity={0.85}
            >
              <Text style={styles.chooseLibraryText}>Choose from library</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.grid}>
            {displayList.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              const isDisabled = Boolean(item.disabledBadge);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.tile, isDisabled && { opacity: 0.7 }]}
                  onPress={() => toggleItem(item)}
                  activeOpacity={isDisabled ? 1 : 0.85}
                >
                  <Image source={item.source} style={styles.tileImg} resizeMode="cover" />

                  {!isDisabled && (
                    <View style={styles.checkCornerWrap}>
                      {isSelected ? (
                        <View style={styles.checkSelected}>
                          <Ionicons name="checkmark" size={13} color="#111214" />
                        </View>
                      ) : (
                        <View style={styles.checkUnselected} />
                      )}
                    </View>
                  )}

                  {item.disabledBadge && (
                    <View style={styles.overLimitBadge}>
                      <Text style={styles.overLimitText}>{item.disabledBadge}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomBar}>
        {displayList.length > 0 && (
          <TouchableOpacity
            style={[styles.chooseLibraryBtn, { marginTop: 0, marginBottom: 10, alignItems: 'center' }]}
            onPress={handleChooseFromDevice}
            activeOpacity={0.85}
          >
            <Text style={styles.chooseLibraryText}>+ Select more from library</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.whitePillBtn, selectedIds.length === 0 && { opacity: 0.45 }]}
          disabled={selectedIds.length === 0}
          onPress={() => onProceedToAdd(selectedIds)}
          activeOpacity={0.88}
        >
          <Text style={styles.whitePillText}>
            Add {selectedIds.length} {selectedIds.length === 1 ? 'photo' : 'photos'}
          </Text>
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
    marginBottom: 12,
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
  subtitle: {
    paddingHorizontal: 18,
    fontSize: 12.5,
    lineHeight: 18,
    color: ONBOARDING_COLORS.textSecondary,
    fontFamily: ONBOARDING_FONTS.regular,
    marginBottom: 14,
  },
  gridScroll: {
    paddingHorizontal: 18,
    paddingBottom: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
  },
  tile: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: ONBOARDING_COLORS.surface,
    position: 'relative',
  },
  tileImg: {
    width: '100%',
    height: '100%',
  },
  checkCornerWrap: {
    position: 'absolute',
    top: 7,
    right: 7,
  },
  checkSelected: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkUnselected: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.75)',
    backgroundColor: 'rgba(9,10,13,0.35)',
  },
  overLimitBadge: {
    position: 'absolute',
    bottom: 6,
    alignSelf: 'center',
    backgroundColor: 'rgba(9,10,13,0.88)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  overLimitText: {
    color: '#F5F5F7',
    fontSize: 10.5,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  bottomBar: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 22,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  whitePillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whitePillText: {
    color: ONBOARDING_COLORS.pillWhiteText,
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  emptyWrap: {
    paddingTop: 56,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 16,
    fontFamily: ONBOARDING_FONTS.bold,
    marginTop: 6,
  },
  emptySub: {
    color: ONBOARDING_COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  chooseLibraryBtn: {
    marginTop: 10,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: ONBOARDING_COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
  },
  chooseLibraryText: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
});
