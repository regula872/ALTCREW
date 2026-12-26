import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Share,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { AltEvent, Community } from '../../types';
import { useApp } from '../../store/AppContext';
import { communityService } from '../../services/communityService';
import { resolveMediaUrl, resolveEventCoverSource } from '../../services/apiClient';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';

const DefaultPosterImg = require('../../../assets/runner_sunrise_bg.jpg');

interface Screen15CrewDetailProps {
  communityId?: string;
  onBack: () => void;
  onSelectEvent: (event: Partial<AltEvent>) => void;
  onOpenMembership?: () => void;
  crewName?: string;
  hostName?: string;
  crewLocation?: string;
  crewBio?: string;
  initialMembersCount?: number;
  membershipName?: string;
  membershipPrice?: number;
}

const getInitials = (name: string) => {
  const words = (name || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'AC';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

export const Screen15CrewDetail: React.FC<Screen15CrewDetailProps> = ({
  communityId,
  onBack,
  onSelectEvent,
  onOpenMembership,
  crewName = 'Crew',
  hostName,
  crewLocation,
  crewBio,
  initialMembersCount = 0,
  membershipName,
  membershipPrice,
}) => {
  const { events, user, updateProfile } = useApp();
  const [liveCommunity, setLiveCommunity] = useState<Community | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [memberCount, setMemberCount] = useState(initialMembersCount);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        let comm: Community | undefined;
        if (communityId && communityId !== 'comm_general') {
          comm = await communityService.getCommunityById(communityId);
        }
        if (!comm) {
          const all = await communityService.getCommunities();
          comm = all.find(
            (c) =>
              (communityId && c.id === communityId) ||
              (crewName && crewName !== 'Your Crew' && c.name.toLowerCase() === crewName.toLowerCase()) ||
              (hostName && (c as any).hostName?.toLowerCase() === hostName.toLowerCase())
          );
        }
        if (!mounted || !comm) return;
        setLiveCommunity(comm);
        setIsFollowing(Boolean(comm.isJoined));
        if (typeof comm.memberCount === 'number') {
          setMemberCount(comm.memberCount);
        }
      } catch {}
    };
    void load();
    return () => { mounted = false; };
  }, [communityId, crewName, hostName]);

  const activeCrewName = liveCommunity?.name || crewName;
  const targetCommunityId = communityId || liveCommunity?.id;

  const crewEvents = events.filter((e) =>
    Boolean(targetCommunityId && e.communityId === targetCommunityId)
  );

  const resolvedHost = hostName || crewEvents[0]?.hostName || 'Crew Host';
  const resolvedLocation =
    liveCommunity?.locationCity ||
    crewLocation ||
    crewEvents[0]?.locationCity ||
    crewEvents[0]?.meetingPoint ||
    'Community crew';
  const resolvedBio =
    liveCommunity?.description || crewBio || 'Community sessions hosted on AltCrew.';
  const resolvedCoverUrl = resolveMediaUrl(liveCommunity?.coverUrl);
  const firstTier = (liveCommunity as any)?.membershipTiers?.[0];
  const resolvedMembershipName = membershipName || firstTier?.name;
  const resolvedMembershipPrice =
    membershipPrice ?? firstTier?.priceMonthly ?? firstTier?.priceAnnual;

  const toggleFollow = async () => {
    const targetId = liveCommunity?.id || communityId;
    if (!targetId) {
      Alert.alert('Unavailable', 'Crew details are still loading.');
      return;
    }
    const prevFollowing = isFollowing;
    const prevCount = memberCount;
    setIsFollowing(!prevFollowing);
    setMemberCount((prev) => Math.max(0, prevFollowing ? prev - 1 : prev + 1));

    try {
      const updated = await communityService.toggleJoinCommunity(targetId);
      if (!updated) {
        setIsFollowing(prevFollowing);
        setMemberCount(prevCount);
        Alert.alert('Unable to Follow', 'Could not update membership for this crew.');
        return;
      }
      setIsFollowing(Boolean(updated.isJoined));
      setMemberCount(updated.memberCount);
      if (user && updateProfile) {
        const currentIds = Array.isArray(user.joinedCommunityIds) ? user.joinedCommunityIds : [];
        const nextIds = Boolean(updated.isJoined)
          ? Array.from(new Set([...currentIds, targetId]))
          : currentIds.filter((id) => id !== targetId);
        updateProfile({ joinedCommunityIds: nextIds }).catch(() => {});
      }
    } catch (err: any) {
      setIsFollowing(prevFollowing);
      setMemberCount(prevCount);
      Alert.alert('Connection Error', err?.message || 'Could not update crew follow status.');
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Join ${activeCrewName} on AltCrew!`,
      });
    } catch {
      // Ignored
    }
  };

  const handleHostPress = () => {
    Alert.alert(
      `${resolvedHost} · Crew Host`,
      `${resolvedHost} hosts events with ${activeCrewName}.`
    );
  };

  const handleMembershipPress = () => {
    if (onOpenMembership) {
      onOpenMembership();
    } else if (resolvedMembershipName) {
      Alert.alert(
        `${resolvedMembershipName}${resolvedMembershipPrice ? ` · ₹${resolvedMembershipPrice}/month` : ''}`,
        `Membership perks with ${activeCrewName}.`
      );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Hero Photo Banner */}
        <View style={styles.heroBanner}>
          <Image
            source={resolvedCoverUrl ? { uri: resolvedCoverUrl } : DefaultPosterImg}
            style={styles.heroImage}
            resizeMode="cover"
          />

          <Svg
            width="100%"
            height="100%"
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            <Defs>
              <LinearGradient id="crewHeroFade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#090A0D" stopOpacity="0.45" />
                <Stop offset="55%" stopColor="#090A0D" stopOpacity="0.3" />
                <Stop offset="100%" stopColor="#090A0D" stopOpacity="0.98" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#crewHeroFade)" />
          </Svg>

          {/* Top Bar */}
          <View style={styles.topBar}>
            <TouchableOpacity
              onPress={onBack}
              style={styles.topCircleBtn}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Ionicons name="chevron-back" size={20} color={ONBOARDING_COLORS.textPrimary} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleShare}
              style={styles.topCircleBtn}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Share crew"
            >
              <Ionicons name="share-outline" size={19} color={ONBOARDING_COLORS.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bodyContent}>
          {/* Crew Avatar & Title Row */}
          <View style={styles.identityRow}>
            <View style={styles.crewBadge}>
              <Text style={styles.crewBadgeText}>{getInitials(activeCrewName)}</Text>
            </View>
            <View style={styles.identityTextCol}>
              <Text style={styles.crewTitle}>{activeCrewName}</Text>
              <Text style={styles.crewLocation}>{resolvedLocation}</Text>
            </View>
          </View>

          <Text style={styles.bioText}>{resolvedBio}</Text>

          {/* 3 Stat Boxes */}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{memberCount}</Text>
              <Text style={styles.statLabel}>Members</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{crewEvents.length}</Text>
              <Text style={styles.statLabel}>Events run</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{new Date().getFullYear()}</Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
          </View>

          {/* + Follow CTA */}
          <TouchableOpacity
            onPress={toggleFollow}
            activeOpacity={0.88}
            style={[styles.followBtn, isFollowing && styles.followingBtn]}
          >
            <Text style={[styles.followBtnText, isFollowing && styles.followingBtnText]}>
              {isFollowing ? '✓ Following' : '+ Follow'}
            </Text>
          </TouchableOpacity>

          {/* Host Row */}
          <TouchableOpacity
            onPress={handleHostPress}
            activeOpacity={0.82}
            style={styles.infoRowCard}
          >
            <Image
              source={DefaultPosterImg}
              style={styles.hostAvatar}
              resizeMode="cover"
            />
            <View style={styles.infoRowTextCol}>
              <Text style={styles.infoRowTitle}>Meet your host, {resolvedHost}</Text>
              <Text style={styles.infoRowSub}>
                Leads sessions with {activeCrewName}.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={ONBOARDING_COLORS.textSecondary} />
          </TouchableOpacity>

          {/* Crew Membership Row */}
          {(resolvedMembershipName || onOpenMembership) && (
            <TouchableOpacity
              onPress={handleMembershipPress}
              activeOpacity={0.82}
              style={styles.infoRowCard}
            >
              <View style={styles.starIconWrap}>
                <Ionicons name="star-outline" size={20} color={ONBOARDING_COLORS.textPrimary} />
              </View>
              <View style={styles.infoRowTextCol}>
                <Text style={styles.infoRowTitle}>
                  {resolvedMembershipName || 'Crew Membership'}
                  {resolvedMembershipPrice ? `, ₹${resolvedMembershipPrice} a month` : ''}
                </Text>
                <Text style={styles.infoRowSub}>Member discounts and early booking</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={ONBOARDING_COLORS.textSecondary} />
            </TouchableOpacity>
          )}

          {/* Coming up Section */}
          <Text style={styles.sectionHeader}>Coming up</Text>

          {crewEvents.length === 0 ? (
            <View style={styles.eventCard}>
              <View style={styles.eventInfo}>
                <Text style={styles.eventTitle}>No upcoming events yet</Text>
                <Text style={styles.eventDate}>Follow this crew for updates.</Text>
              </View>
            </View>
          ) : (
            crewEvents.map((evt) => {
              const p = evt.isPaidEvent === false ? 0 : evt.eventPrice ?? evt.ticketTypes?.[0]?.price ?? 0;
              return (
                <TouchableOpacity
                  key={evt.id}
                  onPress={() => onSelectEvent(evt)}
                  activeOpacity={0.84}
                  style={styles.eventCard}
                >
                  <Image
                    source={resolveEventCoverSource(
                      evt.coverImage,
                      DefaultPosterImg,
                      evt.coverPageSettings?.coverTheme
                    )}
                    style={styles.eventThumb}
                    resizeMode="cover"
                  />
                  <View style={styles.eventInfo}>
                    <Text style={styles.eventTitle}>{evt.title}</Text>
                    <Text style={styles.eventDate}>
                      {[evt.dateDisplay || evt.date, evt.time].filter(Boolean).join(', ') || 'Date TBA'}
                    </Text>
                    <Text style={styles.eventCrew}>
                      {activeCrewName}, {evt.attendeeCount ?? 0} going
                    </Text>
                  </View>
                  <Text style={styles.eventPrice}>{p === 0 ? 'Free' : `₹${p}`}</Text>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  scroll: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  heroBanner: {
    width: '100%',
    height: 175,
    position: 'relative',
    backgroundColor: '#121318',
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  topCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(20, 21, 25, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyContent: {
    paddingHorizontal: 18,
    marginTop: -26,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  crewBadge: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  crewBadgeText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 18,
    color: ONBOARDING_COLORS.pillWhiteText,
  },
  identityTextCol: {
    flex: 1,
  },
  crewTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 26,
    lineHeight: 30,
    color: ONBOARDING_COLORS.textPrimary,
  },
  crewLocation: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: ONBOARDING_COLORS.textSecondary,
    marginTop: 2,
  },
  bioText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#D4D6DC',
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  statNumber: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    lineHeight: 25,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 2,
  },
  statLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: ONBOARDING_COLORS.textSecondary,
  },
  followBtn: {
    width: '100%',
    height: 50,
    borderRadius: 999,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  followingBtn: {
    backgroundColor: ONBOARDING_COLORS.surface,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
  },
  followBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: ONBOARDING_COLORS.pillWhiteText,
  },
  followingBtnText: {
    color: ONBOARDING_COLORS.textPrimary,
  },
  infoRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    padding: 13,
    marginBottom: 10,
  },
  hostAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#24262E',
    marginRight: 12,
  },
  starIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoRowTextCol: {
    flex: 1,
    marginRight: 8,
  },
  infoRowTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 2,
  },
  infoRowSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
    color: ONBOARDING_COLORS.textSecondary,
  },
  sectionHeader: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: ONBOARDING_COLORS.textPrimary,
    marginTop: 10,
    marginBottom: 10,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    padding: 13,
  },
  eventThumb: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#1E2028',
    marginRight: 12,
  },
  eventInfo: {
    flex: 1,
    marginRight: 10,
  },
  eventTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 2,
  },
  eventDate: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: ONBOARDING_COLORS.textSecondary,
    marginBottom: 1,
  },
  eventCrew: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: ONBOARDING_COLORS.textMuted,
  },
  eventPrice: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: ONBOARDING_COLORS.textPrimary,
  },
});
