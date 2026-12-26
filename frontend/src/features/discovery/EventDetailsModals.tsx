import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  ImageSourcePropType,
  SafeAreaView,
  Pressable,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Rect, Line, Circle } from 'react-native-svg';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { albumService } from '../../services/albumService';
import { resolveMediaUrl } from '../../services/apiClient';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const DiscoverPoster3 = require('../../../assets/discover_poster_3.jpg');
const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');
const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');

const SCREEN_WIDTH = Dimensions.get('window').width;

export interface PaceBucket {
  name: string;
  count: number;
  maxCount: number;
}

export interface PastEventPhotoItem {
  id: string;
  source: ImageSourcePropType;
  eventTitle: string;
  dateLabel: string;
  photoNumber: number;
}

const ALL_PAST_PHOTOS: PastEventPhotoItem[] = [];

/** Pace icon (Easy / Medium / Fast runner inside circular badge) used in Guest and Host screens. */
export const PaceBarsIcon: React.FC<{
  levelIndex: number;
  inverted?: boolean;
  size?: number;
}> = ({ levelIndex, inverted = false, size = 26 }) => {
  const clampedLevel = Math.min(2, Math.max(0, levelIndex));
  const badgeBg = inverted ? 'rgba(255,255,255,0.16)' : '#ECECE9';
  const fg = inverted ? '#FFFFFF' : '#111214';

  return (
    <View style={{ width: size, height: size, marginRight: 8, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Circle cx="24" cy="24" r="23" fill={badgeBg} />

        {clampedLevel === 0 && (
          <>
            {/* Easy: turtle silhouette facing right */}
            <Path
              d="M11 26.5 C12 20 17.5 16.5 24 16.5 C30 16.5 33.8 19.8 34.6 25.2 C35.8 24.4 37.4 23.6 38.8 24 C40.4 24.5 41 26 40.3 27.3 C39.7 28.4 38.3 28.6 36.8 28.3 L34.8 28 L33.8 32.2 C33.5 33 32.6 33.5 31.6 33.5 L29.4 33.5 C28.6 33.5 28 32.9 28 32 L28 29.2 L19.8 29.2 L18.8 32.2 C18.5 33 17.7 33.5 16.8 33.5 L14.8 33.5 C14 33.5 13.4 32.8 13.6 31.9 L14.4 28.8 L11.5 28.8 C10.4 28.8 9.8 28.1 9.5 27.2 C9.2 26.6 10 26.2 11 26.5 Z"
              fill={fg}
            />
            <Path
              d="M18.5 20 L21.8 18.2 L25.6 18.2 L28.4 20 L27 23.4 L20.2 23.4 Z"
              fill={badgeBg}
              opacity={0.45}
            />
            <Path
              d="M15.2 24.2 L19 22.8 L22.2 24.8 L21.4 27.2 L14.6 27.2 Z"
              fill={badgeBg}
              opacity={0.35}
            />
            <Path
              d="M24.2 24.8 L27.6 22.8 L31.2 24.2 L31.8 27.2 L25 27.2 Z"
              fill={badgeBg}
              opacity={0.35}
            />
          </>
        )}

        {clampedLevel === 1 && (
          <>
            {/* Medium: leaping rabbit silhouette facing right */}
            <Path
              d="M9.5 28 C10.8 26.8 12.6 26.4 14.2 26.8 C14.6 23.2 17.8 20.6 22.8 19.6 C25.8 19 28.6 18.6 30.2 17.6 C29.5 15.2 27.6 13.1 25.4 11.4 C24.6 10.8 25.4 9.7 26.6 10.2 C29.2 11.3 31.6 13.2 32.8 15.6 C33.5 14.2 34.4 12.8 35.6 11.9 C36.5 11.2 37.6 11.9 37 13 C36.2 14.6 35.1 16 34.2 17.2 C36.2 17.8 37.8 19 38.6 20.2 C39.3 21.3 38.6 22.4 37.2 22.5 C35.8 22.6 34.2 22.3 33 21.7 C31.6 23.4 29.8 24.7 27.6 25.8 C29.8 26.7 31.6 28.2 32.8 30.2 C33.4 31.2 32.5 32.2 31.4 31.8 C29.8 31.2 28.4 29.6 26.6 28.3 C24.6 27 22.4 26.8 20 27.4 C17.8 28.8 15.8 30.8 14.2 33.4 C13.5 34.5 12 34.2 12.2 32.9 C12.5 31.2 13.3 29.8 14.2 28.8 C12.4 29.6 10.8 30.2 9.8 29.6 C9 29.1 9 28.4 9.5 28 Z"
              fill={fg}
            />
          </>
        )}

        {clampedLevel === 2 && (
          <>
            {/* Fast: sprinting cheetah silhouette facing right */}
            <Path
              d="M6.8 22.8 C8.8 23.8 11.4 24.4 13.8 24 C15.2 23.7 16.4 23 17.6 22.1 C20.4 20.4 24 19.6 27.6 19.6 C30.6 19.6 33.4 18.8 35.6 17.4 C36.8 16.6 38.2 16.5 39.2 17.1 C40.2 17.6 40.4 18.8 39.4 19.5 C38.5 20.1 37.3 20.1 36.2 20 C35 21.1 33.4 22.2 31.4 23 C33.6 24.4 36.2 26 38.6 27.4 C39.6 28 39.2 29.3 38 29.1 C35.8 28.7 33.4 27.4 30.8 25.8 C29 25 27.2 24.4 25.2 24.2 C22.8 24.2 20.4 24.8 18.4 26.2 C16.4 28.2 14.4 30.6 12.2 33 C11.4 33.9 10 33.2 10.6 32.1 C12 29.6 13.4 27.4 14.8 25.8 C12.4 26.3 9.2 26 6.4 24.5 C5.4 24 5.8 22.3 6.8 22.8 Z"
              fill={fg}
            />
            <Path
              d="M27.8 23.8 C29.8 26.6 31.4 29.6 32.2 32.6 C32.5 33.6 31.2 34.1 30.6 33.2 C29.2 30.8 27.6 28.2 25.6 25.8 Z"
              fill={fg}
            />
            <Path
              d="M17.2 25.6 C18.8 27.8 19.8 30.2 20.4 32.6 C20.6 33.6 19.2 33.9 18.7 33 C17.6 30.8 16.4 28.8 15 26.9 Z"
              fill={fg}
            />
          </>
        )}
      </Svg>
    </View>
  );
};

/** Shared pace progress row used in Screens 20 and 27. */
export const PaceProgressRow: React.FC<{
  bucket: PaceBucket;
  index: number;
  tall?: boolean;
}> = ({ bucket, index, tall }) => {
  const pct = Math.min(100, Math.round((bucket.count / Math.max(1, bucket.maxCount)) * 100));
  return (
    <View style={[styles.paceRow, tall && styles.paceRowTall]}>
      <View style={styles.paceLabelWrap}>
        <PaceBarsIcon levelIndex={index} />
        <Text style={styles.paceLabelText} numberOfLines={1}>
          {bucket.name}
        </Text>
      </View>
      <View style={[styles.paceTrack, tall && styles.paceTrackTall]}>
        <View style={[styles.paceFill, { width: `${pct}%` }]} />
      </View>
      <Text style={styles.paceCountText}>{bucket.count}</Text>
    </View>
  );
};

/** Reusable light bottom sheet header with drag handle, condensed title, and white X button. */
const LightSheetHeader: React.FC<{
  title: string;
  onClose: () => void;
}> = ({ title, onClose }) => (
  <>
    <View style={styles.dragHandle} />
    <View style={styles.sheetHeaderRow}>
      <Text style={styles.sheetHeaderTitle}>{title}</Text>
      <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose} activeOpacity={0.8}>
        <Ionicons name="close" size={18} color="#111214" />
      </TouchableOpacity>
    </View>
  </>
);

/** Reusable key-value detail row used across Screens 21 and 25. */
const SheetKeyValueRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.kvRow}>
    <Text style={styles.kvLabel}>{label}</Text>
    <Text style={styles.kvValue} numberOfLines={2}>
      {value}
    </Text>
  </View>
);

