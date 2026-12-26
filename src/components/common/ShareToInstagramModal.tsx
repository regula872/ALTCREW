import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ALTRCEW_OFFICIAL_INSTAGRAM_URL,
  ALTRCEW_INSTAGRAM_HANDLE,
  generateInstagramCaption,
  shareToInstagramStory,
  copyTextToClipboard,
  openOfficialInstagram,
} from '../../services/instagramService';
import {
  campaignTrackingService,
  TrackingChannelType,
} from '../../services/campaignTrackingService';
import { AltEvent } from '../../types';

interface ShareToInstagramModalProps {
  visible: boolean;
  onClose: () => void;
  event: AltEvent;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const ShareToInstagramModal: React.FC<ShareToInstagramModalProps> = ({
  visible,
  onClose,
  event,
}) => {
  const [selectedChannel, setSelectedChannel] = useState<TrackingChannelType>('ig_story');
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [isOpening, setIsOpening] = useState(false);

  const trackingUrl = `https://altcrew.app/e/${(event.title || 'event')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')}?ref=${selectedChannel}`;

  const venueDisplay =
    event.venue?.name || event.location || event.meetingPoint || event.locationCity || 'Central Location';

  const generatedCaption = generateInstagramCaption(
    {
      title: event.title,
      dateDisplay: event.dateDisplay || event.date,
      venueName: venueDisplay,
      location: venueDisplay,
      activity: event.activity,
      hostName: event.hostName,
      communityName: event.communityName,
    },
    trackingUrl,
    selectedChannel
  );

  const showToast = (msg: string) => {
    setCopiedNotice(msg);
    setTimeout(() => {
      setCopiedNotice(null);
    }, 2800);
  };

  const handleCopyLinkOnly = async () => {
    await copyTextToClipboard(trackingUrl);
    await campaignTrackingService.recordLinkView(event.id, selectedChannel);
    showToast('Tracking link copied to clipboard! 📋');
  };

  const handleCopyCaptionOnly = async () => {
    await copyTextToClipboard(generatedCaption);
    await campaignTrackingService.recordLinkView(event.id, selectedChannel);
    showToast('Instagram caption copied! 📋');
  };

  const handleShareToInstagram = async () => {
    setIsOpening(true);
    await campaignTrackingService.recordLinkView(event.id, selectedChannel);
    const res = await shareToInstagramStory(generatedCaption, trackingUrl);
    setIsOpening(false);
    showToast(res.message);
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View style={styles.igIconBadge}>
                <Ionicons name="logo-instagram" size={20} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.sheetTitle}>SHARE TO INSTAGRAM</Text>
                <Text style={styles.sheetSubtitle}>
                  Story, Reel & Bio campaign generator
                </Text>
              </View>
            </View>

            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Ionicons name="close" size={20} color="#08090C" />
            </TouchableOpacity>
          </View>

          {/* Toast Notice */}
          {copiedNotice && (
            <View style={styles.toastCard}>
              <Ionicons name="checkmark-circle" size={16} color="#10B981" />
              <Text style={styles.toastText}>{copiedNotice}</Text>
            </View>
          )}

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Channel Tabs */}
            <View style={styles.channelBar}>
              <TouchableOpacity
                onPress={() => setSelectedChannel('ig_story')}
                style={[styles.channelChip, selectedChannel === 'ig_story' && styles.channelChipActive]}
              >
                <Ionicons
                  name="camera-outline"
                  size={14}
                  color={selectedChannel === 'ig_story' ? '#FFFFFF' : '#64748B'}
                />
                <Text
                  style={[
                    styles.channelChipText,
                    selectedChannel === 'ig_story' && styles.channelChipTextActive,
                  ]}
                >
                  STORY
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setSelectedChannel('ig_bio')}
                style={[styles.channelChip, selectedChannel === 'ig_bio' && styles.channelChipActive]}
              >
                <Ionicons
                  name="link-outline"
                  size={14}
                  color={selectedChannel === 'ig_bio' ? '#FFFFFF' : '#64748B'}
                />
                <Text
                  style={[
                    styles.channelChipText,
                    selectedChannel === 'ig_bio' && styles.channelChipTextActive,
                  ]}
                >
                  BIO LINK
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setSelectedChannel('ig_reel')}
                style={[styles.channelChip, selectedChannel === 'ig_reel' && styles.channelChipActive]}
              >
                <Ionicons
                  name="videocam-outline"
                  size={14}
                  color={selectedChannel === 'ig_reel' ? '#FFFFFF' : '#64748B'}
                />
                <Text
                  style={[
                    styles.channelChipText,
                    selectedChannel === 'ig_reel' && styles.channelChipTextActive,
                  ]}
                >
                  REEL
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setSelectedChannel('whatsapp')}
                style={[styles.channelChip, selectedChannel === 'whatsapp' && styles.channelChipActive]}
              >
                <Ionicons
                  name="logo-whatsapp"
                  size={14}
                  color={selectedChannel === 'whatsapp' ? '#FFFFFF' : '#64748B'}
                />
                <Text
                  style={[
                    styles.channelChipText,
                    selectedChannel === 'whatsapp' && styles.channelChipTextActive,
                  ]}
                >
                  WHATSAPP
                </Text>
              </TouchableOpacity>
            </View>

            {/* Visual Instagram Story 9:16 Mockup Card */}
            <View style={styles.storyCardPreview}>
              {/* Top Banner with Altcrew logo & tag banner */}
              <View style={styles.storyTopBar}>
                <View style={styles.storyBrandPill}>
                  <Text style={styles.storyBrandText}>ALTCREW</Text>
                </View>
                <View style={styles.storyOfficialPill}>
                  <Text style={styles.storyOfficialTag}>TAG {ALTRCEW_INSTAGRAM_HANDLE}</Text>
                </View>
              </View>

              {/* Event Content */}
              <View style={styles.storyContentBlock}>
                <View style={styles.storyActivityPill}>
                  <Text style={styles.storyActivityText}>
                    {(event.activity || 'ATHLETICS').toUpperCase()} · SESSION
                  </Text>
                </View>

                <Text style={styles.storyTitleText} numberOfLines={2}>
                  {event.title.toUpperCase()}
                </Text>

                <View style={styles.storyMetaBadge}>
                  <Ionicons name="calendar" size={13} color="#FF5500" />
                  <Text style={styles.storyMetaText}>
                    {event.dateDisplay || event.date || 'Upcoming'}
                  </Text>
                </View>

                <View style={styles.storyMetaBadge}>
                  <Ionicons name="location" size={13} color="#FF5500" />
                  <Text style={styles.storyMetaText} numberOfLines={1}>
                    {venueDisplay}
                  </Text>
                </View>

                {/* Simulated Instagram Link Sticker */}
                <View style={styles.storyLinkSticker}>
                  <Ionicons name="link" size={14} color="#08090C" />
                  <Text style={styles.storyLinkStickerText} numberOfLines={1}>
                    altcrew.app/e/{(event.title || 'event').toLowerCase().slice(0, 15)}...
                  </Text>
                </View>
              </View>

              {/* Bottom host credit bar */}
              <View style={styles.storyFooter}>
                <Text style={styles.storyFooterCredit}>
                  HOSTED BY {(event.communityName || 'ALTCREW').toUpperCase()}
                </Text>
                <Text style={styles.storyFooterSub}>TAP LINK STICKER TO RSVP</Text>
              </View>
            </View>

            {/* Tracking Link Row */}
            <View style={styles.linkRowCard}>
              <View style={styles.linkRowLeft}>
                <Text style={styles.linkUrlLabel}>
                  {selectedChannel.toUpperCase().replace('_', ' ')} TRACKING URL
                </Text>
                <Text style={styles.linkUrlText} numberOfLines={1}>
                  {trackingUrl}
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleCopyLinkOnly}
                style={styles.copyLinkSmallBtn}
                activeOpacity={0.8}
              >
                <Ionicons name="copy-outline" size={14} color="#08090C" />
                <Text style={styles.copyLinkSmallBtnText}>COPY</Text>
              </TouchableOpacity>
            </View>

            {/* Generated Caption Box */}
            <View style={styles.captionBox}>
              <View style={styles.captionBoxHeader}>
                <Text style={styles.captionHeaderTitle}>READY-TO-POST CAPTION</Text>
                <TouchableOpacity onPress={handleCopyCaptionOnly} activeOpacity={0.7}>
                  <Text style={styles.copyCaptionActionText}>COPY TEXT 📋</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.captionContentText}>{generatedCaption}</Text>
            </View>

            {/* Altcrew Official Instagram Repost Feature Note */}
            <TouchableOpacity
              onPress={openOfficialInstagram}
              style={styles.officialFeatureCard}
              activeOpacity={0.85}
            >
              <View style={styles.officialFeatureLeft}>
                <Ionicons name="sparkles" size={18} color="#FF5500" />
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={styles.officialFeatureTitle}>
                    Get Featured on {ALTRCEW_INSTAGRAM_HANDLE}
                  </Text>
                  <Text style={styles.officialFeatureDesc}>
                    Tag our official handle in your story or reel. Our team reposts weekly sessions to 50k+ athletes!
                  </Text>
                </View>
              </View>
              <Ionicons name="open-outline" size={16} color="#FF5500" />
            </TouchableOpacity>

            {/* Primary Action Button: SHARE TO INSTAGRAM */}
            <TouchableOpacity
              onPress={handleShareToInstagram}
              disabled={isOpening}
              style={styles.primaryShareBtn}
              activeOpacity={0.85}
            >
              <Ionicons name="logo-instagram" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.primaryShareBtnText}>
                {isOpening ? 'OPENING INSTAGRAM...' : 'COPY CAPTION & OPEN INSTAGRAM'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '100%',
    maxWidth: 500,
    maxHeight: '92%',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  igIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#E1306C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetTitle: {
    fontSize: 16,
    fontFamily: 'Outfit-Bold',
    fontWeight: '800',
    color: '#08090C',
    letterSpacing: 0.5,
  },
  sheetSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  toastText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46',
  },
  scrollContent: {
    paddingBottom: 10,
  },
  channelBar: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  channelChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  channelChipActive: {
    backgroundColor: '#08090C',
    borderColor: '#08090C',
  },
  channelChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.3,
  },
  channelChipTextActive: {
    color: '#FFFFFF',
  },
  storyCardPreview: {
    backgroundColor: '#08090C',
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: '#1E293B',
    marginBottom: 14,
  },
  storyTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  storyBrandPill: {
    backgroundColor: '#FF5500',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  storyBrandText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#08090C',
    letterSpacing: 1,
  },
  storyOfficialPill: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  storyOfficialTag: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
  },
  storyContentBlock: {
    marginVertical: 4,
  },
  storyActivityPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#334155',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 6,
  },
  storyActivityText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.5,
  },
  storyTitleText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  storyMetaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  storyMetaText: {
    fontSize: 12,
    color: '#CBD5E1',
    fontWeight: '600',
  },
  storyLinkSticker: {
    marginTop: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    transform: [{ rotate: '-2deg' }],
  },
  storyLinkStickerText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#08090C',
  },
  storyFooter: {
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  storyFooterCredit: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748B',
  },
  storyFooterSub: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FF5500',
  },
  linkRowCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  linkRowLeft: {
    flex: 1,
    marginRight: 8,
  },
  linkUrlLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 2,
  },
  linkUrlText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#08090C',
  },
  copyLinkSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFD700',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  copyLinkSmallBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#08090C',
  },
  captionBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 12,
  },
  captionBoxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  captionHeaderTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  copyCaptionActionText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FF5500',
  },
  captionContentText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#334155',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  officialFeatureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FFEDD5',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  officialFeatureLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  officialFeatureTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#9A3412',
  },
  officialFeatureDesc: {
    fontSize: 11,
    color: '#C2410C',
    marginTop: 2,
    lineHeight: 15,
  },
  primaryShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#08090C',
    borderRadius: 12,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 3,
  },
  primaryShareBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});
