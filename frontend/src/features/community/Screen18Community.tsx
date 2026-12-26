import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { colors, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { AltCrewLogo, StickerBadge } from '../../components/common/AltCrewGraphics';
import { AltEvent, Community } from '../../types';
import { communityService } from '../../services/communityService';
import { useApp } from '../../store/AppContext';
import { openOfficialInstagram } from '../../services/instagramService';
import { whatsappService, ALTCREW_OFFICIAL_WHATSAPP } from '../../services/whatsappService';
import Svg, { Circle, Path } from 'react-native-svg';

interface Screen18CommunityProps {
  onOpenMembership?: () => void;
  onOpenGroupChat?: () => void;
  onSelectEvent: (event: AltEvent) => void;
  onBack?: () => void;
  communityId?: string;
  event?: AltEvent;
}

export const Screen18Community: React.FC<Screen18CommunityProps> = ({
  onSelectEvent,
  onOpenMembership,
  onOpenGroupChat,
  onBack,
  communityId,
  event,
}) => {
  const { events } = useApp();
  const [isJoining, setIsJoining] = useState(false);

  // Determine active community
  const targetId = communityId || event?.communityId || 'comm_current';
  const [community, setCommunity] = useState<Community>(() => ({
    id: targetId,
    name: event?.communityName || 'Community Crew',
    handle: `@${(event?.communityName || 'community').toLowerCase().replace(/\s+/g, '_')}`,
    description: event?.description || 'Community sports and endurance sessions. We start together and finish together.',
    memberCount: 1,
    logoUrl: '',
    coverUrl: '',
    isJoined: false,
    isHost: false,
  }));
  const [isJoined, setIsJoined] = useState(Boolean(community.isJoined));

  React.useEffect(() => {
    communityService.getCommunityById(targetId).then((c) => {
      if (c) {
        setCommunity(c);
        setIsJoined(Boolean(c.isJoined));
      }
    });
  }, [targetId]);

  const handleToggleJoin = async () => {
    if (isJoining) return;
    setIsJoining(true);
    const willJoin = !isJoined;

    // Optimistic state
    setIsJoined(willJoin);
    setCommunity((prev) => ({
      ...prev,
      isJoined: willJoin,
      memberCount: willJoin ? prev.memberCount + 1 : Math.max(1, prev.memberCount - 1),
    }));

    try {
      const updated = await communityService.toggleJoinCommunity(community.id);
      if (updated) {
        setCommunity(updated);
        setIsJoined(Boolean(updated.isJoined));
      }
    } catch (e) {
      console.warn('[COMMUNITY] toggle join error:', e);
    } finally {
      setIsJoining(false);
    }
  };

  // Find all events strictly for this unique community ID
  const communityEvents = events.filter(
    (e) => Boolean(community.id && e.communityId === community.id) || Boolean(targetId && e.communityId === targetId)
  );
  const displayEvents = communityEvents;

  const initialLetter = community.name.trim().charAt(0).toUpperCase();

  const handleWhatsApp = () => {
    const inviteUrl = community.whatsappGroupUrl || ALTCREW_OFFICIAL_WHATSAPP.COMMUNITY_INVITE;
    const text = `Hi ${community.name}, I would love to join your verified community WhatsApp group for weekly sessions!`;
    void whatsappService.openCommunityGroup(inviteUrl, text);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
        {/* Top Header: back button + altcrew logo */}
        <View style={styles.topHeader}>
          <TouchableOpacity onPress={onBack} style={styles.backButton} accessibilityLabel="Go back">
            <Ionicons name="chevron-back" size={20} color="#08090C" />
          </TouchableOpacity>
          <AltCrewLogo size={24} />
        </View>

        {/* Community Banner with Blue Initial Logo and Pink VERIFIED HOST sticker */}
        <View style={styles.bannerRow}>
          <View style={styles.blueLogo}>
            <Text style={styles.blueLogoLetter}>{initialLetter}</Text>
          </View>
          <View style={styles.bannerTitleCol}>
            <View style={styles.verifiedRow}>
              <StickerBadge text="VERIFIED HOST" variant="pink" rotation="-1deg" />
            </View>
            <Text style={styles.communityTitle}>{community.name.toUpperCase()}</Text>
            <Text style={styles.communityHandleText}>
              {community.handle.startsWith('@') ? community.handle : `@${community.handle}`}
            </Text>
          </View>
        </View>

        {/* 3 Stats Cards: Members | Activity | Captain */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{community.memberCount ?? 1}</Text>
            <Text style={styles.statLabel}>Members</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{event?.activity || 'Running'}</Text>
            <Text style={styles.statLabel}>Sport</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber} numberOfLines={1}>
              {event?.hostName ? event.hostName.split(' ')[0] : 'Captain'}
            </Text>
            <Text style={styles.statLabel}>Lead</Text>
          </View>
        </View>

        {/* Action Buttons: [ JOIN / JOINED ], [ Group Chat ], [ WhatsApp ], [ Instagram ] */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            onPress={handleToggleJoin}
            activeOpacity={0.85}
            style={[styles.followButton, isJoined ? styles.followingButton : styles.joinButtonPrimary]}
          >
            <Ionicons
              name={isJoined ? 'checkmark-circle' : 'add-circle-outline'}
              size={16}
              color={isJoined ? '#22C55E' : '#08090C'}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.followButtonText, isJoined && styles.followingButtonText]}>
              {isJoined ? 'JOINED' : 'JOIN CREW'}
            </Text>
          </TouchableOpacity>

          {onOpenGroupChat && (
            <TouchableOpacity onPress={onOpenGroupChat} activeOpacity={0.85} style={styles.chatButton}>
              <Ionicons name="chatbubbles-outline" size={15} color="#FF5500" style={{ marginRight: 5 }} />
              <Text style={styles.chatButtonText}>Chat</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={handleWhatsApp} activeOpacity={0.85} style={styles.whatsappButton}>
            <Ionicons name="logo-whatsapp" size={15} color="#22C55E" style={{ marginRight: 5 }} />
            <Text style={styles.whatsappButtonText}>WhatsApp</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={openOfficialInstagram}
            activeOpacity={0.85}
            style={styles.instagramButton}
          >
            <Ionicons name="logo-instagram" size={15} color="#E1306C" style={{ marginRight: 5 }} />
            <Text style={styles.instagramButtonText}>Instagram</Text>
          </TouchableOpacity>
        </View>

        {/* Host Note Card with stick figures illustration */}
        <View style={styles.noteCard}>
          <View style={styles.stickFiguresWrapper}>
            <Svg width="54" height="40" viewBox="0 0 54 40">
              {/* Figure 1 */}
              <Circle cx="15" cy="10" r="4" fill="#08090C" />
              <Path d="M15,14 L15,26 M10,18 L20,18 M15,26 L10,36 M15,26 L20,36" stroke="#08090C" strokeWidth="2" strokeLinecap="round" />
              {/* Figure 2 */}
              <Circle cx="38" cy="12" r="4" fill="#08090C" />
              <Path d="M38,16 L38,28 M33,20 L43,20 M38,28 L34,36 M38,28 L42,36" stroke="#08090C" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </View>

          <Text style={styles.noteText}>
            {community.description || 'Every pace welcome, nobody trains alone. Verified coaches and regular weekend sessions.'}
          </Text>
        </View>

        {/* UPCOMING Section */}
        <Text style={styles.sectionHeading}>UPCOMING SESSIONS ({displayEvents.length})</Text>

        {/* Dynamic Community Events */}
        {displayEvents.length === 0 ? (
          <View style={styles.emptySessionsCard}>
            <Ionicons name="calendar-outline" size={32} color="#64748B" style={{ marginBottom: 8 }} />
            <Text style={styles.emptySessionsTitle}>NO SESSIONS SCHEDULED YET</Text>
            <Text style={styles.emptySessionsSub}>
              Check back soon or follow this crew for upcoming route and session drops.
            </Text>
          </View>
        ) : (
          displayEvents.map((evt) => {
            const minPrice = evt.ticketTypes?.length ? Math.min(...evt.ticketTypes.map((t) => t.price)) : 0;
            const priceDisplay = minPrice === 0 ? 'Free' : `₹${minPrice}`;

            // Extract date parts
            const parts = (evt.dateDisplay || '').split(/[,•·\s]+/);
            const dayNum = parts.find((p) => /^\d+$/.test(p)) || '01';
            const monthText = parts.find((p) => /^[A-Za-z]{3,}$/.test(p) && p !== 'Sat' && p !== 'Sun') || 'DAY';

            return (
              <TouchableOpacity
                key={evt.id}
                onPress={() => onSelectEvent(evt)}
                activeOpacity={0.85}
                style={styles.upcomingCard}
              >
                <View style={styles.dateBadge}>
                  <Text style={styles.dateNumber}>{dayNum}</Text>
                  <Text style={styles.dateMonth}>{monthText.toUpperCase().slice(0, 3)}</Text>
                </View>

                <View style={styles.upcomingInfo}>
                  <Text style={styles.upcomingTitle} numberOfLines={1}>
                    {evt.title.toUpperCase()}
                  </Text>
                  <Text style={styles.upcomingMeta}>
                    {evt.time} · {evt.attendeeCount || 0} going · {evt.distanceKm || 0} km
                  </Text>
                </View>

                <Text style={styles.upcomingPrice}>{priceDisplay}</Text>
              </TouchableOpacity>
            );
          })
        )}

        {/* Community Membership Section */}
        {onOpenMembership && (
          <View style={styles.membershipSection}>
            <Text style={styles.sectionHeading}>CREW MEMBERSHIPS</Text>
            <View style={styles.membershipCard}>
              <View style={styles.membershipHeaderRow}>
                <View>
                  <Text style={styles.membershipTitle}>CLUB SUPPORTER PASS</Text>
                  <Text style={styles.membershipSubtitle}>Priority booking, exclusive merch & club perks</Text>
                </View>
                <StickerBadge text="PERKS" variant="orange" rotation="-2deg" />
              </View>
              <TouchableOpacity
                onPress={onOpenMembership}
                activeOpacity={0.85}
                style={styles.membershipBtn}
              >
                <Text style={styles.membershipBtnText}>VIEW MEMBERSHIP TIERS →</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08090C',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 90,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  blueLogo: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  blueLogoLetter: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: 'sans-serif-condensed',
  },
  bannerTitleCol: {
    flex: 1,
  },
  verifiedRow: {
    marginBottom: 4,
  },
  communityTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 28,
    letterSpacing: -0.5,
    fontFamily: 'sans-serif-condensed',
  },
  communityHandleText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 3,
    letterSpacing: 0.3,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.cream,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 16,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
  },
  statLabel: {
    fontSize: 11,
    color: '#4B5563',
    fontWeight: '600',
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  followButton: {
    flex: 1.2,
    height: 44,
    borderRadius: borderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  joinButtonPrimary: {
    backgroundColor: colors.primary,
  },
  followingButton: {
    backgroundColor: '#1E212B',
    borderWidth: 1,
    borderColor: '#22C55E',
  },
  followButtonText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#08090C',
    letterSpacing: 0.5,
    fontFamily: 'sans-serif-condensed',
  },
  followingButtonText: {
    color: '#22C55E',
  },
  chatButton: {
    flex: 0.9,
    backgroundColor: '#161922',
    borderWidth: 1,
    borderColor: '#2E3446',
    height: 44,
    borderRadius: borderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  chatButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  whatsappButton: {
    flex: 1,
    backgroundColor: '#12141C',
    borderWidth: 1,
    borderColor: '#242836',
    height: 44,
    borderRadius: borderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whatsappButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  instagramButton: {
    flex: 1,
    backgroundColor: '#12141C',
    borderWidth: 1,
    borderColor: '#242836',
    height: 44,
    borderRadius: borderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  instagramButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  noteCard: {
    backgroundColor: '#CFE2FE',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  stickFiguresWrapper: {
    marginRight: 10,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    color: '#1E3A8A',
    lineHeight: 17,
    fontWeight: '500',
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    fontFamily: 'sans-serif-condensed',
    marginBottom: 12,
  },
  upcomingCard: {
    backgroundColor: colors.cream,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  dateBadge: {
    width: 44,
    height: 44,
    backgroundColor: '#08090C',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  dateNumber: {
    fontSize: 15,
    fontWeight: '900',
    color: colors.primary,
    fontFamily: 'sans-serif-condensed',
  },
  dateMonth: {
    fontSize: 9,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  upcomingInfo: {
    flex: 1,
  },
  upcomingTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    marginBottom: 2,
  },
  upcomingMeta: {
    fontSize: 11,
    color: '#4B5563',
  },
  upcomingPrice: {
    fontSize: 15,
    fontWeight: '900',
    color: '#08090C',
    marginLeft: 8,
  },
  emptySessionsCard: {
    backgroundColor: colors.cream,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#333',
  },
  emptySessionsTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  emptySessionsSub: {
    fontSize: 12,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: 10,
  },
  membershipSection: {
    marginTop: 10,
    marginBottom: 20,
  },
  membershipCard: {
    backgroundColor: '#1E2330',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#30384D',
  },
  membershipHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  membershipTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  membershipSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  membershipBtn: {
    backgroundColor: colors.cream,
    borderRadius: borderRadius.full,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  membershipBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
});
