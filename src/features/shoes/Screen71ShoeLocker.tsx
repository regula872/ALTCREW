import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  Alert,
  Modal,
  Pressable,
  TextInput,
  Dimensions,
  Share,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AltCrewLogo } from '../../components/common/AltCrewGraphics';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { resolveMediaUrl } from '../../services/apiClient';
import {
  ALTRCEW_BASE_DOMAIN,
  ALTRCEW_INSTAGRAM_HANDLE,
  copyTextToClipboard,
  shareToInstagramStory,
} from '../../services/instagramService';
import { shoeLockerStore, ShoePairItem, promptShoePhotoSource } from './shoeLockerState';

export type { ShoePairItem };

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const DiscoverPoster3 = require('../../../assets/discover_poster_3.jpg');

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = Math.min(SCREEN_WIDTH - 56, 332);
const CARD_GAP = 14;
const SNAP_INTERVAL = CARD_WIDTH + CARD_GAP;
const PASTEL_TINTS = ['#DCE7ED', '#DDDCD4', '#E0D4CC', '#D6DCE6'];

const SHARE_CARD_WIDTH = Math.min(SCREEN_WIDTH - 56, 320);

export interface Screen71ShoeLockerProps {
  onBack?: () => void;
  onAddPair?: () => void;
  onSelectShoe?: (shoeId: string) => void;
  onNavigateBoard9Screen?: (screenId: string) => void;
}

