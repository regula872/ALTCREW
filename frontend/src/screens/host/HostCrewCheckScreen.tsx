import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton, HostCheckPop } from './HostUI';
import { resolveMediaUrl } from '../../services/apiClient';
import { pickShoePhoto } from '../../features/shoes/shoeLockerState';

export interface HostCrewCheckScreenProps {
  crewName?: string;
  crewSlug?: string;
  bio?: string;
  activities?: string[];
  logoUri?: string | null;
  coverUri?: string | null;
  onCoverChange?: (nextCoverUri: string | null) => Promise<void> | void;
  onPageColorChange?: (color: string) => void;
  onBack: () => void;
  onEdit?: () => void;
  onCreateMyCrew: () => Promise<void | boolean> | void;
  onViewCrew?: () => void;
}

const getInitials = (name: string): string => {
  const parts = (name || 'AC').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0] || 'AC').slice(0, 2).toUpperCase();
};

export const HostCrewCheckScreen: React.FC<HostCrewCheckScreenProps> = ({
  crewName = '',
  crewSlug = '',
  bio = '',
  activities = [],
  logoUri = null,
  coverUri: coverUriProp = null,
  onCoverChange,
  onPageColorChange,
  onBack,
  onEdit,
  onCreateMyCrew,
  onViewCrew,
}) => {
  const [coverUri, setCoverUri] = useState<string | null>(coverUriProp || null);
  const [pageColor, setPageColor] = useState<string>(HOST_COLORS.swatches[0]);
  const [showColorSheet, setShowColorSheet] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    setCoverUri(coverUriProp || null);
  }, [coverUriProp]);

  const handlePickCover = async () => {
    const uri = await pickShoePhoto('library');
    if (uri) {
      setCoverUri(uri);
      if (onCoverChange) await onCoverChange(uri);
    }
  };

  const handleCreateCrew = async () => {
    if (isCreating) return;
    setCreateError(null);
    setIsCreating(true);
    try {
      const result = await onCreateMyCrew();
      if (result === false) {
        setCreateError('Could not create crew. Please check your details and try again.');
        return;
      }
      setShowSuccessModal(true);
    } catch (err: any) {
      setCreateError(
        err?.message || 'Could not create crew. Please check your connection and try again.'
      );
    } finally {
      setIsCreating(false);
    }
  };

  const resolvedCover = resolveMediaUrl(coverUri) || coverUri;
  const resolvedLogo = logoUri ? resolveMediaUrl(logoUri) || logoUri : null;
  const displayCrewName = crewName.trim() || 'Your Crew';
  const displaySlug = crewSlug.trim() || 'your.crew';
  const initials = getInitials(displayCrewName);

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader currentStep={4} totalSteps={4} onBack={onBack} />

        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>Check your crew page</Text>

          <View style={styles.previewCard}>
            <View style={[styles.coverWrap, { backgroundColor: pageColor }]}>
              {resolvedCover ? (
                <Image source={{ uri: resolvedCover }} style={styles.coverImg} resizeMode="cover" />
              ) : null}

              <View style={styles.coverActionsRow}>
                <TouchableOpacity
                  style={styles.actionChip}
                  onPress={handlePickCover}
                  activeOpacity={0.85}
                >
                  <Ionicons name="image-outline" size={12} color={HOST_COLORS.paper} />
                  <Text style={styles.actionChipText}>Cover</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionChip}
                  onPress={() => setShowColorSheet(true)}
                  activeOpacity={0.85}
                >
                  <View style={[styles.swatchDotSmall, { backgroundColor: pageColor }]} />
                  <Text style={styles.actionChipText}>Page colour</Text>
                </TouchableOpacity>
                {onEdit && (
                  <TouchableOpacity style={styles.actionChip} onPress={onEdit} activeOpacity={0.85}>
                    <Ionicons name="pencil" size={12} color={HOST_COLORS.paper} />
                    <Text style={styles.actionChipText}>Edit</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <View style={[styles.monogramCircle, { backgroundColor: pageColor }]}>
              {resolvedLogo ? (
                <Image
                  source={{ uri: resolvedLogo }}
                  style={{ width: '100%', height: '100%', borderRadius: 28 }}
                  resizeMode="cover"
                />
              ) : (
                <Text style={styles.monogramText}>{initials}</Text>
              )}
            </View>

            <View style={styles.cardBody}>
              <Text style={styles.crewName}>{displayCrewName}</Text>
              <Text style={styles.crewUrl}>altcrew.in/{displaySlug}</Text>
              {bio.trim() ? <Text style={styles.crewBio}>{bio.trim()}</Text> : null}

              <View style={styles.tagsRow}>
                {activities.slice(0, 4).map((tag, idx) => (
                  <View key={`${tag}-${idx}`} style={styles.tagChip}>
                    <Text style={styles.tagChipText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <HostPillButton
            label="Looks great"
            variant="paper"
            loading={isCreating}
            onPress={handleCreateCrew}
          />
          <Text style={styles.footnote}>You can change this anytime from the Crew tab.</Text>
        </View>
      </SafeAreaView>

      {/* Page colour swatch picker sheet */}
      <Modal
        visible={showColorSheet}
        transparent
        animationType="slide"
        onRequestClose={() => setShowColorSheet(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setShowColorSheet(false)} />
          <View style={styles.sheetCard}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Page colour</Text>
            <View style={styles.swatchesRow}>
              {HOST_COLORS.swatches.map((color) => {
                const selected = pageColor === color;
                return (
                  <TouchableOpacity
                    key={color}
                    style={[
                      styles.swatchCircle,
                      { backgroundColor: color },
                      selected && styles.swatchCircleSelected,
                    ]}
                    onPress={() => {
                      setPageColor(color);
                      onPageColorChange?.(color);
                      setShowColorSheet(false);
                    }}
                    activeOpacity={0.85}
                  >
                    {selected && <Ionicons name="checkmark" size={20} color={HOST_COLORS.paper} />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowSuccessModal(false);
          onViewCrew?.();
        }}
      >
        <View style={styles.statusOverlay}>
          <View style={styles.statusCard}>
            <HostCheckPop size={68} bgColor="#1DB954" iconColor="#FFFFFF" showRipple style={{ marginBottom: 18 }} />
            <Text style={styles.statusTitle}>Crew created successfully!</Text>
            <Text style={styles.statusSub}>
              {displayCrewName} is now live in your My Crews list.
            </Text>
            <HostPillButton
              label="View Crew"
              variant="dark"
              onPress={() => {
                setShowSuccessModal(false);
                onViewCrew?.();
              }}
              style={{ width: '100%' }}
            />
          </View>
        </View>
      </Modal>

      {/* Error Modal */}
      <Modal
        visible={Boolean(createError)}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateError(null)}
      >
        <View style={styles.statusOverlay}>
          <View style={styles.statusCard}>
            <View style={styles.errorCircle}>
              <Ionicons name="alert" size={30} color={HOST_COLORS.errorOnPaper} />
            </View>
            <Text style={styles.statusTitle}>Couldn&apos;t create crew</Text>
            <Text style={styles.statusSub}>{createError}</Text>
            <HostPillButton
              label="Retry"
              variant="dark"
              onPress={handleCreateCrew}
              style={{ width: '100%' }}
            />
            <TouchableOpacity
              style={styles.statusSecondaryBtn}
              onPress={() => setCreateError(null)}
              activeOpacity={0.8}
            >
              <Text style={styles.statusSecondaryText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 32,
    color: HOST_COLORS.paper,
    lineHeight: 36,
    marginBottom: 18,
  },
  previewCard: {
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 24,
    overflow: 'hidden',
  },
  coverWrap: {
    width: '100%',
    height: 164,
    position: 'relative',
  },
  coverImg: { width: '100%', height: '100%' },
  coverActionsRow: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionChip: {
    backgroundColor: 'rgba(10,10,11,0.78)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  swatchDotSmall: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  actionChipText: {
    color: HOST_COLORS.paper,
    fontSize: 11.5,
    fontFamily: HOST_FONTS.semibold,
  },
  monogramCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 3,
    borderColor: HOST_COLORS.paper,
    marginTop: -29,
    marginLeft: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    color: HOST_COLORS.paper,
    fontSize: 16,
    fontFamily: HOST_FONTS.extrabold,
  },
  cardBody: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 20,
  },
  crewName: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 26,
    color: HOST_COLORS.black,
  },
  crewUrl: {
    fontSize: 12.5,
    color: HOST_COLORS.greyOnPaper,
    fontFamily: HOST_FONTS.medium,
    marginTop: 2,
  },
  crewBio: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#34363A',
    fontFamily: HOST_FONTS.regular,
    marginTop: 10,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  tagChip: {
    backgroundColor: HOST_COLORS.paperAlt,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  tagChipText: {
    fontSize: 12.5,
    color: HOST_COLORS.black,
    fontFamily: HOST_FONTS.semibold,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingBottom: 22,
    gap: 10,
  },
  footnote: {
    fontSize: 12,
    color: HOST_COLORS.greyDim,
    fontFamily: HOST_FONTS.regular,
    textAlign: 'center',
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#141518',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A3B40',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 24,
    color: HOST_COLORS.paper,
    marginBottom: 16,
  },
  swatchesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  swatchCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  swatchCircleSelected: {
    borderColor: HOST_COLORS.paper,
    borderWidth: 3,
  },
  statusOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  statusCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 26,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: 'center',
  },
  errorCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FCECEC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  statusTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 24,
    color: HOST_COLORS.black,
    textAlign: 'center',
    marginBottom: 8,
  },
  statusSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    color: HOST_COLORS.greyOnPaper,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 22,
  },
  statusSecondaryBtn: {
    marginTop: 12,
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  statusSecondaryText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 13.5,
    color: HOST_COLORS.greyOnPaper,
  },
});
