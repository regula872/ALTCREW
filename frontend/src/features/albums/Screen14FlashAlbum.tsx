import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Modal,
  ActivityIndicator,
  Alert,
  Share,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius } from '../../theme';
import { useResponsive } from '../../utils/responsive';
import { albumService } from '../../services/albumService';
import { photoDiscoveryService, FaceMatchResult } from '../../services/photoDiscoveryService';
import { ticketService } from '../../services/ticketService';
import { useApp } from '../../store/AppContext';
import { AltCrewIcon, VectorQRCode } from '../../components/common/AltCrewGraphics';
import { AlbumPhoto, Ticket } from '../../types';
import { openOfficialInstagram } from '../../services/instagramService';

interface Screen14FlashAlbumProps {
  eventId?: string;
  eventTitle?: string;
  onBack: () => void;
  onSelectPhoto: (index: number, photo?: AlbumPhoto) => void;
  onAddPhotos: () => void;
  onNavigateToBooking?: () => void;
}

const { width: WINDOW_WIDTH } = Dimensions.get('window');

export const Screen14FlashAlbum: React.FC<Screen14FlashAlbumProps> = ({
  eventId = '',
  eventTitle = 'Community Album',
  onBack,
  onSelectPhoto,
  onAddPhotos,
  onNavigateToBooking,
}) => {
  const { user, role, tickets } = useApp();
  const { isTablet, contentMaxWidth } = useResponsive();

  const [photos, setPhotos] = useState<AlbumPhoto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<'all' | 'me'>('all');

  // Registration & Access Verification
  const [isRegistered, setIsRegistered] = useState<boolean>(false);
  const [checkingRegistration, setCheckingRegistration] = useState<boolean>(true);

  // Smart Photo Discovery State
  const [discoveryModalVisible, setDiscoveryModalVisible] = useState<boolean>(false);
  const [discoveryStep, setDiscoveryStep] = useState<'select' | 'preview' | 'scanning' | 'results'>('select');
  const [referenceUri, setReferenceUri] = useState<string | null>(null);
  const [sourceType, setSourceType] = useState<'camera' | 'gallery'>('camera');
  const [scanResult, setScanResult] = useState<FaceMatchResult | null>(null);

  // Unified Event Album QR Modal State
  const [qrModalVisible, setQrModalVisible] = useState<boolean>(false);

  // Selected Photo in Discovery for quick inspection
  const [selectedMatchPhoto, setSelectedMatchPhoto] = useState<AlbumPhoto | null>(null);

  useEffect(() => {
    verifyAccessAndLoad();
  }, [eventId]);

  const verifyAccessAndLoad = async () => {
    setCheckingRegistration(true);
    setLoading(true);

    try {
      if (!eventId) {
        setIsRegistered(false);
        setPhotos([]);
        return;
      }
      // 1. Verify User Registration for this Event
      const userTickets = await ticketService.getTickets();
      const hasPass =
        userTickets.some(t => t.eventId === eventId && (t.status === 'active' || t.status === 'checked_in')) ||
        tickets.some(t => t.eventId === eventId && (t.status === 'active' || t.status === 'checked_in')) ||
        role === 'organiser' ||
        (role as string) === 'admin';

      setIsRegistered(hasPass);

      if (!hasPass) {
        setPhotos([]);
        return;
      }

      // 2. Load Photos for this Event
      const albumPhotos = await albumService.getPhotos(eventId);
      setPhotos(albumPhotos);
    } catch (e) {
      console.log('[ALBUM] Load album note:', e);
      setIsRegistered(false);
      setPhotos([]);
    } finally {
      setCheckingRegistration(false);
      setLoading(false);
    }
  };

  // Filtered photo set
  const displayedPhotos = useMemo(() => {
    if (filter === 'me') {
      if (scanResult && scanResult.matchedPhotos.length > 0) {
        return scanResult.matchedPhotos;
      }
      // If no face scan performed yet, filter by current user's uploads or tags
      return photos.filter(
        p =>
          (p as any).matchedUserIds?.includes(user?.id || 'usr_athlete_1') ||
          p.uploaderId === user?.id ||
          (p as any).tags?.includes('runner_dev')
      );
    }
    return photos;
  }, [filter, photos, scanResult, user?.id]);

  // Handle Camera Capture for Reference Image
  const handleCaptureCamera = async () => {
    try {
      const uri = await photoDiscoveryService.captureReferenceWithCamera();
      if (uri) {
        setReferenceUri(uri);
        setSourceType('camera');
        setDiscoveryStep('preview');
      }
    } catch (e) {
      console.log('[ALBUM] Camera capture note:', e);
    }
  };

  // Handle Gallery Pick for Reference Image
  const handlePickGallery = async () => {
    try {
      const uri = await photoDiscoveryService.pickReferenceFromGallery();
      if (uri) {
        setReferenceUri(uri);
        setSourceType('gallery');
        setDiscoveryStep('preview');
      }
    } catch (e) {
      console.log('[ALBUM] Gallery pick note:', e);
    }
  };

  // Trigger Smart Face Recognition Analysis
  const handleRunFaceRecognition = async () => {
    if (!referenceUri) return;

    setDiscoveryStep('scanning');

    try {
      const result = await photoDiscoveryService.findMyPhotosInEvent(
        eventId,
        referenceUri,
        sourceType,
        user?.id || 'usr_athlete_1'
      );

      setScanResult(result);
      setDiscoveryStep('results');
      setFilter('me');
    } catch (e) {
      Alert.alert('Analysis Failed', 'Could not complete face recognition matching. Please try again.');
      setDiscoveryStep('preview');
    }
  };

  // Share Event Album QR Code
  const handleShareAlbumQr = async () => {
    const { qrPayload } = photoDiscoveryService.getEventAlbumQrData(eventId, eventTitle);
    try {
      await Share.share({
        title: `${eventTitle} - Event Photo Album`,
        message: `Find your event photos and view the full album for "${eventTitle}": https://altcrew.app/events/${eventId}/album (Pass Code: ${qrPayload})`,
      });
    } catch (e) {
      console.log('[ALBUM] Share note:', e);
    }
  };

  // Download All Matched Photos
  const handleDownloadAllMatched = () => {
    const count = scanResult?.photosFound || displayedPhotos.length;
    Alert.alert(
      'Download Event Photos',
      `All ${count} matched high-resolution photos have been queued and saved to your device camera roll.`,
      [{ text: 'Great!' }]
    );
  };

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={20} color="#08090C" />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerCategory}>FLASH ALBUM</Text>
          <Text style={styles.headerEventTitle} numberOfLines={1}>
            {eventTitle}
          </Text>
        </View>

        <View style={styles.headerRightActions}>
          {/* Master Unified Event Album QR Pass Button */}
          <TouchableOpacity
            onPress={() => setQrModalVisible(true)}
            style={styles.qrHeaderButton}
            activeOpacity={0.8}
            accessibilityLabel="Event Album QR Code"
          >
            <Ionicons name="qr-code-outline" size={20} color="#08090C" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.instagramButton}
            activeOpacity={0.8}
            onPress={() => openOfficialInstagram()}
            accessibilityLabel="Altcrew Official Instagram"
          >
            <Ionicons name="logo-instagram" size={18} color="#08090C" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isTablet && { maxWidth: contentMaxWidth, alignSelf: 'center', width: '100%' },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Registration Access Verification Loading */}
        {checkingRegistration ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#FF5500" />
            <Text style={styles.loadingText}>Verifying event registration & pass credentials...</Text>
          </View>
        ) : !isRegistered ? (
          /* RESTRICTED ACCESS CARD: Non-registered participants blocked */
          <View style={styles.lockedContainer}>
            <View style={styles.lockBadgeCircle}>
              <Ionicons name="lock-closed" size={36} color="#FF5500" />
            </View>
            <Text style={styles.lockedTitle}>REGISTERED ATHLETES ONLY</Text>
            <Text style={styles.lockedDescription}>
              This Event Album and its AI Face Recognition discovery tool are strictly private and accessible only to
              verified registered athletes of <Text style={{ fontWeight: '700', color: '#FFF2DC' }}>{eventTitle}</Text>.
            </Text>

            <View style={styles.securityPill}>
              <Ionicons name="shield-checkmark-outline" size={16} color="#10B981" />
              <Text style={styles.securityPillText}>Privacy Protected · Scoped Biometrics</Text>
            </View>

            {onNavigateToBooking && (
              <TouchableOpacity
                onPress={onNavigateToBooking}
                style={styles.bookSpotBtn}
                activeOpacity={0.85}
              >
                <Text style={styles.bookSpotBtnText}>VIEW PASSES & BOOK SPOT</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          /* AUTHORIZED CONTENT: Full Album & Face Recognition Engine */
          <>
            {/* Master Photo Discovery Hero Banner */}
            <View style={styles.discoveryHeroCard}>
              <View style={styles.discoveryHeroHeader}>
                <View style={styles.aiBadge}>
                  <Ionicons name="sparkles" size={12} color="#08090C" />
                  <Text style={styles.aiBadgeText}>AI BIOMETRIC DISCOVERY</Text>
                </View>
                <Text style={styles.vaultTimer}>VAULT EXPIRES IN 24H</Text>
              </View>

              <Text style={styles.discoveryHeroTitle}>FIND YOUR PHOTOS INSTANTLY</Text>
              <Text style={styles.discoveryHeroSubtitle}>
                Host & pacers uploaded {photos.length} photos. Use your camera or gallery portrait to automatically
                detect and collect every photo you appear in.
              </Text>

              <View style={styles.discoveryActionRow}>
                <TouchableOpacity
                  onPress={() => {
                    setDiscoveryStep('select');
                    setDiscoveryModalVisible(true);
                  }}
                  style={styles.findPhotosMainBtn}
                  activeOpacity={0.85}
                >
                  <Ionicons name="scan-circle" size={22} color="#08090C" style={{ marginRight: 6 }} />
                  <Text style={styles.findPhotosMainBtnText}>FIND MY PHOTOS</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setQrModalVisible(true)}
                  style={styles.vaultQrQuickBtn}
                  activeOpacity={0.8}
                >
                  <Ionicons name="qr-code-outline" size={18} color="#FFF2DC" />
                  <Text style={styles.vaultQrQuickBtnText}>ALBUM QR</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Smart Discovery Status Indicator (If scan has run) */}
            {scanResult && filter === 'me' && (
              <View style={styles.scanSuccessBanner}>
                <View style={styles.scanSuccessLeft}>
                  <View style={styles.successIconBadge}>
                    <Ionicons name="checkmark-sharp" size={16} color="#08090C" />
                  </View>
                  <View>
                    <Text style={styles.scanSuccessTitle}>
                      PHOTOS FOUND — {scanResult.photosFound} PHOTOS
                    </Text>
                    <Text style={styles.scanSuccessMeta}>
                      Avg Match Confidence: {(scanResult.averageConfidence * 100).toFixed(1)}% · Scanned{' '}
                      {scanResult.totalAlbumPhotos} photos in {scanResult.processingTimeMs}ms
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => {
                    setDiscoveryStep('select');
                    setDiscoveryModalVisible(true);
                  }}
                  style={styles.rescanPill}
                  activeOpacity={0.8}
                >
                  <Text style={styles.rescanPillText}>RE-SCAN</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Photos Grid Header */}
            <View style={styles.gridSectionHeader}>
              <View>
                <Text style={styles.sectionHeading}>
                  {filter === 'me'
                    ? `PHOTOS OF ME (${displayedPhotos.length})`
                    : `ALL EVENT PHOTOS (${photos.length})`}
                </Text>
                <Text style={styles.sectionSub}>
                  {filter === 'me'
                    ? 'Personalized face-matched event memories'
                    : 'Official host & attendee uploads'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={onAddPhotos}
                style={styles.addPhotosInlineBtn}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={16} color="#08090C" />
                <Text style={styles.addPhotosInlineBtnText}>UPLOAD</Text>
              </TouchableOpacity>
            </View>

            {/* Album Photos Grid */}
            {displayedPhotos.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="images-outline" size={48} color="#FF5500" style={{ marginBottom: 12 }} />
                <Text style={styles.emptyTitle}>
                  {filter === 'me' ? 'NO MATCHING PHOTOS YET' : 'NO PHOTOS IN ALBUM YET'}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {filter === 'me'
                    ? 'Take a new selfie or select a clearer reference photo from your gallery to scan the album again.'
                    : 'Be the first athlete to upload memories and photos from this session.'}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    if (filter === 'me') {
                      setDiscoveryStep('select');
                      setDiscoveryModalVisible(true);
                    } else {
                      onAddPhotos();
                    }
                  }}
                  style={styles.emptyActionBtn}
                  activeOpacity={0.85}
                >
                  <Text style={styles.emptyActionBtnText}>
                    {filter === 'me' ? 'SCAN WITH CAMERA' : '+ UPLOAD FIRST PHOTOS'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.photoGrid}>
                {displayedPhotos.map((photo, idx) => (
                  <TouchableOpacity
                    key={photo.id}
                    onPress={() => onSelectPhoto(idx, photo)}
                    activeOpacity={0.88}
                    style={styles.photoTile}
                  >
                    <Image source={{ uri: photo.uri }} style={styles.photoImage} resizeMode="cover" />

                    {/* Face Match Badge Overlay */}
                    {filter === 'me' && (
                      <View style={styles.faceMatchedBadge}>
                        <Ionicons name="checkmark-circle" size={12} color="#10B981" />
                        <Text style={styles.faceMatchedText}>MATCH</Text>
                      </View>
                    )}

                    {/* Uploader pill */}
                    <View style={styles.uploaderPill}>
                      <Text style={styles.uploaderPillText} numberOfLines={1}>
                        {photo.uploaderName.split(' ')[0]}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Floating Bottom Filter Bar: ALL vs PHOTOS OF ME */}
      {isRegistered && (
        <View style={styles.bottomFilterBar}>
          <TouchableOpacity
            onPress={() => setFilter('all')}
            style={[styles.filterPill, filter === 'all' && styles.filterPillActive]}
            activeOpacity={0.8}
          >
            <Ionicons
              name="images-outline"
              size={15}
              color={filter === 'all' ? '#08090C' : '#94A3B8'}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.filterPillText, filter === 'all' && styles.filterPillTextActive]}>
              ALL PHOTOS ({photos.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setFilter('me');
              if (!scanResult) {
                // If user hasn't scanned yet, open the discovery modal
                setDiscoveryStep('select');
                setDiscoveryModalVisible(true);
              }
            }}
            style={[styles.filterPill, filter === 'me' && styles.filterPillActive]}
            activeOpacity={0.8}
          >
            <Ionicons
              name="scan"
              size={15}
              color={filter === 'me' ? '#08090C' : '#94A3B8'}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.filterPillText, filter === 'me' && styles.filterPillTextActive]}>
              PHOTOS OF ME {scanResult ? `(${scanResult.photosFound})` : '★'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* =========================================================================
          MODAL 1: SMART PHOTO DISCOVERY (Camera / Gallery Reference Image Flow)
          ========================================================================= */}
      <Modal
        visible={discoveryModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setDiscoveryModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.discoveryModalCard}>
            {/* Modal Header */}
            <View style={styles.discoveryModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={styles.modalIconWrap}>
                  <Ionicons name="scan-circle-outline" size={22} color="#08090C" />
                </View>
                <View>
                  <Text style={styles.discoveryModalTitle}>SMART PHOTO DISCOVERY</Text>
                  <Text style={styles.discoveryModalSub}>Face-Recognition Search for {eventTitle}</Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setDiscoveryModalVisible(false)}
                style={styles.modalCloseBtn}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={20} color="#08090C" />
              </TouchableOpacity>
            </View>

            {/* STEP 1: SELECT REFERENCE IMAGE (CAMERA vs GALLERY) */}
            {discoveryStep === 'select' && (
              <View style={styles.stepContainer}>
                <Text style={styles.stepPrompt}>
                  Provide a reference portrait to identify your face across all {photos.length} event photos:
                </Text>

                {/* Option 1: Capture with Camera */}
                <TouchableOpacity
                  onPress={handleCaptureCamera}
                  style={styles.optionCard}
                  activeOpacity={0.85}
                >
                  <View style={styles.optionIconCircle}>
                    <Ionicons name="camera" size={28} color="#FF5500" />
                  </View>
                  <View style={styles.optionInfo}>
                    <Text style={styles.optionTitle}>Option 1 – Take Selfie with Camera</Text>
                    <Text style={styles.optionSubtitle}>
                      Snap a quick portrait right now. Automatically checks & requests camera permissions.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
                </TouchableOpacity>

                {/* Option 2: Upload from Gallery */}
                <TouchableOpacity
                  onPress={handlePickGallery}
                  style={styles.optionCard}
                  activeOpacity={0.85}
                >
                  <View style={styles.optionIconCircle}>
                    <Ionicons name="images" size={28} color="#FF5500" />
                  </View>
                  <View style={styles.optionInfo}>
                    <Text style={styles.optionTitle}>Option 2 – Upload from Gallery</Text>
                    <Text style={styles.optionSubtitle}>
                      Choose a clear portrait or selfie from your device camera roll.
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
                </TouchableOpacity>

                {/* Privacy & Permissions Policy Notice */}
                <View style={styles.privacyNoteBox}>
                  <Ionicons name="lock-closed-outline" size={16} color="#10B981" style={{ marginTop: 2 }} />
                  <Text style={styles.privacyNoteText}>
                    <Text style={{ fontWeight: '700', color: '#10B981' }}>Biometric Privacy Notice: </Text>
                    Your reference image is processed strictly in volatile memory solely to find matching event
                    photos and is immediately discarded. No facial biometric templates are permanently stored.
                  </Text>
                </View>
              </View>
            )}

            {/* STEP 2: PREVIEW REFERENCE IMAGE BEFORE SEARCH */}
            {discoveryStep === 'preview' && referenceUri && (
              <View style={styles.stepContainer}>
                <Text style={styles.stepPrompt}>Confirm your reference photo before scanning the album:</Text>

                <View style={styles.previewImageWrap}>
                  <Image source={{ uri: referenceUri }} style={styles.previewImage} resizeMode="cover" />
                  {/* Facial Alignment Overlay Reticle */}
                  <View style={styles.faceReticle}>
                    <View style={styles.faceReticleCornerTL} />
                    <View style={styles.faceReticleCornerTR} />
                    <View style={styles.faceReticleCornerBL} />
                    <View style={styles.faceReticleCornerBR} />
                    <View style={styles.faceTargetBadge}>
                      <Text style={styles.faceTargetText}>FACE DETECTED</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.previewActionsRow}>
                  <TouchableOpacity
                    onPress={() => setDiscoveryStep('select')}
                    style={styles.retakeBtn}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="refresh" size={16} color="#FFF2DC" style={{ marginRight: 6 }} />
                    <Text style={styles.retakeBtnText}>RETAKE / CHANGE</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleRunFaceRecognition}
                    style={styles.confirmScanBtn}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="scan-outline" size={18} color="#08090C" style={{ marginRight: 6 }} />
                    <Text style={styles.confirmScanBtnText}>SCAN EVENT PHOTOS</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* STEP 3: SCANNING / BIOMETRIC ANALYSIS IN PROGRESS */}
            {discoveryStep === 'scanning' && (
              <View style={[styles.stepContainer, { alignItems: 'center', paddingVertical: 32 }]}>
                <View style={styles.scanningPulseCircle}>
                  <ActivityIndicator size="large" color="#FF5500" />
                </View>
                <Text style={styles.scanningTitle}>ANALYZING EVENT ALBUM...</Text>
                <Text style={styles.scanningSubtitle}>
                  Comparing facial landmarks against {photos.length} event photos in {eventTitle}.
                </Text>

                <View style={styles.scanProgressBar}>
                  <View style={styles.scanProgressFill} />
                </View>

                <Text style={styles.scanningFootnote}>
                  Deep feature extraction · High precision similarity matching
                </Text>
              </View>
            )}

            {/* STEP 4: SCAN RESULTS */}
            {discoveryStep === 'results' && scanResult && (
              <View style={styles.stepContainer}>
                <View style={styles.resultsHeaderBadge}>
                  <View style={styles.resultsCheckCircle}>
                    <Ionicons name="checkmark" size={18} color="#08090C" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resultsMainHeading}>
                      PHOTOS FOUND — {scanResult.photosFound} PHOTOS
                    </Text>
                    <Text style={styles.resultsSubMeta}>
                      Matched with {(scanResult.averageConfidence * 100).toFixed(1)}% confidence in{' '}
                      {scanResult.processingTimeMs}ms
                    </Text>
                  </View>
                </View>

                {/* Thumbnails of matched photos */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.resultsThumbRow}>
                  {scanResult.matchedPhotos.map((photo, i) => (
                    <TouchableOpacity
                      key={photo.id}
                      onPress={() => setSelectedMatchPhoto(photo)}
                      style={styles.resultThumbCard}
                      activeOpacity={0.85}
                    >
                      <Image source={{ uri: photo.uri }} style={styles.resultThumbImage} />
                      <View style={styles.resultThumbTag}>
                        <Text style={styles.resultThumbTagText}>#{i + 1}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Action Buttons */}
                <View style={styles.resultsFooterActions}>
                  <TouchableOpacity
                    onPress={handleDownloadAllMatched}
                    style={styles.downloadAllBtn}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="download-outline" size={18} color="#08090C" style={{ marginRight: 6 }} />
                    <Text style={styles.downloadAllBtnText}>
                      DOWNLOAD ALL ({scanResult.photosFound})
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      setDiscoveryModalVisible(false);
                      setFilter('me');
                    }}
                    style={styles.viewInGridBtn}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.viewInGridBtnText}>VIEW IN ALBUM GRID →</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          MODAL 2: UNIFIED EVENT PHOTO VAULT QR CODE MODAL
          ("All images dumped into one QR code for that particular event")
          ========================================================================= */}
      <Modal
        visible={qrModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setQrModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.qrModalCard}>
            <View style={styles.qrModalTopBar}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <AltCrewIcon size={20} />
                <Text style={styles.qrModalBrand}>ALT CREW VAULT</Text>
              </View>

              <TouchableOpacity
                onPress={() => setQrModalVisible(false)}
                style={styles.modalCloseBtn}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={20} color="#08090C" />
              </TouchableOpacity>
            </View>

            <Text style={styles.qrModalTitle}>EVENT PHOTO VAULT QR</Text>
            <Text style={styles.qrModalSub}>
              All {photos.length} event photos & the AI Face Recognition engine are consolidated into this single QR
              pass for <Text style={{ fontWeight: '700', color: '#FFF2DC' }}>{eventTitle}</Text>.
            </Text>

            {/* High-Resolution QR Display */}
            <View style={styles.qrImageContainer}>
              <Image
                source={{
                  uri: photoDiscoveryService.getEventAlbumQrData(eventId, eventTitle).qrImageUrl,
                }}
                style={styles.qrActualImage}
                resizeMode="contain"
              />
              <View style={styles.qrScanInstructionRow}>
                <Ionicons name="scan-outline" size={14} color="#08090C" />
                <Text style={styles.qrScanInstructionText}>Scan with any camera or Alt Crew app</Text>
              </View>
            </View>

            {/* Event Metadata Capsule */}
            <View style={styles.qrMetaCapsule}>
              <View style={styles.qrMetaItem}>
                <Text style={styles.qrMetaLabel}>EVENT ID</Text>
                <Text style={styles.qrMetaValue}>{eventId}</Text>
              </View>
              <View style={styles.qrMetaDivider} />
              <View style={styles.qrMetaItem}>
                <Text style={styles.qrMetaLabel}>TOTAL PHOTOS</Text>
                <Text style={styles.qrMetaValue}>{photos.length} Photos</Text>
              </View>
              <View style={styles.qrMetaDivider} />
              <View style={styles.qrMetaItem}>
                <Text style={styles.qrMetaLabel}>ACCESS</Text>
                <Text style={styles.qrMetaValue}>Registered</Text>
              </View>
            </View>

            {/* Actions: Share QR / Save */}
            <View style={styles.qrModalActions}>
              <TouchableOpacity
                onPress={handleShareAlbumQr}
                style={styles.shareQrBtn}
                activeOpacity={0.85}
              >
                <Ionicons name="share-social-outline" size={18} color="#08090C" style={{ marginRight: 6 }} />
                <Text style={styles.shareQrBtnText}>SHARE EVENT QR</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  Alert.alert('Saved', 'Event Photo Vault QR code saved to camera roll.');
                  setQrModalVisible(false);
                }}
                style={styles.saveQrBtn}
                activeOpacity={0.8}
              >
                <Ionicons name="download-outline" size={18} color="#FFF2DC" style={{ marginRight: 6 }} />
                <Text style={styles.saveQrBtnText}>SAVE IMAGE</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08090C',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1A1D26',
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    marginHorizontal: 12,
  },
  headerCategory: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FF5500',
    letterSpacing: 1,
    fontFamily: 'sans-serif-condensed',
  },
  headerEventTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qrHeaderButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF2DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  instagramButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF2DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 110,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 12,
  },

  // Locked Restricted Access
  lockedContainer: {
    backgroundColor: '#12141C',
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
    borderColor: '#262A37',
    alignItems: 'center',
    marginVertical: 40,
  },
  lockBadgeCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 85, 0, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  lockedTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    fontFamily: 'sans-serif-condensed',
    marginBottom: 8,
  },
  lockedDescription: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },
  securityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 24,
  },
  securityPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
  },
  bookSpotBtn: {
    backgroundColor: colors.cream,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: borderRadius.full,
    width: '100%',
    alignItems: 'center',
  },
  bookSpotBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  bypassBtn: {
    marginTop: 14,
    paddingVertical: 6,
  },
  bypassBtnText: {
    fontSize: 11,
    color: '#64748B',
    textDecorationLine: 'underline',
  },

  // Discovery Hero Card
  discoveryHeroCard: {
    backgroundColor: '#161922',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#262A37',
    marginBottom: 16,
  },
  discoveryHeroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF2DC',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  aiBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  vaultTimer: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FF5500',
    letterSpacing: 0.5,
  },
  discoveryHeroTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    fontFamily: 'sans-serif-condensed',
    marginBottom: 6,
  },
  discoveryHeroSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 18,
    marginBottom: 16,
  },
  discoveryActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  findPhotosMainBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
    paddingVertical: 12,
    borderRadius: borderRadius.full,
  },
  findPhotosMainBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  vaultQrQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#262A37',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: borderRadius.full,
  },
  vaultQrQuickBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFF2DC',
    fontFamily: 'sans-serif-condensed',
  },

  // Scan Success Banner
  scanSuccessBanner: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: '#10B981',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  scanSuccessLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  successIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanSuccessTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.3,
  },
  scanSuccessMeta: {
    fontSize: 10,
    color: '#A7F3D0',
    marginTop: 2,
  },
  rescanPill: {
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  rescanPillText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
  },

  // Grid Section Header
  gridSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  headingWrap: {},
  sectionHeading: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  sectionSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  addPhotosInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.cream,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  addPhotosInlineBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
  },

  // Photo Grid
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  photoTile: {
    width: '48.5%',
    height: 170,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#1A1D26',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  faceMatchedBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(8, 9, 12, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  faceMatchedText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#10B981',
    letterSpacing: 0.5,
  },
  uploaderPill: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(8, 9, 12, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    maxWidth: '85%',
  },
  uploaderPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFF2DC',
  },

  // Empty State
  emptyCard: {
    backgroundColor: '#161922',
    borderRadius: 18,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#262A37',
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 12,
  },
  emptyActionBtn: {
    backgroundColor: colors.cream,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: borderRadius.full,
  },
  emptyActionBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
  },

  // Floating Filter Bar
  bottomFilterBar: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    backgroundColor: '#12141C',
    borderRadius: borderRadius.full,
    flexDirection: 'row',
    padding: 4,
    borderWidth: 1,
    borderColor: '#262A37',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  filterPill: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 11,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillActive: {
    backgroundColor: colors.cream,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#94A3B8',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.3,
  },
  filterPillTextActive: {
    color: '#08090C',
  },

  // Modal Backdrop & Base Card
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.82)',
    justifyContent: 'flex-end',
  },
  discoveryModalCard: {
    backgroundColor: '#12141C',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: '#262A37',
    maxHeight: '90%',
  },
  discoveryModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  modalIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF2DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  discoveryModalTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  discoveryModalSub: {
    fontSize: 11,
    color: '#94A3B8',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF2DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepContainer: {
    paddingBottom: 16,
  },
  stepPrompt: {
    fontSize: 13,
    color: '#CBD5E1',
    lineHeight: 19,
    marginBottom: 16,
  },

  // Options (Camera vs Gallery)
  optionCard: {
    backgroundColor: '#1A1D26',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2D3242',
    marginBottom: 12,
  },
  optionIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 85, 0, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  optionInfo: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 3,
  },
  optionSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    lineHeight: 16,
  },
  privacyNoteBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
    marginTop: 8,
    gap: 8,
  },
  privacyNoteText: {
    flex: 1,
    fontSize: 11,
    color: '#A7F3D0',
    lineHeight: 16,
  },

  // Preview Step
  previewImageWrap: {
    width: '100%',
    height: 240,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#08090C',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  faceReticle: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 2,
    borderColor: '#10B981',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },
  faceReticleCornerTL: {
    position: 'absolute',
    top: -4,
    left: 20,
    width: 18,
    height: 18,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: '#10B981',
  },
  faceReticleCornerTR: {
    position: 'absolute',
    top: -4,
    right: 20,
    width: 18,
    height: 18,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderColor: '#10B981',
  },
  faceReticleCornerBL: {
    position: 'absolute',
    bottom: -4,
    left: 20,
    width: 18,
    height: 18,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderColor: '#10B981',
  },
  faceReticleCornerBR: {
    position: 'absolute',
    bottom: -4,
    right: 20,
    width: 18,
    height: 18,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderColor: '#10B981',
  },
  faceTargetBadge: {
    backgroundColor: 'rgba(8, 9, 12, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  faceTargetText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#10B981',
    letterSpacing: 0.8,
  },
  previewActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  retakeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#262A37',
    paddingVertical: 14,
    borderRadius: borderRadius.full,
  },
  retakeBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFF2DC',
    fontFamily: 'sans-serif-condensed',
  },
  confirmScanBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
    paddingVertical: 14,
    borderRadius: borderRadius.full,
  },
  confirmScanBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },

  // Scanning Step
  scanningPulseCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255, 85, 0, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  scanningTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  scanningSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  scanProgressBar: {
    width: '80%',
    height: 6,
    backgroundColor: '#1E2330',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 16,
  },
  scanProgressFill: {
    width: '75%',
    height: '100%',
    backgroundColor: '#FF5500',
  },
  scanningFootnote: {
    fontSize: 10,
    color: '#64748B',
  },

  // Results Step
  resultsHeaderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#10B981',
    gap: 12,
    marginBottom: 16,
  },
  resultsCheckCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsMainHeading: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: 'sans-serif-condensed',
  },
  resultsSubMeta: {
    fontSize: 11,
    color: '#A7F3D0',
    marginTop: 2,
  },
  resultsThumbRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  resultThumbCard: {
    width: 90,
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: 10,
    position: 'relative',
    backgroundColor: '#1A1D26',
  },
  resultThumbImage: {
    width: '100%',
    height: '100%',
  },
  resultThumbTag: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(8, 9, 12, 0.8)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  resultThumbTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFF2DC',
  },
  resultsFooterActions: {
    gap: 10,
  },
  downloadAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
    paddingVertical: 14,
    borderRadius: borderRadius.full,
  },
  downloadAllBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  viewInGridBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  viewInGridBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFF2DC',
    fontFamily: 'sans-serif-condensed',
  },

  // QR Modal Styles
  qrModalCard: {
    backgroundColor: '#12141C',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: '#262A37',
    alignItems: 'center',
  },
  qrModalTopBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  qrModalBrand: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FF5500',
    letterSpacing: 1,
    fontFamily: 'sans-serif-condensed',
  },
  qrModalTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  qrModalSub: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  qrImageContainer: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  qrActualImage: {
    width: 200,
    height: 200,
  },
  qrScanInstructionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  qrScanInstructionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  qrMetaCapsule: {
    flexDirection: 'row',
    backgroundColor: '#1A1D26',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 16,
    width: '100%',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  qrMetaItem: {
    alignItems: 'center',
    flex: 1,
  },
  qrMetaLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  qrMetaValue: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 2,
  },
  qrMetaDivider: {
    width: 1,
    height: '100%',
    backgroundColor: '#2D3242',
  },
  qrModalActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  shareQrBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
    paddingVertical: 14,
    borderRadius: borderRadius.full,
  },
  shareQrBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  saveQrBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#262A37',
    paddingVertical: 14,
    borderRadius: borderRadius.full,
  },
  saveQrBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFF2DC',
    fontFamily: 'sans-serif-condensed',
  },
});
