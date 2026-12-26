import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../store/AppContext';
import { communityService } from '../../services/communityService';
import { Community } from '../../types';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';

interface Screen14CrewsProps {
  onSelectCrew: (crewId: string) => void;
  onOpenSearch?: () => void;
}

interface SuggestedCrewItem {
  id: string;
  initials: string;
  name: string;
  subtitle: string;
  isFollowing: boolean;
}

const getInitials = (name: string) => {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

export const Screen14Crews: React.FC<Screen14CrewsProps> = ({
  onSelectCrew,
  onOpenSearch,
}) => {
  const { events, user, updateProfile } = useApp();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [followedIds, setFollowedIds] = useState<string[]>(() =>
    Array.isArray(user?.joinedCommunityIds) ? user.joinedCommunityIds : []
  );

  useEffect(() => {
    let mounted = true;
    communityService.getCommunities().then((list) => {
      if (!mounted) return;
      setCommunities(list);
      const joined = list.filter((c) => c.isJoined).map((c) => c.id);
      if (joined.length > 0) {
        setFollowedIds((prev) => Array.from(new Set([...prev, ...joined])));
      }
    }).catch(() => {});
    return () => { mounted = false; };
  }, [events.length, user?.id]);

  const derivedCrews = useMemo<SuggestedCrewItem[]>(() => {
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        activity: string;
        count: number;
        memberCount: number;
        hostOwnerId?: string;
        hostPhone?: string;
      }
    >();

    for (const comm of communities) {
      const rawName = (comm.name || '').trim();
      if (!rawName) continue;
      map.set(comm.id, {
        id: comm.id,
        name: rawName,
        activity: comm.primaryActivity || 'Crew',
        count: 0,
        memberCount: comm.memberCount || 1,
        hostOwnerId: (comm as any).hostOwnerId,
        hostPhone: (comm as any).hostPhone,
      });
    }

    const cleanDigits = (p?: string) => (p ? String(p).replace(/\D/g, '').slice(-10) : '');

    for (const ev of events) {
      if (ev.status === 'cancelled') continue;
      const rawName = (ev.communityName || '').trim();
      const evCommId = ev.communityId && ev.communityId !== 'comm_general' ? ev.communityId : '';
      const evHostId = (ev as any).hostOwnerId;
      const evHostPhone = cleanDigits((ev as any).hostPhone);

      const matched =
        (evCommId ? map.get(evCommId) : undefined) ||
        (rawName && rawName.toLowerCase() !== 'your crew'
          ? Array.from(map.values()).find((c) => c.name.toLowerCase() === rawName.toLowerCase())
          : undefined) ||
        Array.from(map.values()).find(
          (c) =>
            (evHostId && c.hostOwnerId && c.hostOwnerId === evHostId) ||
            (evHostPhone && cleanDigits(c.hostPhone) === evHostPhone)
        );

      if (matched) {
        matched.count += 1;
      }
    }

    return Array.from(map.values()).map((c) => ({
      id: c.id,
      initials: getInitials(c.name),
      name: c.name,
      subtitle: `${c.activity} · ${c.count} ${c.count === 1 ? 'event' : 'events'} · ${c.memberCount} ${c.memberCount === 1 ? 'member' : 'members'}`,
      isFollowing: followedIds.includes(c.id),
    }));
  }, [communities, events, followedIds]);

  const toggleFollow = async (id: string) => {
    const wasFollowing = followedIds.includes(id);
    const prevIds = followedIds;
    const nextIds = wasFollowing
      ? followedIds.filter((x) => x !== id)
      : [...followedIds, id];
    setFollowedIds(nextIds);

    try {
      const updated = await communityService.toggleJoinCommunity(id);
      if (!updated) {
        setFollowedIds(prevIds);
        Alert.alert('Unable to Follow', 'This crew is not yet synced with the directory.');
        return;
      }
      setCommunities((prev) => prev.map((c) => (c.id === id ? { ...c, ...updated } : c)));
      if (user && updateProfile) {
        updateProfile({ joinedCommunityIds: nextIds }).catch(() => {});
      }
    } catch (err: any) {
      setFollowedIds(prevIds);
      Alert.alert('Connection Error', err?.message || 'Could not update crew follow status.');
    }
  };

  const followedCrews = derivedCrews.filter((c) => c.isFollowing);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Header */}
          <View style={styles.headerRow}>
            <Text style={styles.pageTitle}>Crews</Text>
            <TouchableOpacity
              onPress={onOpenSearch}
              activeOpacity={0.8}
              style={styles.searchCircleBtn}
              accessibilityRole="button"
              accessibilityLabel="Search crews"
            >
              <Ionicons name="search" size={18} color={ONBOARDING_COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Section: You follow */}
          <Text style={styles.sectionLabel}>You follow</Text>

          {followedCrews.length === 0 ? (
            <View style={styles.followingCard}>
              <View style={styles.followingInfo}>
                <Text style={styles.crewName}>No crews followed yet</Text>
                <Text style={styles.followingMeta}>
                  Follow a crew below to keep track of their next events.
                </Text>
              </View>
            </View>
          ) : (
            followedCrews.map((crew) => (
              <TouchableOpacity
                key={crew.id}
                onPress={() => onSelectCrew(crew.id)}
                activeOpacity={0.84}
                style={styles.followingCard}
              >
                <View style={styles.crewAvatar}>
                  <Text style={styles.crewAvatarText}>{crew.initials}</Text>
                </View>
                <View style={styles.followingInfo}>
                  <Text style={styles.crewName}>{crew.name}</Text>
                  <Text style={styles.followingMeta}>{crew.subtitle}</Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={ONBOARDING_COLORS.textSecondary}
                />
              </TouchableOpacity>
            ))
          )}

          {/* Section: Suggested for you */}
          <Text style={styles.sectionLabel}>Suggested for you</Text>

          {derivedCrews.length === 0 ? (
            <View style={styles.followingCard}>
              <View style={styles.followingInfo}>
                <Text style={styles.crewName}>No active crews yet</Text>
                <Text style={styles.followingMeta}>
                  Crews hosting events will show up here.
                </Text>
              </View>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.suggestedScroll}
            >
              {derivedCrews.map((crew) => (
                <TouchableOpacity
                  key={crew.id}
                  onPress={() => onSelectCrew(crew.id)}
                  activeOpacity={0.88}
                  style={styles.suggestedCard}
                >
                  <View style={styles.crewAvatar}>
                    <Text style={styles.crewAvatarText}>{crew.initials}</Text>
                  </View>

                  <Text style={styles.suggestedName} numberOfLines={1}>
                    {crew.name}
                  </Text>
                  <Text style={styles.suggestedSub} numberOfLines={2}>
                    {crew.subtitle}
                  </Text>

                  <TouchableOpacity
                    onPress={() => toggleFollow(crew.id)}
                    activeOpacity={0.85}
                    style={[
                      styles.followPill,
                      crew.isFollowing && styles.followingPill,
                    ]}
                  >
                    <Text
                      style={[
                        styles.followPillText,
                        crew.isFollowing && styles.followingPillText,
                      ]}
                    >
                      {crew.isFollowing ? 'Following' : 'Follow'}
                    </Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <Text style={styles.footerCaption}>
            Follow a crew to hear first when they post an event.
          </Text>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  container: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  scrollContent: {
    paddingTop: 12,
    paddingBottom: 115,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 18,
  },
  pageTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: ONBOARDING_COLORS.textPrimary,
  },
  searchCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ONBOARDING_COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: ONBOARDING_COLORS.textPrimary,
    paddingHorizontal: 18,
    marginBottom: 10,
  },
  followingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    marginHorizontal: 18,
    padding: 14,
    marginBottom: 24,
  },
  crewAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  crewAvatarText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: ONBOARDING_COLORS.pillWhiteText,
  },
  followingInfo: {
    flex: 1,
    marginRight: 8,
  },
  crewName: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 2,
  },
  followingMeta: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: ONBOARDING_COLORS.textSecondary,
  },
  suggestedScroll: {
    paddingHorizontal: 18,
    gap: 10,
  },
  suggestedCard: {
    width: 158,
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    padding: 14,
  },
  suggestedName: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: ONBOARDING_COLORS.textPrimary,
    marginTop: 12,
    marginBottom: 3,
  },
  suggestedSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
    color: ONBOARDING_COLORS.textSecondary,
    minHeight: 34,
    marginBottom: 12,
  },
  followPill: {
    height: 36,
    borderRadius: 999,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followingPill: {
    backgroundColor: '#191B21',
    borderWidth: 1,
    borderColor: '#2E303A',
  },
  followPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: ONBOARDING_COLORS.pillWhiteText,
  },
  followingPillText: {
    color: ONBOARDING_COLORS.textPrimary,
  },
  footerCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: ONBOARDING_COLORS.textSecondary,
    paddingHorizontal: 18,
    marginTop: 18,
  },
});