// ---------------------------------------------------------------------------
// Screen 21: Where we'll be, map sheet
// ---------------------------------------------------------------------------
export const WhereSheetModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  meetingPoint: string;
  cityLabel: string;
  lookFor: string;
  parking: string;
  onOpenDirections: () => void;
  onCopyAddress: () => void;
}> = ({
  visible,
  onClose,
  meetingPoint,
  cityLabel,
  lookFor,
  parking,
  onOpenDirections,
  onCopyAddress,
}) => {
  const [addressCopied, setAddressCopied] = useState(false);

  const shortPinLabel = meetingPoint.includes(',')
    ? meetingPoint.split(',').slice(-1)[0].trim()
    : meetingPoint;
  const roadLabel = meetingPoint.includes(',')
    ? meetingPoint.split(',')[0].trim()
    : cityLabel || 'Beach Road';

  const handleCopy = () => {
    onCopyAddress();
    setAddressCopied(true);
    setTimeout(() => setAddressCopied(false), 2000);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheetOverlay}>
        <Pressable style={styles.sheetBackdropTap} onPress={onClose} />
        <View style={styles.lightSheetContainer}>
          <LightSheetHeader title="Where we'll be" onClose={onClose} />

          {/* Dark coastal vector map matching Screen 21 */}
          <View style={styles.mapCard}>
            <Svg width="100%" height="100%" viewBox="0 0 340 190" preserveAspectRatio="none">
              {/* Land & dark water */}
              <Rect x="0" y="0" width="340" height="190" fill="#13161B" />
              {/* Coastal Bay water on right */}
              <Path d="M 225 0 C 215 65, 212 125, 228 190 L 340 190 L 340 0 Z" fill="#0B131E" />
              {/* Subtle park zone top-left */}
              <Path d="M 45 0 Q 85 18 70 46 Q 48 64 16 42 Z" fill="#17231E" opacity={0.85} />
              {/* Subtle street grid */}
              <Line x1="58" y1="0" x2="58" y2="190" stroke="#1B1F26" strokeWidth="1.2" />
              <Line x1="112" y1="0" x2="112" y2="190" stroke="#1B1F26" strokeWidth="1.2" />
              <Line x1="168" y1="0" x2="168" y2="190" stroke="#1B1F26" strokeWidth="1.2" />
              <Line x1="0" y1="48" x2="225" y2="48" stroke="#1B1F26" strokeWidth="1.2" />
              <Line x1="0" y1="100" x2="225" y2="100" stroke="#1B1F26" strokeWidth="1.2" />
              <Line x1="0" y1="150" x2="225" y2="150" stroke="#1B1F26" strokeWidth="1.2" />
              {/* Main arterial coastal road & cross road */}
              <Path
                d="M 18 118 Q 115 110 175 116 Q 210 118 228 96"
                stroke="#2B303A"
                strokeWidth="4.5"
                fill="none"
                strokeLinecap="round"
              />
              <Path
                d="M 105 18 Q 108 100 100 185"
                stroke="#242933"
                strokeWidth="3.5"
                fill="none"
              />
            </Svg>

            <Text style={styles.mapRoadLabel} numberOfLines={1}>
              {roadLabel}
            </Text>
            <Text style={styles.mapWaterLabel}>Bay of Bengal</Text>

            <View style={styles.mapCenterPin}>
              <Text style={styles.mapCenterPinText} numberOfLines={1}>
                {shortPinLabel}
              </Text>
            </View>
          </View>

          <View style={styles.kvGroup}>
            <SheetKeyValueRow label="Meet at" value={meetingPoint} />
            <SheetKeyValueRow label="Look for" value={lookFor} />
            <SheetKeyValueRow label="Parking" value={parking} />
          </View>

          <View style={styles.whereBtnRow}>
            <TouchableOpacity style={styles.whereDarkBtn} onPress={onOpenDirections} activeOpacity={0.85}>
              <Ionicons name="navigate-outline" size={16} color="#FFFFFF" />
              <Text style={styles.whereDarkBtnText}>Directions</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.whereLightBtn} onPress={handleCopy} activeOpacity={0.85}>
              <Ionicons
                name={addressCopied ? 'checkmark-outline' : 'copy-outline'}
                size={16}
                color="#111214"
              />
              <Text style={styles.whereLightBtnText}>
                {addressCopied ? 'Copied' : 'Copy address'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// ---------------------------------------------------------------------------
// Screen 22 & 23: Past event photos + Full screen past photo viewer
// ---------------------------------------------------------------------------
export const PastPhotosModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  eventId?: string;
  eventTitle?: string;
  communityName: string;
  onShareEvent: () => void;
  onSeeNextDate: () => void;
}> = ({ visible, onClose, eventId, eventTitle = 'Event', communityName, onShareEvent, onSeeNextDate }) => {
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState<number | null>(null);
  const [photos, setPhotos] = useState<PastEventPhotoItem[]>([]);

  useEffect(() => {
    if (!visible) {
      setSelectedPhotoIdx(null);
      return;
    }
    if (!eventId) {
      setPhotos([]);
      return;
    }
    let mounted = true;
    albumService.getPhotos(eventId).then((fetched) => {
      if (!mounted) return;
      const mapped: PastEventPhotoItem[] = (fetched || []).map((p, idx) => ({
        id: p.id,
        source: resolveMediaUrl(p.uri) ? { uri: resolveMediaUrl(p.uri)! } : DiscoverPoster1,
        eventTitle,
        dateLabel: p.timestamp ? new Date(p.timestamp).toLocaleDateString() : 'Recent session',
        photoNumber: idx + 1,
      }));
      setPhotos(mapped);
    }).catch(() => {});
    return () => { mounted = false; };
  }, [visible, eventId, eventTitle]);

  const tileSize = Math.floor((SCREEN_WIDTH - 40 - 12) / 3);
  const activePhoto = selectedPhotoIdx !== null ? photos[selectedPhotoIdx] : null;

  const renderGridGroup = (title: string, items: PastEventPhotoItem[], startIndex: number) => (
    <View style={styles.photoGroupWrap}>
      <Text style={styles.photoGroupTitle}>{title}</Text>
      <View style={styles.photoGrid}>
        {items.map((item, idx) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.photoTile, { width: tileSize, height: tileSize }]}
            activeOpacity={0.85}
            onPress={() => setSelectedPhotoIdx(startIndex + idx)}
          >
            <Image source={item.source} style={styles.photoTileImage} resizeMode="cover" />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.darkFullscreenSafe}>
        {activePhoto ? (
          // Screen 23: Past photo, full screen
          <View style={styles.fullscreenViewerContainer}>
            <View style={styles.viewerTopBar}>
              <TouchableOpacity
                style={styles.darkCircleBtn}
                onPress={() => setSelectedPhotoIdx(null)}
                activeOpacity={0.8}
              >
                <Ionicons name="close" size={18} color={ONBOARDING_COLORS.textPrimary} />
              </TouchableOpacity>

              <View style={styles.viewerCountPill}>
                <Text style={styles.viewerCountText}>
                  {activePhoto.photoNumber} of {photos.length}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.darkCircleBtn}
                onPress={onShareEvent}
                activeOpacity={0.8}
              >
                <Ionicons name="share-outline" size={17} color={ONBOARDING_COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.viewerImageStage}>
              <Image source={activePhoto.source} style={styles.viewerMainImage} resizeMode="cover" />
              <TouchableOpacity
                style={styles.viewerTapLeft}
                activeOpacity={1}
                onPress={() =>
                  setSelectedPhotoIdx((prev) =>
                    prev === null || photos.length === 0 ? 0 : (prev - 1 + photos.length) % photos.length
                  )
                }
              />
              <TouchableOpacity
                style={styles.viewerTapRight}
                activeOpacity={1}
                onPress={() =>
                  setSelectedPhotoIdx((prev) =>
                    prev === null || photos.length === 0 ? 0 : (prev + 1) % photos.length
                  )
                }
              />
            </View>

            <View style={styles.viewerFooter}>
              <Text style={styles.viewerFooterTitle}>{activePhoto.eventTitle}</Text>
              <Text style={styles.viewerFooterSub}>
                {activePhoto.dateLabel}. Shared by {communityName}
              </Text>
              <TouchableOpacity
                style={styles.viewerWhiteCta}
                onPress={() => {
                  setSelectedPhotoIdx(null);
                  onSeeNextDate();
                }}
                activeOpacity={0.88}
              >
                <Text style={styles.viewerWhiteCtaText}>See this event's next date</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          // Screen 22: Past event photos grid
          <View style={styles.darkFullscreenContainer}>
            <View style={styles.darkTopBar}>
              <TouchableOpacity style={styles.darkCircleBtn} onPress={onClose} activeOpacity={0.8}>
                <Ionicons name="chevron-back" size={18} color={ONBOARDING_COLORS.textPrimary} />
              </TouchableOpacity>
              <Text style={styles.darkTopTitle} numberOfLines={1}>
                {communityName}
              </Text>
              <View style={styles.topSpacer} />
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.pastPhotosScroll}
            >
              <Text style={styles.pastEventsHeading}>Past events</Text>
              <Text style={styles.pastEventsSubtitle}>
                {photos.length > 0
                  ? `${photos.length} ${photos.length === 1 ? 'photo' : 'photos'} shared by ${communityName}.`
                  : `No past event photos have been shared by ${communityName} yet.`}
              </Text>
              {photos.length > 0 && renderGridGroup(eventTitle, photos, 0)}
            </ScrollView>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

// ---------------------------------------------------------------------------
// Screen 24: Share sheet with ✓ Link copied toast
// ---------------------------------------------------------------------------
export const ShareSheetModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  posterSource: ImageSourcePropType;
  eventTitle: string;
  shortUrl: string;
  onWhatsApp: () => void;
  onStory: () => void;
  onCopyLink: () => void;
  onMoreShare: () => void;
}> = ({
  visible,
  onClose,
  posterSource,
  eventTitle,
  shortUrl,
  onWhatsApp,
  onStory,
  onCopyLink,
  onMoreShare,
}) => {
  const [showCopiedToast, setShowCopiedToast] = useState(false);

  useEffect(() => {
    if (!visible) setShowCopiedToast(false);
  }, [visible]);

  const handleCopyPress = () => {
    onCopyLink();
    setShowCopiedToast(true);
    setTimeout(() => setShowCopiedToast(false), 2600);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheetOverlay}>
        <Pressable style={styles.sheetBackdropTap} onPress={onClose} />

        {showCopiedToast && (
          <View style={styles.linkCopiedToast}>
            <Ionicons name="checkmark" size={16} color={ONBOARDING_COLORS.textPrimary} />
            <Text style={styles.linkCopiedToastText}>Link copied</Text>
          </View>
        )}

        <View style={styles.lightSheetContainer}>
          <LightSheetHeader title="Share event" onClose={onClose} />

          <View style={styles.sharePreviewCard}>
            <Image source={posterSource} style={styles.sharePreviewThumb} resizeMode="cover" />
            <View style={styles.sharePreviewInfo}>
              <Text style={styles.sharePreviewTitle} numberOfLines={1}>
                {eventTitle}
              </Text>
              <Text style={styles.sharePreviewUrl} numberOfLines={1}>
                {shortUrl}
              </Text>
            </View>
          </View>

          <View style={styles.shareActionsRow}>
            {[
              { key: 'wa', icon: 'logo-whatsapp' as const, label: 'WhatsApp', onPress: onWhatsApp },
              { key: 'story', icon: 'logo-instagram' as const, label: 'Story', onPress: onStory },
              { key: 'copy', icon: 'copy-outline' as const, label: 'Copy link', onPress: handleCopyPress },
              { key: 'more', icon: 'ellipsis-horizontal' as const, label: 'More', onPress: onMoreShare },
            ].map((item) => (
              <TouchableOpacity
                key={item.key}
                style={styles.shareActionItem}
                onPress={item.onPress}
                activeOpacity={0.8}
              >
                <View style={styles.shareActionCircle}>
                  <Ionicons name={item.icon} size={20} color="#111214" />
                </View>
                <Text style={styles.shareActionLabel}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
};

// ---------------------------------------------------------------------------
// Screen 25: Add to calendar
// ---------------------------------------------------------------------------
export const CalendarSheetModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  whenLabel: string;
  whereLabel: string;
  reminderLabel: string;
  onGoogleCalendar: () => void;
  onAppleCalendar: () => void;
  onDownloadIcs: () => void;
}> = ({
  visible,
  onClose,
  whenLabel,
  whereLabel,
  reminderLabel,
  onGoogleCalendar,
  onAppleCalendar,
  onDownloadIcs,
}) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.sheetOverlay}>
      <Pressable style={styles.sheetBackdropTap} onPress={onClose} />
      <View style={styles.lightSheetContainer}>
        <LightSheetHeader title="Add to calendar" onClose={onClose} />

        <View style={styles.kvGroup}>
          <SheetKeyValueRow label="When" value={whenLabel} />
          <SheetKeyValueRow label="Where" value={whereLabel} />
          <SheetKeyValueRow label="Reminder" value={reminderLabel} />
        </View>

        <View style={styles.calendarOptionsCard}>
          <TouchableOpacity style={styles.calendarOptionRow} onPress={onGoogleCalendar} activeOpacity={0.75}>
            <View style={styles.calendarOptionLeft}>
              <Ionicons name="calendar-outline" size={18} color="#3B3B38" />
              <Text style={styles.calendarOptionText}>Google Calendar</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#8E8E89" />
          </TouchableOpacity>

          <View style={styles.calendarDivider} />

          <TouchableOpacity style={styles.calendarOptionRow} onPress={onAppleCalendar} activeOpacity={0.75}>
            <View style={styles.calendarOptionLeft}>
              <Ionicons name="calendar-outline" size={18} color="#3B3B38" />
              <Text style={styles.calendarOptionText}>Apple Calendar</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#8E8E89" />
          </TouchableOpacity>

          <View style={styles.calendarDivider} />

          <TouchableOpacity style={styles.calendarOptionRow} onPress={onDownloadIcs} activeOpacity={0.75}>
            <View style={styles.calendarOptionLeft}>
              <Ionicons name="share-outline" size={18} color="#3B3B38" />
              <Text style={styles.calendarOptionText}>Download .ics file</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#8E8E89" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);

// ---------------------------------------------------------------------------
// Screen 26: About, refunds and rules
// ---------------------------------------------------------------------------
export const AboutRunModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  eventTitle: string;
  whatItIs: string;
  whoItsFor: string;
  bringText: string;
  refundsText: string;
  ageText: string;
  agenda?: { time: string; title: string }[];
  sponsors?: { id?: string; name: string; logoUrl?: string; websiteUrl?: string }[];
}> = ({
  visible,
  onClose,
  eventTitle,
  whatItIs,
  whoItsFor,
  bringText,
  refundsText,
  ageText,
  agenda,
  sponsors,
}) => (
  <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
    <SafeAreaView style={styles.aboutSafe}>
      <View style={styles.aboutTopBar}>
        <TouchableOpacity style={styles.aboutBackBtn} onPress={onClose} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color="#111214" />
        </TouchableOpacity>
        <Text style={styles.aboutTopTitle} numberOfLines={1}>
          {eventTitle}
        </Text>
        <View style={styles.topSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.aboutScroll}>
        <Text style={styles.aboutHeading}>About this run</Text>

        {[
          { heading: 'What it is', body: whatItIs },
          { heading: "Who it's for", body: whoItsFor },
          { heading: 'Bring', body: bringText },
          { heading: 'Refunds', body: refundsText },
          { heading: 'Age', body: ageText },
        ].map((sec) => (
          <View key={sec.heading} style={styles.aboutSection}>
            <Text style={styles.aboutSectionTitle}>{sec.heading}</Text>
            <Text style={styles.aboutSectionBody}>{sec.body}</Text>
          </View>
        ))}

        {Array.isArray(agenda) && agenda.length > 0 && (
          <View style={styles.aboutSection}>
            <Text style={styles.aboutSectionTitle}>Schedule</Text>
            {agenda.map((item, idx) => (
              <Text key={`${item.time}-${idx}`} style={styles.aboutSectionBody}>
                {item.time} — {item.title}
              </Text>
            ))}
          </View>
        )}

        {Array.isArray(sponsors) && sponsors.length > 0 && (
          <View style={styles.aboutSection}>
            <Text style={styles.aboutSectionTitle}>Sponsors</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
              {sponsors.map((sp, idx) => {
                const logoSrc = resolveMediaUrl(sp.logoUrl);
                return (
                  <View
                    key={sp.id || `${sp.name}-${idx}`}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      backgroundColor: '#FFFFFF',
                      paddingHorizontal: 10,
                      paddingVertical: 7,
                      borderRadius: 12,
                    }}
                  >
                    {logoSrc ? (
                      <Image
                        source={{ uri: logoSrc }}
                        style={{ width: 22, height: 22, borderRadius: 6 }}
                        resizeMode="contain"
                      />
                    ) : null}
                    <Text style={styles.aboutSectionBody}>{sp.name}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  </Modal>
);

// ---------------------------------------------------------------------------
// Screen 27: Going count, names and pace sheet
// ---------------------------------------------------------------------------
export const WhoIsGoingModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  attendeeCount: number;
  paceBuckets: PaceBucket[];
  firstTimersCount: number;
  regularsCount: number;
  onGetTickets: () => void;
}> = ({
  visible,
  onClose,
  attendeeCount,
  paceBuckets,
  firstTimersCount,
  regularsCount,
  onGetTickets,
}) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.sheetOverlay}>
      <Pressable style={styles.sheetBackdropTap} onPress={onClose} />
      <View style={styles.lightSheetContainer}>
        <LightSheetHeader title="Who is going" onClose={onClose} />

        <Text style={styles.goingLeadText}>
          {attendeeCount} people are going. You'll see first names in your pace group after you book.
        </Text>

        <View style={styles.goingPaceList}>
          {paceBuckets.map((bucket, idx) => (
            <PaceProgressRow key={bucket.name} bucket={bucket} index={idx} tall />
          ))}
        </View>

        <View style={styles.goingSummaryPill}>
          <View style={styles.avatarStack}>
            <Image source={WelcomeCollageImg} style={[styles.stackAvatar, { marginLeft: 0 }]} />
            <Image source={RunnerSunriseBg} style={styles.stackAvatar} />
            <Image source={DiscoverPoster1} style={styles.stackAvatar} />
          </View>
          <Text style={styles.goingSummaryText} numberOfLines={1}>
            {firstTimersCount} first-timers and {regularsCount} regulars.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.goingDarkCta}
          onPress={() => {
            onClose();
            onGetTickets();
          }}
          activeOpacity={0.88}
        >
          <Text style={styles.goingDarkCtaText}>Get ticket to see names</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  sheetBackdropTap: {
    flex: 1,
  },
  lightSheetContainer: {
    backgroundColor: '#F3F2EE',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#B8B8B3',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetHeaderTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 25,
    color: '#111214',
    letterSpacing: -0.2,
  },
  sheetCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Pace Bars & Progress Rows
  paceBarsWrap: {
    width: 14,
    height: 11,
    justifyContent: 'space-between',
    marginRight: 8,
  },
  paceBarLine: {
    height: 2,
    borderRadius: 1,
    backgroundColor: '#D6D6D1',
  },
  paceBarTop: {
    width: 6,
  },
  paceBarMid: {
    width: 10,
  },
  paceBarBot: {
    width: 14,
  },
  paceBarDark: {
    backgroundColor: '#111214',
  },
  paceBarLight: {
    backgroundColor: '#F5F5F7',
  },
  paceBarDimDark: {
    backgroundColor: '#484B55',
  },
  paceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  paceRowTall: {
    gap: 12,
  },
  paceLabelWrap: {
    width: 92,
    flexDirection: 'row',
    alignItems: 'center',
  },
  paceLabelText: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  paceTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#E9E8E3',
    overflow: 'hidden',
  },
  paceTrackTall: {
    height: 6,
  },
  paceFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#111214',
  },
  paceCountText: {
    width: 24,
    textAlign: 'right',
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.medium,
  },

  // Key-Value Detail Rows
  kvGroup: {
    marginTop: 16,
    gap: 9,
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  },
  kvLabel: {
    fontSize: 13,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  kvValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.semibold,
  },

  // Screen 21: Map card & actions
  mapCard: {
    height: 196,
    borderRadius: 16,
    backgroundColor: '#13161B',
    overflow: 'hidden',
    marginTop: 14,
    position: 'relative',
  },
  mapRoadLabel: {
    position: 'absolute',
    left: 16,
    top: '56%',
    fontSize: 11,
    color: '#8E95A0',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  mapWaterLabel: {
    position: 'absolute',
    right: 16,
    top: 22,
    fontSize: 11,
    color: '#5F7188',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  mapCenterPin: {
    position: 'absolute',
    left: '44%',
    top: '48%',
    backgroundColor: '#161A20',
    borderWidth: 1,
    borderColor: '#363C46',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  mapCenterPinText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  whereBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  whereDarkBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1B1C1E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  whereDarkBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  whereLightBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  whereLightBtnText: {
    color: '#111214',
    fontSize: 14,
    fontFamily: ONBOARDING_FONTS.semibold,
  },

  // Screen 22 & 23: Dark fullscreen gallery & viewer
  darkFullscreenSafe: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  darkFullscreenContainer: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  darkTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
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
  darkTopTitle: {
    fontSize: 14.5,
    color: ONBOARDING_COLORS.textPrimary,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  topSpacer: {
    width: 38,
  },
  pastPhotosScroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  pastEventsHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 29,
    color: ONBOARDING_COLORS.textPrimary,
    marginTop: 4,
  },
  pastEventsSubtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: ONBOARDING_COLORS.textSecondary,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 6,
    marginBottom: 20,
  },
  photoGroupWrap: {
    marginBottom: 22,
  },
  photoGroupTitle: {
    fontSize: 13.5,
    color: ONBOARDING_COLORS.textPrimary,
    fontFamily: ONBOARDING_FONTS.semibold,
    marginBottom: 10,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  photoTile: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: ONBOARDING_COLORS.surface,
  },
  photoTileImage: {
    width: '100%',
    height: '100%',
  },
  fullscreenViewerContainer: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
    justifyContent: 'space-between',
  },
  viewerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 12,
  },
  viewerCountPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: ONBOARDING_COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
  },
  viewerCountText: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 12.5,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  viewerImageStage: {
    flex: 1,
    justifyContent: 'center',
    position: 'relative',
    marginVertical: 6,
  },
  viewerMainImage: {
    width: '100%',
    height: '100%',
  },
  viewerTapLeft: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '35%',
  },
  viewerTapRight: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '65%',
  },
  viewerFooter: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
  },
  viewerFooterTitle: {
    fontSize: 16,
    color: ONBOARDING_COLORS.textPrimary,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  viewerFooterSub: {
    fontSize: 12.5,
    color: ONBOARDING_COLORS.textSecondary,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
    marginBottom: 14,
  },
  viewerWhiteCta: {
    height: 48,
    borderRadius: 24,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerWhiteCtaText: {
    color: ONBOARDING_COLORS.pillWhiteText,
    fontSize: 14,
    fontFamily: ONBOARDING_FONTS.bold,
  },

  // Screen 24: Share Sheet & Link copied toast
  linkCopiedToast: {
    position: 'absolute',
    top: 56,
    left: 18,
    right: 18,
    zIndex: 20,
    backgroundColor: '#121317',
    borderWidth: 1,
    borderColor: '#2B2D35',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  linkCopiedToastText: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 14,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  sharePreviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
  },
  sharePreviewThumb: {
    width: 52,
    height: 52,
    borderRadius: 10,
  },
  sharePreviewInfo: {
    flex: 1,
  },
  sharePreviewTitle: {
    fontSize: 15,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  sharePreviewUrl: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  shareActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 18,
    marginBottom: 4,
  },
  shareActionItem: {
    alignItems: 'center',
    gap: 6,
  },
  shareActionCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareActionLabel: {
    fontSize: 11.5,
    color: '#3B3B38',
    fontFamily: ONBOARDING_FONTS.medium,
  },

  // Screen 25: Calendar options
  calendarOptionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    marginTop: 18,
    overflow: 'hidden',
  },
  calendarOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  calendarOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  calendarOptionText: {
    fontSize: 14,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  calendarDivider: {
    height: 1,
    backgroundColor: '#EFEFEA',
    marginLeft: 46,
  },

  // Screen 26: About this run
  aboutSafe: {
    flex: 1,
    backgroundColor: '#F3F2EE',
  },
  aboutTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
  },
  aboutBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aboutTopTitle: {
    fontSize: 15,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  aboutScroll: {
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  aboutHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 29,
    color: '#111214',
    marginTop: 4,
    marginBottom: 18,
  },
  aboutSection: {
    marginBottom: 18,
  },
  aboutSectionTitle: {
    fontSize: 14,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    marginBottom: 5,
  },
  aboutSectionBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#63635F',
    fontFamily: ONBOARDING_FONTS.regular,
  },

  // Screen 27: Who is going
  goingLeadText: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#6E6E6A',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 10,
    marginBottom: 18,
  },
  goingPaceList: {
    gap: 14,
    marginBottom: 18,
  },
  goingSummaryPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    marginLeft: -8,
  },
  goingSummaryText: {
    flex: 1,
    fontSize: 13,
    color: '#5C5C58',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  goingDarkCta: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goingDarkCtaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
});
