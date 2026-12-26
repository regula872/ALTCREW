import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Switch,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ALTRCEW_OFFICIAL_INSTAGRAM_URL,
  ALTRCEW_INSTAGRAM_HANDLE,
  copyTextToClipboard,
  openOfficialInstagram,
} from '../../services/instagramService';
import {
  campaignTrackingService,
  EventCampaignReport,
  CampaignChannelStats,
  TrackingChannelType,
} from '../../services/campaignTrackingService';
import { ShareToInstagramModal } from './ShareToInstagramModal';
import { AltEvent } from '../../types';

interface CampaignTrackingCardProps {
  event: AltEvent;
  onOpenLiveCheckIn?: () => void;
}

export const CampaignTrackingCard: React.FC<CampaignTrackingCardProps> = ({
  event,
}) => {
  const [report, setReport] = useState<EventCampaignReport | null>(null);
  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isIgConnected, setIsIgConnected] = useState(false);

  useEffect(() => {
    loadReport();
  }, [event.id, event.title]);

  const loadReport = async () => {
    const data = await campaignTrackingService.getEventCampaignReport(
      event.id,
      event.title
    );
    setReport(data);
  };

  const handleCopy = async (url: string, key: string, channel: TrackingChannelType) => {
    await copyTextToClipboard(url);
    await campaignTrackingService.recordLinkView(event.id, channel);
    await loadReport();
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleToggleInstagramConnect = (val: boolean) => {
    setIsIgConnected(val);
    if (val) {
      Alert.alert(
        'Instagram Business Connected 📸',
        `Linked to Meta Graph API. Altcrew will automatically format and draft event posts, story countdowns, and reel previews for ${event.communityName || 'your crew'}.`
      );
    } else {
      Alert.alert('Instagram Disconnected', 'Automatic social publishing turned off.');
    }
  };

  if (!report) {
    return null;
  }

  return (
    <View style={styles.cardContainer}>
      {/* Title Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={styles.igGradientBadge}>
            <Ionicons name="logo-instagram" size={16} color="#FFFFFF" />
          </View>
          <View>
            <Text style={styles.headerTitle}>INSTAGRAM & CAMPAIGN TRACKING</Text>
            <Text style={styles.headerSubtitle}>
              Multi-channel RSVP links, conversions & auto-publish
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => setShareModalVisible(true)}
          style={styles.shareStoryHeaderBtn}
          activeOpacity={0.8}
        >
          <Ionicons name="share-social" size={13} color="#FFFFFF" />
          <Text style={styles.shareStoryHeaderText}>SHARE TO IG</Text>
        </TouchableOpacity>
      </View>

      {/* Main Public RSVP Link Bar */}
      <View style={styles.mainLinkCard}>
        <View style={styles.mainLinkInfo}>
          <Text style={styles.mainLinkLabel}>PUBLIC RSVP LINK (APP & WEB)</Text>
          <Text style={styles.mainLinkUrl} numberOfLines={1}>
            {report.publicBaseUrl}
          </Text>
          <Text style={styles.mainLinkHint}>
            Opens app if installed · opens web RSVP page if not installed
          </Text>
        </View>

        <View style={styles.mainLinkActions}>
          <TouchableOpacity
            onPress={() => handleCopy(report.publicBaseUrl, 'main', 'ig_bio')}
            style={[
              styles.copyBtn,
              copiedKey === 'main' && styles.copyBtnSuccess,
            ]}
            activeOpacity={0.8}
          >
            <Ionicons
              name={copiedKey === 'main' ? 'checkmark' : 'copy-outline'}
              size={13}
              color="#08090C"
            />
            <Text style={styles.copyBtnText}>
              {copiedKey === 'main' ? 'COPIED!' : 'COPY'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Aggregated Performance Metric Pills */}
      <View style={styles.metricPillsRow}>
        <View style={styles.metricPill}>
          <Text style={styles.metricValue}>{report.totalViews.toLocaleString()}</Text>
          <Text style={styles.metricLabel}>TOTAL VIEWS</Text>
        </View>

        <View style={styles.metricPill}>
          <Text style={[styles.metricValue, { color: '#10B981' }]}>
            {report.totalRsvps.toLocaleString()}
          </Text>
          <Text style={styles.metricLabel}>CONFIRMED RSVPS</Text>
        </View>

        <View style={styles.metricPill}>
          <Text style={[styles.metricValue, { color: '#FF5500' }]}>
            {report.overallConversionRate}%
          </Text>
          <Text style={styles.metricLabel}>AVG CONVERSION</Text>
        </View>
      </View>

      {/* Top Performing Channel Banner */}
      {report.topPerformingChannel && (
        <View style={styles.topChannelBanner}>
          <Ionicons name="trophy" size={15} color="#F59E0B" />
          <Text style={styles.topChannelText}>
            <Text style={{ fontWeight: '800' }}>TOP CONVERTER: </Text>
            {report.topPerformingChannel.label} drove{' '}
            <Text style={{ fontWeight: '800' }}>
              {report.topPerformingChannel.conversionRate}%
            </Text>{' '}
            RSVP conversion ({report.topPerformingChannel.rsvps} attendees).
          </Text>
        </View>
      )}

      {/* Channels Breakdown List */}
      <Text style={styles.channelsSectionHeading}>PER-CHANNEL PERFORMANCE</Text>

      <View style={styles.channelsList}>
        {report.channels.map((ch) => {
          const isCopied = copiedKey === ch.channel;
          const isTop = report.topPerformingChannel?.channel === ch.channel;

          return (
            <View key={ch.channel} style={[styles.channelRow, isTop && styles.channelRowHighlight]}>
              <View style={styles.channelRowHeader}>
                <View style={styles.channelRowLeft}>
                  <View style={[styles.channelIconBox, { backgroundColor: ch.iconColor + '20' }]}>
                    <Ionicons name={ch.iconName as any} size={15} color={ch.iconColor} />
                  </View>
                  <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.channelLabel}>{ch.label}</Text>
                      {isTop && (
                        <View style={styles.bestBadge}>
                          <Text style={styles.bestBadgeText}>BEST</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.channelSubLabel}>{ch.subLabel}</Text>
                  </View>
                </View>

                {/* Individual Channel Copy Button */}
                <TouchableOpacity
                  onPress={() => handleCopy(ch.url, ch.channel, ch.channel)}
                  style={[styles.smallCopyBtn, isCopied && styles.smallCopyBtnSuccess]}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={isCopied ? 'checkmark' : 'copy-outline'}
                    size={11}
                    color="#08090C"
                  />
                  <Text style={styles.smallCopyBtnText}>
                    {isCopied ? 'COPIED' : 'COPY LINK'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Stats Bar */}
              <View style={styles.statsBarRow}>
                <View style={styles.statCol}>
                  <Text style={styles.statColNum}>{ch.views}</Text>
                  <Text style={styles.statColLabel}>VIEWS</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statCol}>
                  <Text style={[styles.statColNum, { color: '#10B981' }]}>{ch.rsvps}</Text>
                  <Text style={styles.statColLabel}>RSVPS</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statCol}>
                  <Text
                    style={[
                      styles.statColNum,
                      { color: ch.conversionRate >= 20 ? '#10B981' : '#FF5500' },
                    ]}
                  >
                    {ch.conversionRate}%
                  </Text>
                  <Text style={styles.statColLabel}>CONVERSION</Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {/* Altcrew's Official Instagram Account Repost Feature Highlight */}
      <View style={styles.officialFeatureCard}>
        <View style={styles.officialCardTop}>
          <View style={styles.officialBadgeRow}>
            <Ionicons name="sparkles" size={15} color="#FF5500" />
            <Text style={styles.officialBadgeTitle}>
              GET FEATURED ON {ALTRCEW_INSTAGRAM_HANDLE}
            </Text>
          </View>
          <TouchableOpacity
            onPress={openOfficialInstagram}
            style={styles.openIgProfileBtn}
            activeOpacity={0.8}
          >
            <Ionicons name="logo-instagram" size={14} color="#FFFFFF" />
            <Text style={styles.openIgProfileText}>OPEN PROFILE ↗</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.officialDescText}>
          Altcrew's own Instagram features selected community sessions every week. When you post your event story or reel, tag <Text style={{ fontWeight: '800', color: '#FF5500' }}>{ALTRCEW_INSTAGRAM_HANDLE}</Text> to get featured, tagging and crediting your host profile to 50k+ athletes!
        </Text>
      </View>

      {/* Connect Instagram (Business / Creator Account) Section */}
      <View style={styles.connectIgCard}>
        <View style={styles.connectIgHeader}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="flash-outline" size={16} color="#833AB4" />
              <Text style={styles.connectIgTitle}>CONNECT INSTAGRAM</Text>
            </View>
            <Text style={styles.connectIgSubtitle}>
              Business or Creator account for auto-publishing posts, reels & stories
            </Text>
          </View>

          <Switch
            value={isIgConnected}
            onValueChange={handleToggleInstagramConnect}
            trackColor={{ false: '#CBD5E1', true: '#833AB4' }}
            thumbColor={isIgConnected ? '#FFFFFF' : '#F1F5F9'}
          />
        </View>

        {isIgConnected ? (
          <View style={styles.connectedStatusBox}>
            <Ionicons name="checkmark-circle" size={14} color="#10B981" />
            <Text style={styles.connectedStatusText}>
              Connected as @{(event.communityName || 'altcrew').toLowerCase().replace(/\s+/g, '_')} (Meta Graph API). Auto-publishing active.
            </Text>
          </View>
        ) : (
          <View style={styles.unconnectedStatusBox}>
            <Text style={styles.unconnectedStatusText}>
              Turn on to authorize automatic publishing of event drops, race-morning reminders, and live RSVP updates directly to your Instagram profile.
            </Text>
          </View>
        )}
      </View>

      {/* Share Modal */}
      <ShareToInstagramModal
        visible={shareModalVisible}
        onClose={() => {
          setShareModalVisible(false);
          loadReport();
        }}
        event={event}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#08090C',
    padding: 16,
    marginVertical: 12,
    shadowColor: '#08090C',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  igGradientBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#E1306C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#08090C',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  shareStoryHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#08090C',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  shareStoryHeaderText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  mainLinkCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 12,
  },
  mainLinkInfo: {
    marginBottom: 8,
  },
  mainLinkLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  mainLinkUrl: {
    fontSize: 13,
    fontWeight: '800',
    color: '#08090C',
  },
  mainLinkHint: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 3,
  },
  mainLinkActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFD700',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#08090C',
  },
  copyBtnSuccess: {
    backgroundColor: '#10B981',
  },
  copyBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#08090C',
  },
  metricPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  metricPill: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '900',
    color: '#08090C',
  },
  metricLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: '#64748B',
    marginTop: 2,
    letterSpacing: 0.3,
  },
  topChannelBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  topChannelText: {
    fontSize: 11,
    color: '#92400E',
    flex: 1,
    lineHeight: 15,
  },
  channelsSectionHeading: {
    fontSize: 10,
    fontWeight: '900',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  channelsList: {
    gap: 8,
    marginBottom: 14,
  },
  channelRow: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
  },
  channelRowHighlight: {
    borderColor: '#F59E0B',
    backgroundColor: '#FFFDF7',
  },
  channelRowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  channelRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  channelIconBox: {
    width: 28,
    height: 28,
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  channelLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#08090C',
  },
  bestBadge: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  bestBadgeText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  channelSubLabel: {
    fontSize: 10,
    color: '#64748B',
  },
  smallCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  smallCopyBtnSuccess: {
    backgroundColor: '#A7F3D0',
  },
  smallCopyBtnText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#08090C',
  },
  statsBarRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 6,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statColNum: {
    fontSize: 12,
    fontWeight: '800',
    color: '#08090C',
  },
  statColLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E2E8F0',
  },
  officialFeatureCard: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1.5,
    borderColor: '#FED7AA',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  officialCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  officialBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  officialBadgeTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#9A3412',
    letterSpacing: 0.3,
  },
  openIgProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FF5500',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  openIgProfileText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  officialDescText: {
    fontSize: 11,
    lineHeight: 16,
    color: '#C2410C',
  },
  connectIgCard: {
    backgroundColor: '#FAF5FF',
    borderWidth: 1.5,
    borderColor: '#E9D5FF',
    borderRadius: 14,
    padding: 12,
  },
  connectIgHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  connectIgTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#581C87',
  },
  connectIgSubtitle: {
    fontSize: 10,
    color: '#7E22CE',
    marginTop: 2,
    lineHeight: 14,
  },
  connectedStatusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F3E8FF',
    borderRadius: 8,
    padding: 8,
    marginTop: 10,
  },
  connectedStatusText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6B21A8',
    flex: 1,
  },
  unconnectedStatusBox: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3E8FF',
  },
  unconnectedStatusText: {
    fontSize: 10,
    color: '#9333EA',
    lineHeight: 14,
  },
});