export const Screen71ShoeLocker: React.FC<Screen71ShoeLockerProps> = ({
  onBack,
  onAddPair,
  onSelectShoe,
}) => {
  const insets = useSafeAreaInsets();
  const [shoes, setShoes] = useState<ShoePairItem[]>(() => shoeLockerStore.getShoes());
  const [activeIndex, setActiveIndex] = useState(0);
  const [showRetiredView, setShowRetiredView] = useState(false);

  // Add / Edit KM & Reminder modal
  const [kmModalVisible, setKmModalVisible] = useState(false);
  const [kmMode, setKmMode] = useState<'add' | 'edit' | 'remind'>('add');
  const [kmInput, setKmInput] = useState('');

  // Share modal
  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [shareSlide, setShareSlide] = useState(0);

  const carouselRef = useRef<any>(null);

  useEffect(() => {
    setShoes([...shoeLockerStore.getShoes()]);
    shoeLockerStore.hydrate().catch(() => {});
    return shoeLockerStore.subscribe(() => {
      setShoes([...shoeLockerStore.getShoes()]);
    });
  }, []);

  const displayedShoes = showRetiredView
    ? shoes.filter((s) => Boolean(s.isRetired) || s.currentKm >= s.limitKm)
    : shoes.filter((s) => !s.isRetired);

  const safeIndex = Math.min(activeIndex, Math.max(0, displayedShoes.length - 1));
  const activeShoe = displayedShoes[safeIndex];
  const activeRemaining = activeShoe
    ? Math.max(0, Math.round((activeShoe.limitKm - activeShoe.currentKm) * 10) / 10)
    : 0;
  const activePct = activeShoe
    ? Math.min(100, Math.round((activeShoe.currentKm / Math.max(1, activeShoe.limitKm)) * 100))
    : 0;

  const scrollToPair = (idx: number) => {
    setActiveIndex(idx);
    carouselRef.current?.scrollTo({ x: idx * SNAP_INTERVAL, animated: true });
    const chosen = displayedShoes[idx];
    if (chosen) shoeLockerStore.setSelectedShoeId(chosen.id);
  };

  const openKmModal = (mode: 'add' | 'edit' | 'remind') => {
    if (!activeShoe) return;
    setKmMode(mode);
    setKmInput(
      mode === 'edit'
        ? String(activeShoe.currentKm ?? 0)
        : mode === 'remind'
          ? String(activeShoe.limitKm ?? 600)
          : ''
    );
    setKmModalVisible(true);
  };

  const handleConfirmKm = () => {
    if (!activeShoe) return;
    const parsed = parseFloat(kmInput);
    if (kmMode === 'add') {
      if (!Number.isFinite(parsed) || parsed <= 0) {
        Alert.alert('Enter km', 'Enter a distance greater than 0 km to add.');
        return;
      }
      shoeLockerStore.addKm(activeShoe.id, parsed);
    } else if (kmMode === 'remind') {
      if (!Number.isFinite(parsed) || parsed < 100) {
        Alert.alert('Enter reminder km', 'Enter a wear limit of at least 100 km.');
        return;
      }
      shoeLockerStore.updatePair(activeShoe.id, {
        nickname: activeShoe.name,
        currentKm: activeShoe.currentKm,
        warnAtKm: Math.round(parsed),
        usageLabel: activeShoe.usageLabel,
        photoUrl: activeShoe.photoUrl,
      });
    } else {
      if (!Number.isFinite(parsed) || parsed < 0) {
        Alert.alert('Enter km', 'Enter a valid total distance (0 or more).');
        return;
      }
      shoeLockerStore.updatePair(activeShoe.id, {
        nickname: activeShoe.name,
        currentKm: parsed,
        warnAtKm: activeShoe.limitKm,
        usageLabel: activeShoe.usageLabel,
        photoUrl: activeShoe.photoUrl,
      });
    }
    setKmModalVisible(false);
    setKmInput('');
  };

  const adjustEditInput = (delta: number) => {
    const base = parseFloat(kmInput);
    const current = Number.isFinite(base) ? base : activeShoe?.currentKm || 0;
    const next = Math.max(0, Math.round((current + delta) * 10) / 10);
    setKmInput(String(next));
  };

  const shareCaption = activeShoe
    ? `👟 ${activeShoe.name} — ${activeShoe.currentKm} km on AltCrew!\n${activeShoe.usageLabel}\nTag ${ALTRCEW_INSTAGRAM_HANDLE}\nhttps://${ALTRCEW_BASE_DOMAIN}`
    : `My Shoe Locker on AltCrew! https://${ALTRCEW_BASE_DOMAIN}`;

  const handleInstagramShare = async () => {
    try {
      const res = await shareToInstagramStory(shareCaption, `https://${ALTRCEW_BASE_DOMAIN}`);
      if (res?.message) {
        Alert.alert('Instagram story', res.message);
      }
    } catch {
      Alert.alert('Instagram story', 'Could not open Instagram right now.');
    }
  };

  const handleWhatsAppShare = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(shareCaption)}`;
    Linking.openURL(url).catch(() =>
      Alert.alert('WhatsApp', 'Could not open WhatsApp on this device.')
    );
  };

  const handleCopyCaption = async () => {
    await copyTextToClipboard(shareCaption);
    Alert.alert('Saved', 'Pair summary & link copied to clipboard.');
  };

  const handleNativeMoreShare = () => {
    Share.share({ message: shareCaption }).catch(() => {});
  };

  const handleDeleteActivePair = () => {
    if (!activeShoe) return;
    Alert.alert(
      'Delete pair?',
      `Permanently remove "${activeShoe.name}" from your Shoe Locker and database?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            shoeLockerStore.retireShoe(activeShoe.id);
            setActiveIndex(0);
          },
        },
      ]
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <TouchableOpacity
          style={styles.circleBtn}
          onPress={onBack}
          activeOpacity={0.82}
          accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={19} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          {showRetiredView ? 'Retired pairs' : 'Shoe locker'}
        </Text>

        <TouchableOpacity
          style={[styles.circleBtn, showRetiredView && styles.circleBtnActive]}
          onPress={() => {
            setShowRetiredView((prev) => !prev);
            setActiveIndex(0);
          }}
          activeOpacity={0.82}
          accessibilityLabel="Toggle retired pairs"
        >
          <Ionicons
            name="archive-outline"
            size={18}
            color={showRetiredView ? '#0A0A0B' : '#FFFFFF'}
          />
        </TouchableOpacity>
      </View>

      {displayedShoes.length === 0 ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIconCircle}>
            <Ionicons
              name={showRetiredView ? 'archive-outline' : 'footsteps-outline'}
              size={28}
              color="#FFFFFF"
            />
          </View>
          <Text style={styles.emptyHeading}>
            {showRetiredView ? 'No retired pairs yet' : 'Your locker is empty'}
          </Text>
          <Text style={styles.emptySub}>
            {showRetiredView
              ? 'Pairs that reach their wear limit appear here.'
              : 'Add your first running, walking, or trekking pair to track every km.'}
          </Text>
          {!showRetiredView && (
            <TouchableOpacity
              style={styles.whiteAddBtn}
              onPress={onAddPair}
              activeOpacity={0.88}
            >
              <Ionicons name="add" size={18} color="#0A0A0B" />
              <Text style={styles.whiteAddBtnText}>Add a pair</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 18 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Horizontally Swipeable Pastel Card Carousel */}
          <ScrollView
            ref={carouselRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={SNAP_INTERVAL}
            decelerationRate="fast"
            contentContainerStyle={{
              paddingHorizontal: (SCREEN_WIDTH - CARD_WIDTH) / 2,
              gap: CARD_GAP,
            }}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / SNAP_INTERVAL);
              const clamped = Math.max(0, Math.min(idx, displayedShoes.length - 1));
              setActiveIndex(clamped);
              const chosen = displayedShoes[clamped];
              if (chosen) shoeLockerStore.setSelectedShoeId(chosen.id);
            }}
          >
            {displayedShoes.map((shoe, idx) => {
              const tint = PASTEL_TINTS[idx % PASTEL_TINTS.length];
              const resolvedUri = resolveMediaUrl(shoe.photoUrl) || shoe.photoUrl;
              return (
                <TouchableOpacity
                  key={shoe.id}
                  activeOpacity={0.94}
                  onPress={() => {
                    shoeLockerStore.setSelectedShoeId(shoe.id);
                    onSelectShoe?.(shoe.id);
                  }}
                  style={[styles.pastelCard, { width: CARD_WIDTH, backgroundColor: tint }]}
                >
                  {resolvedUri ? (
                    <Image
                      source={{ uri: resolvedUri }}
                      style={styles.shoeHeroImg}
                      resizeMode="contain"
                    />
                  ) : (
                    <View style={styles.placeholderCenter}>
                      <Ionicons name="footsteps-outline" size={56} color="rgba(10,10,11,0.35)" />
                    </View>
                  )}

                  <TouchableOpacity
                    style={styles.addPhotoPill}
                    activeOpacity={0.85}
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      promptShoePhotoSource((url) => shoeLockerStore.updatePhoto(shoe.id, url));
                    }}
                  >
                    <Ionicons name="camera-outline" size={14} color="#FFFFFF" />
                    <Text style={styles.addPhotoPillText}>
                      {resolvedUri ? 'Change photo' : 'Add photo'}
                    </Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Active Pair Metadata */}
          {activeShoe && (
            <View style={styles.metaSection}>
              <View style={styles.metaTopRow}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={styles.pairName} numberOfLines={1}>
                    {activeShoe.name}
                  </Text>
                  <Text style={styles.pairUsage} numberOfLines={1}>
                    {activeShoe.usageLabel}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => openKmModal('edit')}
                  activeOpacity={0.78}
                  style={styles.kmEditBtn}
                >
                  <Text style={styles.kmBigText}>{activeShoe.currentKm} km</Text>
                  <Ionicons name="pencil-outline" size={15} color="#9BA0AC" />
                </TouchableOpacity>
              </View>

              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${activePct}%` }]} />
              </View>

              <View style={styles.progressLabelsRow}>
                <Text style={styles.progressLeftText}>
                  {activeRemaining > 0
                    ? `${activeRemaining} km until we remind you`
                    : 'Reached wear limit · Check your pair'}
                </Text>
                <TouchableOpacity
                  onPress={() => openKmModal('remind')}
                  activeOpacity={0.78}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                  accessibilityRole="button"
                  accessibilityLabel="Edit wear reminder limit"
                >
                  <Text style={styles.progressRightText}>{activeShoe.limitKm} km</Text>
                  <Ionicons name="pencil-outline" size={12} color="#9BA0AC" />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Thumbnail Selector Row */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbRow}
          >
            {displayedShoes.map((shoe, idx) => {
              const isActive = idx === safeIndex;
              const tint = PASTEL_TINTS[idx % PASTEL_TINTS.length];
              const resolvedUri = resolveMediaUrl(shoe.photoUrl) || shoe.photoUrl;
              return (
                <TouchableOpacity
                  key={`thumb-${shoe.id}`}
                  onPress={() => scrollToPair(idx)}
                  activeOpacity={0.85}
                  style={[
                    styles.thumbTile,
                    { backgroundColor: tint },
                    isActive && styles.thumbTileActive,
                  ]}
                >
                  {resolvedUri ? (
                    <Image
                      source={{ uri: resolvedUri }}
                      style={styles.thumbImg}
                      resizeMode="contain"
                    />
                  ) : (
                    <Ionicons name="footsteps-outline" size={18} color="#0A0A0B" />
                  )}
                </TouchableOpacity>
              );
            })}

            {!showRetiredView && (
              <TouchableOpacity
                onPress={onAddPair}
                activeOpacity={0.85}
                style={styles.thumbAddBtn}
                accessibilityLabel="Add new pair"
              >
                <Ionicons name="add" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </ScrollView>

          {/* Bottom Actions */}
          <View style={styles.bottomActionsRow}>
            <TouchableOpacity
              style={styles.addKmMainPill}
              onPress={() => openKmModal('add')}
              activeOpacity={0.88}
            >
              <Ionicons name="add" size={18} color="#0A0A0B" />
              <Text style={styles.addKmMainText}>Add km</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shareCircleBtn}
              onPress={() => {
                setShareSlide(0);
                setShareModalVisible(true);
              }}
              activeOpacity={0.85}
              accessibilityLabel="Share your pair"
            >
              <Ionicons name="share-outline" size={20} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteCircleBtn}
              onPress={handleDeleteActivePair}
              activeOpacity={0.85}
              accessibilityLabel="Delete pair"
            >
              <Ionicons name="trash-outline" size={20} color="#F87171" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* Add / Edit KM Bottom Sheet Modal */}
      <Modal
        visible={kmModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setKmModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setKmModalVisible(false)} />
          <View style={styles.kmSheet}>
            <View style={styles.sheetHandle} />

            {/* Segmented Toggle: Add km | Edit total | Remind at */}
            <View style={styles.segmentedWrap}>
              <TouchableOpacity
                style={[styles.segmentBtn, kmMode === 'add' && styles.segmentBtnActive]}
                onPress={() => {
                  setKmMode('add');
                  setKmInput('');
                }}
              >
                <Text style={[styles.segmentText, kmMode === 'add' && styles.segmentTextActive]}>
                  Add km
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segmentBtn, kmMode === 'edit' && styles.segmentBtnActive]}
                onPress={() => {
                  setKmMode('edit');
                  setKmInput(String(activeShoe?.currentKm ?? 0));
                }}
              >
                <Text style={[styles.segmentText, kmMode === 'edit' && styles.segmentTextActive]}>
                  Edit total
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segmentBtn, kmMode === 'remind' && styles.segmentBtnActive]}
                onPress={() => {
                  setKmMode('remind');
                  setKmInput(String(activeShoe?.limitKm ?? 600));
                }}
              >
                <Text style={[styles.segmentText, kmMode === 'remind' && styles.segmentTextActive]}>
                  Remind at
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sheetTitle}>
              {kmMode === 'add'
                ? `Add km to ${activeShoe?.name || 'pair'}`
                : kmMode === 'remind'
                  ? `Warn me at (km)`
                  : `Edit total km`}
            </Text>

            <View style={styles.kmInputRow}>
              <TextInput
                style={styles.kmDecimalInput}
                value={kmInput}
                onChangeText={(t) =>
                  setKmInput(
                    kmMode === 'remind'
                      ? t.replace(/[^0-9]/g, '')
                      : t.replace(/[^0-9.]/g, '')
                  )
                }
                keyboardType={kmMode === 'remind' ? 'number-pad' : 'decimal-pad'}
                placeholder={
                  kmMode === 'add'
                    ? '0.0'
                    : kmMode === 'remind'
                      ? String(activeShoe?.limitKm ?? 600)
                      : String(activeShoe?.currentKm ?? 0)
                }
                placeholderTextColor="#6E727D"
                autoFocus
              />
              <Text style={styles.kmUnitText}>km</Text>
            </View>

            {kmMode === 'add' ? (
              <View style={styles.presetChipsRow}>
                {[5, 10, 21.1].map((val) => (
                  <TouchableOpacity
                    key={val}
                    style={styles.presetChip}
                    onPress={() => setKmInput(String(val))}
                    activeOpacity={0.82}
                  >
                    <Text style={styles.presetChipText}>+{val} km</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : kmMode === 'remind' ? (
              <View style={styles.presetChipsRow}>
                {[-100, -50, 50, 100].map((delta) => (
                  <TouchableOpacity
                    key={delta}
                    style={styles.presetChip}
                    onPress={() => {
                      const base = parseInt(kmInput, 10) || activeShoe?.limitKm || 600;
                      setKmInput(String(Math.max(100, base + delta)));
                    }}
                    activeOpacity={0.82}
                  >
                    <Text style={styles.presetChipText}>
                      {delta > 0 ? `+${delta} km` : `${delta} km`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.presetChipsRow}>
                {[-10, -5, 5, 10].map((delta) => (
                  <TouchableOpacity
                    key={delta}
                    style={styles.presetChip}
                    onPress={() => adjustEditInput(delta)}
                    activeOpacity={0.82}
                  >
                    <Text style={styles.presetChipText}>
                      {delta > 0 ? `+${delta} km` : `${delta} km`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <TouchableOpacity
              style={styles.sheetPrimaryBtn}
              onPress={handleConfirmKm}
              activeOpacity={0.88}
            >
              <Text style={styles.sheetPrimaryText}>
                {kmMode === 'add'
                  ? 'Add km'
                  : kmMode === 'remind'
                    ? 'Save reminder'
                    : 'Save total'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Share Your Pair Modal (3 Swipeable Story Looks) */}
      <Modal
        visible={shareModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setShareModalVisible(false)}
      >
        <View style={styles.shareOverlay}>
          <View style={styles.shareHeader}>
            <Text style={styles.shareHeading}>Share your pair</Text>
            <TouchableOpacity
              style={styles.circleBtn}
              onPress={() => setShareModalVisible(false)}
            >
              <Ionicons name="close" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={SHARE_CARD_WIDTH + 14}
            decelerationRate="fast"
            contentContainerStyle={{
              paddingHorizontal: (SCREEN_WIDTH - SHARE_CARD_WIDTH) / 2,
              gap: 14,
              alignItems: 'center',
            }}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(
                e.nativeEvent.contentOffset.x / (SHARE_CARD_WIDTH + 14)
              );
              setShareSlide(Math.max(0, Math.min(2, idx)));
            }}
          >
            {/* Story 1: Big bold {km} km card on #DCE7ED */}
            <View
              style={[
                styles.storyCard,
                { width: SHARE_CARD_WIDTH, backgroundColor: '#DCE7ED' },
              ]}
            >
              <AltCrewLogo size={20} textColor="#0A0A0B" showText />
              <Text style={styles.storyBigKm}>{activeShoe?.currentKm ?? 0} km</Text>
              {activeShoe?.photoUrl ? (
                <Image
                  source={{ uri: resolveMediaUrl(activeShoe.photoUrl) || activeShoe.photoUrl }}
                  style={styles.storyShoeImg}
                  resizeMode="contain"
                />
              ) : (
                <Ionicons name="footsteps-outline" size={76} color="#0A0A0B" />
              )}
              <Text style={styles.storyPairName}>{activeShoe?.name || 'Running pair'}</Text>
            </View>

            {/* Story 2: Day one (0 km) vs Today ({km} km) */}
            <View
              style={[
                styles.storyCard,
                { width: SHARE_CARD_WIDTH, backgroundColor: '#15181F' },
              ]}
            >
              <AltCrewLogo size={20} textColor="#FFFFFF" showText />
              <View style={styles.splitCompareRow}>
                <View style={styles.splitCol}>
                  <Text style={styles.splitLabel}>DAY ONE</Text>
                  <View style={styles.splitImgBox}>
                    <Ionicons name="footsteps-outline" size={40} color="#8E929B" />
                  </View>
                  <Text style={styles.splitKm}>0 km</Text>
                </View>
                <View style={styles.splitDivider} />
                <View style={styles.splitCol}>
                  <Text style={styles.splitLabel}>TODAY</Text>
                  <View style={styles.splitImgBox}>
                    {activeShoe?.photoUrl ? (
                      <Image
                        source={{ uri: resolveMediaUrl(activeShoe.photoUrl) || activeShoe.photoUrl }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="contain"
                      />
                    ) : (
                      <Ionicons name="footsteps-outline" size={40} color="#FFFFFF" />
                    )}
                  </View>
                  <Text style={styles.splitKm}>{activeShoe?.currentKm ?? 0} km</Text>
                </View>
              </View>
              <Text style={[styles.storyPairName, { color: '#FFFFFF' }]}>
                {activeShoe?.name || 'Running pair'}
              </Text>
            </View>

            {/* Story 3: Fanned event posters */}
            <View
              style={[
                styles.storyCard,
                { width: SHARE_CARD_WIDTH, backgroundColor: '#141519' },
              ]}
            >
              <AltCrewLogo size={20} textColor="#FFFFFF" showText />
              <View style={styles.fanRow}>
                <Image
                  source={DiscoverPoster1}
                  style={[styles.fanPoster, { transform: [{ rotate: '-10deg' }] }]}
                />
                <Image source={DiscoverPoster2} style={[styles.fanPoster, { zIndex: 2 }]} />
                <Image
                  source={DiscoverPoster3}
                  style={[styles.fanPoster, { transform: [{ rotate: '10deg' }] }]}
                />
              </View>
              <Text style={[styles.storyStrongHeading, { color: '#FFFFFF' }]}>
                Same pair. {activeShoe?.currentKm ?? 0} km strong.
              </Text>
            </View>
          </ScrollView>

          {/* Dots */}
          <View style={styles.dotsRow}>
            {[0, 1, 2].map((d) => (
              <View key={d} style={[styles.dot, shareSlide === d && styles.dotActive]} />
            ))}
          </View>

          <View style={styles.shareFooter}>
            <TouchableOpacity
              style={styles.igStoryPill}
              onPress={handleInstagramShare}
              activeOpacity={0.88}
            >
              <Ionicons name="logo-instagram" size={18} color="#0A0A0B" />
              <Text style={styles.igStoryText}>Instagram story</Text>
            </TouchableOpacity>

            <View style={styles.quickShareRow}>
              <TouchableOpacity style={styles.quickShareBtn} onPress={handleWhatsAppShare}>
                <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickShareBtn} onPress={handleCopyCaption}>
                <Ionicons name="download-outline" size={20} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickShareBtn} onPress={handleNativeMoreShare}>
                <Ionicons name="ellipsis-horizontal" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  circleBtnActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
  },
  scrollContent: {
    paddingTop: 6,
  },
  pastelCard: {
    height: 310,
    borderRadius: 28,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    position: 'relative',
  },
  shoeHeroImg: {
    width: '100%',
    height: '86%',
  },
  placeholderCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoPill: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(10,10,11,0.78)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  addPhotoPillText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  metaSection: {
    paddingHorizontal: 22,
    marginTop: 22,
  },
  metaTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  pairName: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#FFFFFF',
  },
  pairUsage: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: '#8E929B',
    marginTop: 2,
  },
  kmEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  kmBigText: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#252832',
    overflow: 'hidden',
    marginTop: 16,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  progressLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  progressLeftText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#8E929B',
  },
  progressRightText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12,
    color: '#8E929B',
  },
  thumbRow: {
    paddingHorizontal: 22,
    gap: 10,
    marginTop: 22,
  },
  thumbTile: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbTileActive: {
    borderColor: '#FFFFFF',
  },
  thumbImg: {
    width: '90%',
    height: '90%',
  },
  thumbAddBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#2B2F3A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    gap: 12,
    marginTop: 28,
  },
  addKmMainPill: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addKmMainText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#0A0A0B',
  },
  shareCircleBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#2B2F3A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteCircleBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(248, 113, 113, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#252832',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 26,
    color: '#FFFFFF',
  },
  emptySub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: '#8E929B',
    textAlign: 'center',
    lineHeight: 19,
  },
  whiteAddBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 13,
  },
  whiteAddBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#0A0A0B',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  kmSheet: {
    backgroundColor: '#14161B',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderColor: '#252832',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A3E4A',
    alignSelf: 'center',
    marginBottom: 16,
  },
  segmentedWrap: {
    flexDirection: 'row',
    backgroundColor: '#0A0A0B',
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: '#252832',
    marginBottom: 16,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  segmentText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: '#8E929B',
  },
  segmentTextActive: {
    color: '#0A0A0B',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  sheetTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
    marginBottom: 12,
  },
  kmInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#2B2F3A',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 54,
  },
  kmDecimalInput: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 26,
    color: '#FFFFFF',
  },
  kmUnitText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14,
    color: '#8E929B',
  },
  presetChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
    marginBottom: 20,
  },
  presetChip: {
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#2B2F3A',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  presetChipText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  sheetPrimaryBtn: {
    height: 52,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetPrimaryText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#0A0A0B',
  },
  shareOverlay: {
    flex: 1,
    backgroundColor: '#0A0A0B',
    justifyContent: 'space-between',
    paddingTop: 52,
    paddingBottom: 30,
  },
  shareHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  shareHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 26,
    color: '#FFFFFF',
  },
  storyCard: {
    height: 390,
    borderRadius: 28,
    padding: 22,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  storyBigKm: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 48,
    color: '#0A0A0B',
  },
  storyShoeImg: {
    width: '92%',
    height: 180,
  },
  storyPairName: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#0A0A0B',
  },
  splitCompareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    flex: 1,
    marginVertical: 16,
  },
  splitCol: {
    flex: 1,
    alignItems: 'center',
    gap: 10,
  },
  splitDivider: {
    width: 1,
    height: '70%',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  splitLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 11,
    letterSpacing: 1,
    color: '#8E929B',
  },
  splitImgBox: {
    width: 100,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitKm: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
  },
  fanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fanPoster: {
    width: 84,
    height: 120,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    marginHorizontal: -10,
  },
  storyStrongHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3A3E4A',
  },
  dotActive: {
    width: 18,
    backgroundColor: '#FFFFFF',
  },
  shareFooter: {
    paddingHorizontal: 22,
    gap: 12,
    marginTop: 12,
  },
  igStoryPill: {
    height: 52,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  igStoryText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#0A0A0B',
  },
  quickShareRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
  },
  quickShareBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#2B2F3A',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
