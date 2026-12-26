import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  Image,
  ImageSourcePropType,
  StatusBar,
  Pressable,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { SHEET_STONE_BG } from '../tickets/BookingConfirmationViews';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');

export interface Screen63PhotoViewerProps {
  isOwnPhoto?: boolean;
  uploaderName?: string;
  uploadTime?: string;
  photoSource?: ImageSourcePropType;
  onClose: () => void;
  onOpenInstagramShare?: () => void;
  onAskToRemove?: () => void;
  onDeletePhoto?: () => void;
}

export const Screen63PhotoViewer: React.FC<Screen63PhotoViewerProps> = ({
  isOwnPhoto = false,
  uploaderName: initialUploaderName = 'Attendee',
  uploadTime: initialUploadTime = '',
  photoSource,
  onClose,
  onOpenInstagramShare,
  onAskToRemove,
  onDeletePhoto,
}) => {
  const [moreModalVisible, setMoreModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const uploaderName = isOwnPhoto ? 'You' : initialUploaderName;
  const subLabel = initialUploadTime || (isOwnPhoto ? 'Uploaded by you' : 'Flash album photo');

  const resolvedPhoto = photoSource || (isOwnPhoto ? DiscoverPoster1 : DiscoverPoster2);

  const handleSave = async () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
    const uri = typeof photoSource === 'object' && photoSource && 'uri' in photoSource
      ? (photoSource as { uri?: string }).uri
      : undefined;
    try {
      await Share.share({
        message: uri || `Flash album photo by ${uploaderName} on AltCrew`,
        ...(uri ? { url: uri } : {}),
      });
    } catch {
      // cancelled
    }
  };

  const handleReport = () => {
    setMoreModalVisible(false);
    Alert.alert(
      'Photo reported',
      'Thanks for flagging. The host and AltCrew safety team have been notified.'
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.darkCircleBtn} onPress={onClose} activeOpacity={0.8}>
          <Ionicons name="close" size={18} color={ONBOARDING_COLORS.textPrimary} />
        </TouchableOpacity>

        <View style={styles.uploaderPill}>
          <Image source={WelcomeCollageImg} style={styles.uploaderAvatar} />
          <View>
            <Text style={styles.uploaderName}>{uploaderName}</Text>
            <Text style={styles.uploaderSub}>{subLabel}</Text>
          </View>
        </View>

        <View style={styles.topSpacer} />
      </View>

      {/* Main Photo Stage */}
      <View style={styles.photoStage}>
        <Image source={resolvedPhoto} style={styles.mainImage} resizeMode="cover" />
      </View>

      {/* Bottom 3 Action Tiles */}
      <View style={styles.bottomActionsRow}>
        <TouchableOpacity style={styles.actionTile} onPress={handleSave} activeOpacity={0.82}>
          <Ionicons
            name={savedNotice ? 'bookmark' : 'bookmark-outline'}
            size={19}
            color={ONBOARDING_COLORS.textPrimary}
          />
          <Text style={styles.actionTileLabel}>{savedNotice ? 'Saved' : 'Save'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionTile}
          onPress={onOpenInstagramShare}
          activeOpacity={0.82}
        >
          <Ionicons name="logo-instagram" size={19} color={ONBOARDING_COLORS.textPrimary} />
          <Text style={styles.actionTileLabel}>Instagram</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionTile}
          onPress={() => {
            if (isOwnPhoto) setDeleteModalVisible(true);
            else setMoreModalVisible(true);
          }}
          activeOpacity={0.82}
        >
          <Ionicons name="ellipsis-horizontal" size={19} color={ONBOARDING_COLORS.textPrimary} />
          <Text style={styles.actionTileLabel}>More</Text>
        </TouchableOpacity>
      </View>

      {/* Screen 66: More Sheet (Someone else's photo) */}
      <Modal
        visible={moreModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMoreModalVisible(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setMoreModalVisible(false)} />
          <View style={styles.stoneSheet}>
            <View style={styles.dragHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>This photo</Text>
              <TouchableOpacity
                style={styles.sheetCloseBtn}
                onPress={() => setMoreModalVisible(false)}
                activeOpacity={0.8}
              >
                <Ionicons name="close" size={18} color="#111214" />
              </TouchableOpacity>
            </View>

            <View style={styles.sheetCard}>
              <TouchableOpacity
                style={styles.sheetRow}
                onPress={() => {
                  setMoreModalVisible(false);
                  if (onAskToRemove) onAskToRemove();
                }}
                activeOpacity={0.75}
              >
                <Ionicons name="flag-outline" size={18} color="#111214" />
                <View style={styles.sheetRowTextCol}>
                  <Text style={styles.sheetRowTitle}>Ask the host to remove it</Text>
                  <Text style={styles.sheetRowSub}>{uploaderName} won't see who asked</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#8E8E89" />
              </TouchableOpacity>

              <View style={styles.sheetDivider} />

              <TouchableOpacity style={styles.sheetRow} onPress={handleReport} activeOpacity={0.75}>
                <Ionicons name="warning-outline" size={18} color="#B82E26" />
                <View style={styles.sheetRowTextCol}>
                  <Text style={styles.sheetRowDanger}>Report this photo</Text>
                  <Text style={styles.sheetRowSub}>Something unsafe or not okay</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#8E8E89" />
              </TouchableOpacity>
            </View>

            <Text style={styles.sheetFootnote}>
              Only the host can remove someone else's photo.
            </Text>

            <TouchableOpacity
              style={styles.sheetCancelWrap}
              onPress={() => setMoreModalVisible(false)}
              activeOpacity={0.75}
            >
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Screen 66d: Delete Your Own Photo Modal */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View style={styles.deleteOverlay}>
          <View style={styles.deleteDialogCard}>
            <View style={styles.deleteIconCircle}>
              <Ionicons name="trash-outline" size={20} color="#111214" />
            </View>

            <Text style={styles.deleteTitle}>Delete this photo?</Text>
            <Text style={styles.deleteSubtitle}>
              It leaves the album for everyone. People who already saved it keep their copy.
            </Text>

            <TouchableOpacity
              style={styles.deleteRedBtn}
              onPress={() => {
                setDeleteModalVisible(false);
                if (onDeletePhoto) onDeletePhoto();
                else onClose();
              }}
              activeOpacity={0.88}
            >
              <Text style={styles.deleteRedText}>Delete for everyone</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.keepItWrap}
              onPress={() => setDeleteModalVisible(false)}
              activeOpacity={0.75}
            >
              <Text style={styles.keepItText}>Keep it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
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
  uploaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: ONBOARDING_COLORS.surface,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  uploaderAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  uploaderName: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 12,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  uploaderSub: {
    color: ONBOARDING_COLORS.textSecondary,
    fontSize: 10.5,
    fontFamily: ONBOARDING_FONTS.regular,
  },
  topSpacer: {
    width: 38,
  },
  photoStage: {
    flex: 1,
    justifyContent: 'center',
    marginVertical: 6,
  },
  mainImage: {
    width: '100%',
    height: '100%',
  },
  bottomActionsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 22,
  },
  actionTile: {
    flex: 1,
    height: 62,
    backgroundColor: ONBOARDING_COLORS.surface,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  actionTileLabel: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 12,
    fontFamily: ONBOARDING_FONTS.medium,
  },

  // Screen 66 Stone Sheet
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  stoneSheet: {
    backgroundColor: SHEET_STONE_BG,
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
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
    color: '#111214',
  },
  sheetCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    overflow: 'hidden',
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 12,
  },
  sheetRowTextCol: {
    flex: 1,
  },
  sheetRowTitle: {
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  sheetRowDanger: {
    fontSize: 14.5,
    color: '#B82E26',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  sheetRowSub: {
    fontSize: 12,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 1,
  },
  sheetDivider: {
    height: 1,
    backgroundColor: '#EFEFEA',
    marginLeft: 46,
  },
  sheetFootnote: {
    fontSize: 12,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 14,
  },
  sheetCancelWrap: {
    marginTop: 16,
    alignSelf: 'center',
  },
  sheetCancelText: {
    fontSize: 14,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    textDecorationLine: 'underline',
  },

  // Screen 66d Delete Dialog
  deleteOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  deleteDialogCard: {
    width: '100%',
    backgroundColor: SHEET_STONE_BG,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
  },
  deleteIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  deleteTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
    color: '#111214',
    textAlign: 'center',
  },
  deleteSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  deleteRedBtn: {
    width: '100%',
    height: 48,
    borderRadius: 24,
    backgroundColor: '#B32B23',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteRedText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  keepItWrap: {
    marginTop: 14,
  },
  keepItText: {
    color: '#111214',
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.bold,
    textDecorationLine: 'underline',
  },
});
