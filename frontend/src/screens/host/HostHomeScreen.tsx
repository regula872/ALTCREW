import React, { useState } from 'react';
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
import { TabBar, TabName } from '../../components/headliner';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { HOST_COLORS } from './hostDesign';
import { HostCreateSheet } from './HostCreateSheet';
import { HostCrewTabScreen } from './HostCrewTabScreen';
import { HostEventsTabScreen } from './HostEventsTabScreen';
import { HostYouTabScreen } from './HostYouTabScreen';
import { resolveEventCoverSource } from '../../services/apiClient';
import { getLateRegistrationStatus } from '../../utils/ticketQr';
import { AltEvent } from '../../types';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');

export interface HostHomeScreenProps {
  userName?: string;
  phone?: string;
  crewName?: string;
  crewSlug?: string;
  bio?: string;
  activities?: string[];
  events?: AltEvent[];
  initialMode?: 'first_time' | 'with_events';
  crewMemberCount?: number;
  broadcasts?: Array<{
    id: string;
    title: string;
    subtitle: string;
    message?: string;
    createdAt?: string;
    targetGroup?: string;
  }>;
  coHostCrews?: Array<{ id: string; name: string; subtitle: string }>;
  membershipMembersCount?: number;
  onBackToAttendee?: () => void;
  onManageEvent?: (event?: AltEvent) => void;
  onCreateEvent?: () => void;
  onSetupPayments?: () => void;
  onOpenPayouts?: () => void;
  onShareCrew?: () => void;
  onSwitchCrew?: () => void;
  onCreateMembership?: () => void;
  hasMembership?: boolean;
  hasSetupPayments?: boolean;
  paymentStatus?: 'not_setup' | 'checking' | 'verified' | 'mismatch';
  showSavedToast?: boolean;
  membershipName?: string;
  membershipPrice?: number;
  membershipPerks?: string[];
  onEditMembership?: () => void;
  onViewMembershipMembers?: () => void;
  onEditCrewPage?: () => void;
  onOpenRecap?: (eventId?: string) => void;
  onBroadcasts?: () => void;
  onCreateAnotherCrew?: () => void;
  onLogout?: () => void;
  onDeleteAccount?: () => void;
  onTabPress?: (tab: TabName) => void;
}

const getInitials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'AC';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

const formatCrewTitle = (raw: string): string => {
  const cleaned = (raw || 'Your Crew').trim();
  if (!cleaned) return 'Your Crew';
  if (cleaned === cleaned.toUpperCase()) {
    return cleaned
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }
  return cleaned;
};

export const HostHomeScreen: React.FC<HostHomeScreenProps> = ({
  userName = '',
  phone = '',
  crewName = '',
  crewSlug = '',
  events = [],
  crewMemberCount = 0,
  broadcasts = [],
  coHostCrews = [],
  membershipMembersCount = 0,
  onBackToAttendee,
  onManageEvent,
  onCreateEvent,
  onSetupPayments,
  onOpenPayouts,
  onShareCrew,
  onSwitchCrew,
  onCreateMembership,
  hasMembership,
  paymentStatus = 'not_setup',
  showSavedToast,
  membershipName,
  membershipPrice,
  membershipPerks,
  onEditMembership,
  onViewMembershipMembers,
  onEditCrewPage,
  onOpenRecap,
  onBroadcasts,
  onCreateAnotherCrew,
  onLogout,
  onDeleteAccount,
  onTabPress,
}) => {
  const [currentTab, setCurrentTab] = useState<TabName>('HOME');
  const [createSheetVisible, setCreateSheetVisible] = useState(false);
  const [guestConfirmVisible, setGuestConfirmVisible] = useState(false);

  const handleTabSelect = (tab: TabName) => {
    if (onTabPress && tab !== 'HOME') {
      onTabPress(tab);
      return;
    }
    setCurrentTab(tab);
  };

  const hasEvents = Boolean(events && events.length > 0);
  const liveEventsList = events.filter(
    (e) =>
      e.status !== 'cancelled' &&
      e.status !== 'completed' &&
      (e.status as string) !== 'draft'
  );

  if (currentTab === 'EVENTS') {
    const nowMs = Date.now();
    return (
      <HostEventsTabScreen
        currentTab="EVENTS"
        events={events.map((e) => {
          const isPastByDate = getLateRegistrationStatus(e, nowMs).isRegistrationClosed;
          return {
            id: e.id,
            title: e.title.toUpperCase(),
            dateStr: `${e.dateDisplay || e.date} · ${e.time}`,
            bookedStr: `${e.attendeeCount || 0} of ${e.capacity || 50} booked`,
            priceStr: e.eventPrice && e.eventPrice > 0 ? `₹${e.eventPrice}` : 'Free',
            status:
              e.status === 'cancelled'
                ? 'CANCELLED'
                : e.status === 'completed' || (isPastByDate && (e.status as string) !== 'draft')
                  ? 'PAST'
                  : (e.status as string) === 'draft'
                    ? 'DRAFT'
                    : 'LIVE',
            coverImage: e.coverImage,
            theme: e.activity?.toLowerCase().includes('trek')
              ? 'orange'
              : e.activity?.toLowerCase().includes('yoga')
                ? 'pink'
                : 'cobalt',
          };
        })}
        onTabPress={handleTabSelect}
        onCreateEvent={() => {
          if (onCreateEvent) onCreateEvent();
          else setCreateSheetVisible(true);
        }}
        onCreateMembership={onCreateMembership}
        onBroadcast={onBroadcasts}
        onCreateAnotherCrew={onCreateAnotherCrew}
        onManageEvent={(eventId) => {
          const found = events.find((e) => e.id === eventId);
          if (onManageEvent) onManageEvent(found);
        }}
        onOpenRecap={onOpenRecap}
      />
    );
  }

  if (currentTab === 'CREW') {
    return (
      <HostCrewTabScreen
        crewName={crewName}
        crewSlug={crewSlug}
        membersCount={crewMemberCount}
        eventsLiveCount={liveEventsList.length}
        broadcasts={broadcasts}
        coHostCrews={coHostCrews}
        hasMembership={hasMembership}
        showSavedToast={showSavedToast}
        membershipName={membershipName}
        membershipPrice={membershipPrice}
        membershipPerks={membershipPerks}
        membershipMembersCount={membershipMembersCount}
        onEditMembership={onEditMembership}
        onViewMembershipMembers={onViewMembershipMembers}
        onEditCrewPage={onEditCrewPage}
        onShareCrew={onShareCrew}
        onBroadcasts={onBroadcasts}
        onNewBroadcast={onBroadcasts}
        onCreateAnotherCrew={onCreateAnotherCrew}
        onSwitchCrew={onSwitchCrew}
        onBackToAttendee={onBackToAttendee}
        onTabPress={handleTabSelect}
        onPlusPress={() => setCreateSheetVisible(true)}
        onCreateMembership={onCreateMembership}
        currentTab="CREW"
      />
    );
  }

  if (currentTab === 'YOU') {
    return (
      <HostYouTabScreen
        userName={userName}
        phone={phone}
        currentTab="YOU"
        paymentStatus={paymentStatus}
        onTabPress={handleTabSelect}
        onSwitchToGuestView={onBackToAttendee}
        onPayments={onSetupPayments}
        onMyCrews={onSwitchCrew}
        onCreateAnotherCrew={onCreateAnotherCrew}
        onCreateEvent={onCreateEvent}
        onCreateMembership={onCreateMembership}
        onBroadcast={onBroadcasts}
        onLogout={onLogout}
        onDeleteAccount={onDeleteAccount}
      />
    );
  }

  const formattedName =
    userName && userName.trim()
      ? userName.trim().charAt(0).toUpperCase() + userName.trim().slice(1).toLowerCase()
      : 'Host';
  const displayCrewName = formatCrewTitle(crewName);
  const initials = getInitials(displayCrewName);

  // Earnings & Event display helpers (exclude cancelled events from active summary & upcoming cards)
  const computedEarned = liveEventsList.reduce(
    (acc, e) => acc + (e.attendeeCount || 0) * (e.eventPrice || 0),
    0
  );
  const computedTickets = liveEventsList.reduce((acc, e) => acc + (e.attendeeCount || 0), 0);
  const computedEventsCount = liveEventsList.length;
  const computedNextPayout = Math.round(computedEarned * 0.92);

  const upcomingEvents: {
    id: string;
    title: string;
    dateTime: string;
    booked: number;
    capacity: number;
    waivers: number;
    imageUrl?: string;
    raw?: AltEvent;
  }[] = liveEventsList.map((evt) => {
    const booked = evt.attendeeCount || 0;
    const capacity = evt.capacity || 0;
    const datePart = evt.dateDisplay || evt.date || '';
    const timePart = evt.time || '';
    return {
      id: evt.id,
      title: evt.title,
      dateTime: [datePart, timePart].filter(Boolean).join(', ') || 'Date TBA',
      booked,
      capacity,
      waivers: (evt as any).waiversSigned ?? booked,
      imageUrl: evt.coverImage,
      raw: evt,
    };
  });

  const paymentStepTitle =
    paymentStatus === 'verified'
      ? 'Payments ready'
      : paymentStatus === 'checking'
      ? 'Payments being checked'
      : paymentStatus === 'mismatch'
      ? 'Fix payment details'
      : 'Set up payments';

  const paymentStepSub =
    paymentStatus === 'verified'
      ? 'Razorpay check complete'
      : paymentStatus === 'checking'
      ? 'Razorpay is checking your details'
      : paymentStatus === 'mismatch'
      ? 'Name mismatch needs fixing'
      : 'Only for paid tickets';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Crew Header Row */}
          <View style={styles.headerRow}>
            <TouchableOpacity
              onPress={onSwitchCrew}
              activeOpacity={0.82}
              style={styles.crewIdentityBtn}
              accessibilityRole="button"
              accessibilityLabel="Switch crew"
            >
              <View style={styles.monogramBadge}>
                <Text style={styles.monogramText}>{initials}</Text>
              </View>
              <View style={styles.crewMetaWrap}>
                <View style={styles.crewTitleRow}>
                  <Text style={styles.crewNameText} numberOfLines={1}>
                    {displayCrewName}
                  </Text>
                  <Ionicons
                    name="chevron-down"
                    size={15}
                    color={HOST_COLORS.paper}
                    style={styles.crewChevron}
                  />
                </View>
                <Text style={styles.crewRoleSub}>
                  {hasEvents || crewMemberCount > 0
                    ? `Owner. ${crewMemberCount} ${crewMemberCount === 1 ? 'member' : 'members'}`
                    : 'Owner. New crew'}
                </Text>
              </View>
            </TouchableOpacity>

            <View style={styles.headerRightActions}>
              {onEditCrewPage ? (
                <TouchableOpacity
                  onPress={onEditCrewPage}
                  activeOpacity={0.85}
                  style={styles.editCrewCircleBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Edit crew details and rename"
                >
                  <Ionicons name="pencil-outline" size={15} color={HOST_COLORS.paper} />
                </TouchableOpacity>
              ) : null}
              {onBackToAttendee ? (
                <TouchableOpacity
                  onPress={() => setGuestConfirmVisible(true)}
                  activeOpacity={0.85}
                  style={styles.guestViewPill}
                  accessibilityRole="button"
                  accessibilityLabel="Switch to guest view"
                >
                  <Ionicons name="swap-horizontal-outline" size={14} color={HOST_COLORS.black} />
                  <Text style={styles.guestViewText}>Guest view</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {!hasEvents ? (
            /* ========================================================= */
            /* H11: Home, first time (0 events)                          */
            /* ========================================================= */
            <View>
              {/* Welcome Black Pill Banner */}
              <View style={styles.welcomeBanner}>
                <Ionicons name="checkmark" size={15} color="#FFFFFF" />
                <Text style={styles.welcomeBannerText} numberOfLines={1}>
                  Welcome, {formattedName}. Your crew is live.
                </Text>
              </View>

              <Text style={styles.startHereHeading}>Start here</Text>

              {/* Step 1: Create your first event (Black Card) */}
              <TouchableOpacity
                onPress={() => {
                  if (onCreateEvent) onCreateEvent();
                  else setCreateSheetVisible(true);
                }}
                activeOpacity={0.88}
                style={styles.stepCardBlack}
              >
                <View style={styles.stepBadgeWhite}>
                  <Text style={styles.stepBadgeBlackText}>1</Text>
                </View>
                <View style={styles.stepCopyWrap}>
                  <Text style={styles.stepTitleWhite}>Create your first event</Text>
                  <Text style={styles.stepSubMutedDark}>About 3 minutes</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#9A9994" />
              </TouchableOpacity>

              {/* Step 2: Set up payments (White Card) */}
              <TouchableOpacity
                onPress={onSetupPayments}
                activeOpacity={0.86}
                style={styles.stepCardWhite}
              >
                <View
                  style={[
                    styles.stepBadgeStone,
                    paymentStatus === 'verified' && styles.stepBadgeDone,
                    paymentStatus === 'mismatch' && styles.stepBadgeError,
                  ]}
                >
                  {paymentStatus === 'verified' ? (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  ) : (
                    <Text
                      style={[
                        styles.stepBadgeStoneText,
                        paymentStatus === 'mismatch' && { color: '#FFFFFF' },
                      ]}
                    >
                      2
                    </Text>
                  )}
                </View>
                <View style={styles.stepCopyWrap}>
                  <Text style={styles.stepTitleDark}>{paymentStepTitle}</Text>
                  <Text style={styles.stepSubDark}>{paymentStepSub}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#6D6C67" />
              </TouchableOpacity>

              {/* Step 3: Share your crew page (White Card) */}
              <TouchableOpacity
                onPress={onShareCrew}
                activeOpacity={0.86}
                style={styles.stepCardWhite}
              >
                <View style={styles.stepBadgeStone}>
                  <Text style={styles.stepBadgeStoneText}>3</Text>
                </View>
                <View style={styles.stepCopyWrap}>
                  <Text style={styles.stepTitleDark}>Share your crew page</Text>
                  <Text style={styles.stepSubDark}>So people can follow and join</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#6D6C67" />
              </TouchableOpacity>

              {/* Earnings Placeholder Card */}
              <View style={styles.emptyEarningsCard}>
                <Text style={styles.emptyEarningsLabel}>Your earnings show here</Text>
                <Text style={styles.emptyEarningsAmount}>₹0</Text>
                <Text style={styles.emptyEarningsSub}>No events yet</Text>
              </View>
            </View>
          ) : (
            /* ========================================================= */
            /* H12: Host home (With Events)                              */
            /* ========================================================= */
            <View>
              {/* Black Earnings Card */}
              <View style={styles.blackEarningsCard}>
                <Text style={styles.blackCardTopLabel}>Earned this month</Text>
                <Text style={styles.blackCardAmount}>
                  ₹{computedEarned.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.blackCardSub}>
                  {computedEventsCount} {computedEventsCount === 1 ? 'event' : 'events'}.{' '}
                  {computedTickets} {computedTickets === 1 ? 'ticket' : 'tickets'} sold
                </Text>

                <View style={styles.blackCardDivider} />

                <TouchableOpacity
                  onPress={() => {
                    if (onOpenPayouts) onOpenPayouts();
                    else if (onSetupPayments) onSetupPayments();
                  }}
                  activeOpacity={0.82}
                  style={styles.nextPayoutRow}
                >
                  <Text style={styles.nextPayoutText}>
                    Next payout Monday, ₹{computedNextPayout.toLocaleString('en-IN')}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color="#9A9994" />
                </TouchableOpacity>
              </View>

              {/* Coming up section header */}
              <View style={styles.comingUpHeader}>
                <Text style={styles.comingUpTitle}>Coming up</Text>
                <TouchableOpacity onPress={() => handleTabSelect('EVENTS')} activeOpacity={0.75}>
                  <Text style={styles.seeAllLink}>See all</Text>
                </TouchableOpacity>
              </View>

              {/* Upcoming Event Cards */}
              {upcomingEvents.length === 0 ? (
                <TouchableOpacity
                  onPress={() => {
                    if (onCreateEvent) onCreateEvent();
                    else setCreateSheetVisible(true);
                  }}
                  activeOpacity={0.88}
                  style={styles.upcomingEventCard}
                >
                  <View style={styles.eventCardMiddle}>
                    <Text style={styles.eventTitleLine}>No upcoming events</Text>
                    <Text style={styles.eventStatsLine}>
                      Cancelled and past events are in Events → Past
                    </Text>
                  </View>
                  <Ionicons name="add" size={18} color={HOST_COLORS.black} />
                </TouchableOpacity>
              ) : upcomingEvents.slice(0, 3).map((evt) => {
                const ratio = evt.capacity > 0 ? Math.min(1, evt.booked / evt.capacity) : 0;
                return (
                  <TouchableOpacity
                    key={evt.id}
                    onPress={() => {
                      if (onManageEvent) onManageEvent(evt.raw);
                    }}
                    activeOpacity={0.88}
                    style={styles.upcomingEventCard}
                  >
                    <Image
                      source={resolveEventCoverSource(
                        evt.imageUrl,
                        DiscoverPoster1,
                        evt.raw?.coverPageSettings?.coverTheme
                      )}
                      style={styles.eventThumb}
                      resizeMode="cover"
                    />

                    <View style={styles.eventCardMiddle}>
                      <Text style={styles.eventDateLine}>{evt.dateTime}</Text>
                      <Text style={styles.eventTitleLine} numberOfLines={1}>
                        {evt.title}
                      </Text>

                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${Math.max(4, Math.round(ratio * 100))}%` },
                          ]}
                        />
                      </View>

                      <Text style={styles.eventStatsLine}>
                        {evt.booked} of {evt.capacity} booked. {evt.waivers} waivers signed
                      </Text>
                    </View>

                    <Ionicons name="chevron-forward" size={18} color="#6D6C67" />
                  </TouchableOpacity>
                );
              })}

              {/* Quick Actions Row */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  onPress={() => {
                    if (onCreateEvent) onCreateEvent();
                    else setCreateSheetVisible(true);
                  }}
                  activeOpacity={0.88}
                  style={styles.newEventPill}
                >
                  <Ionicons name="add" size={18} color={HOST_COLORS.black} />
                  <Text style={styles.newEventPillText}>New event</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    if (onBroadcasts) onBroadcasts();
                  }}
                  activeOpacity={0.88}
                  style={styles.broadcastPill}
                >
                  <Ionicons name="megaphone-outline" size={16} color={HOST_COLORS.paper} />
                  <Text style={styles.broadcastPillText}>Broadcast</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>

        <TabBar
          currentTab={currentTab}
          onTabPress={handleTabSelect}
          onPlusPress={() => setCreateSheetVisible(true)}
        />

        <HostCreateSheet
          visible={createSheetVisible}
          onClose={() => setCreateSheetVisible(false)}
          onCreateEvent={() => {
            setCreateSheetVisible(false);
            if (onCreateEvent) onCreateEvent();
          }}
          onCreateMembership={() => {
            setCreateSheetVisible(false);
            if (onCreateMembership) onCreateMembership();
          }}
          onBroadcast={() => {
            setCreateSheetVisible(false);
            if (onBroadcasts) onBroadcasts();
          }}
          onAddCoHost={() => {}}
          onCreateAnotherCrew={() => {
            setCreateSheetVisible(false);
            if (onCreateAnotherCrew) onCreateAnotherCrew();
          }}
        />

        {/* H36: Switch to guest view? centered modal */}
        <Modal
          visible={guestConfirmVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setGuestConfirmVisible(false)}
        >
          <Pressable
            style={styles.guestModalBackdrop}
            onPress={() => setGuestConfirmVisible(false)}
          >
            <Pressable style={styles.guestDialogCard} onPress={(e) => e.stopPropagation()}>
              <View style={styles.guestSwapIconCircle}>
                <Ionicons name="swap-horizontal" size={20} color="#111214" />
              </View>
              <Text style={styles.guestDialogHeading}>Switch to guest view?</Text>
              <Text style={styles.guestDialogSub}>
                See altcrew the way your guests do. Find events, book tickets, join other crews. Switch back anytime from the You tab.
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setGuestConfirmVisible(false);
                  onBackToAttendee?.();
                }}
                activeOpacity={0.88}
                style={styles.guestSwitchBtn}
              >
                <Ionicons name="swap-horizontal" size={16} color="#FFFFFF" />
                <Text style={styles.guestSwitchBtnText}>Switch to guest view</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setGuestConfirmVisible(false)}
                activeOpacity={0.75}
                style={styles.stayHostBtn}
              >
                <Text style={styles.stayHostText}>Stay in host mode</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: HOST_COLORS.black,
  },
  container: {
    flex: 1,
    backgroundColor: HOST_COLORS.black,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  crewIdentityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  monogramBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: HOST_COLORS.black,
    letterSpacing: 0.4,
  },
  crewMetaWrap: {
    marginLeft: 10,
    flex: 1,
  },
  crewTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  crewNameText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: HOST_COLORS.paper,
    flexShrink: 1,
  },
  crewChevron: {
    marginLeft: 4,
    marginTop: 1,
  },
  crewRoleSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: HOST_COLORS.grey,
    marginTop: 1,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editCrewCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestViewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 6,
  },
  guestViewText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: HOST_COLORS.black,
  },

  /* H11: First time styles */
  welcomeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 16,
    gap: 8,
  },
  welcomeBannerText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 13.5,
    color: HOST_COLORS.paper,
    flex: 1,
  },
  startHereHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: HOST_COLORS.paper,
    marginTop: 22,
    marginBottom: 14,
  },
  stepCardBlack: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  stepCardWhite: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginTop: 10,
  },
  stepBadgeWhite: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  stepBadgeBlackText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: HOST_COLORS.black,
  },
  stepBadgeStone: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: HOST_COLORS.paperAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  stepBadgeDone: {
    backgroundColor: HOST_COLORS.black,
  },
  stepBadgeError: {
    backgroundColor: HOST_COLORS.errorOnPaper,
  },
  stepBadgeStoneText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: HOST_COLORS.black,
  },
  stepCopyWrap: {
    flex: 1,
    paddingRight: 8,
  },
  stepTitleWhite: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: HOST_COLORS.paper,
  },
  stepSubMutedDark: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: HOST_COLORS.grey,
    marginTop: 2,
  },
  stepTitleDark: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: HOST_COLORS.black,
  },
  stepSubDark: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: HOST_COLORS.greyOnPaper,
    marginTop: 2,
  },
  emptyEarningsCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 22,
    padding: 20,
    marginTop: 16,
  },
  emptyEarningsLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    color: HOST_COLORS.grey,
  },
  emptyEarningsAmount: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 40,
    lineHeight: 46,
    color: HOST_COLORS.paper,
    marginTop: 4,
  },
  emptyEarningsSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: HOST_COLORS.greyDim,
    marginTop: 4,
  },

  /* H12: With events styles */
  blackEarningsCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 24,
    padding: 20,
    marginTop: 18,
  },
  blackCardTopLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: HOST_COLORS.grey,
  },
  blackCardAmount: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 42,
    lineHeight: 48,
    color: HOST_COLORS.paper,
    marginTop: 4,
  },
  blackCardSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: HOST_COLORS.grey,
    marginTop: 4,
  },
  blackCardDivider: {
    height: 1,
    backgroundColor: HOST_COLORS.dividerOnDark,
    marginVertical: 14,
  },
  nextPayoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nextPayoutText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: HOST_COLORS.paper,
  },
  comingUpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 12,
  },
  comingUpTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: HOST_COLORS.paper,
  },
  seeAllLink: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: HOST_COLORS.grey,
    textDecorationLine: 'underline',
  },
  upcomingEventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 20,
    padding: 14,
    marginBottom: 10,
  },
  eventThumb: {
    width: 58,
    height: 58,
    borderRadius: 12,
    backgroundColor: HOST_COLORS.black,
  },
  eventCardMiddle: {
    flex: 1,
    marginHorizontal: 12,
  },
  eventDateLine: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: HOST_COLORS.greyOnPaper,
  },
  eventTitleLine: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15.5,
    color: HOST_COLORS.black,
    marginTop: 2,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: HOST_COLORS.dividerOnPaper,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: HOST_COLORS.black,
    borderRadius: 2,
  },
  eventStatsLine: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: HOST_COLORS.greyOnPaper,
    marginTop: 5,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
  },
  newEventPill: {
    flex: 1,
    height: 56,
    borderRadius: 999,
    backgroundColor: HOST_COLORS.paper,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  newEventPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: HOST_COLORS.black,
  },
  broadcastPill: {
    flex: 1,
    height: 56,
    borderRadius: 999,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  broadcastPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: HOST_COLORS.paper,
  },
  guestModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  guestDialogCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#F6F5F2',
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
  },
  guestSwapIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  guestDialogHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
    lineHeight: 28,
    color: '#111214',
    textAlign: 'center',
  },
  guestDialogSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#6D6C67',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 18,
  },
  guestSwitchBtn: {
    width: '100%',
    height: 52,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 6,
  },
  guestSwitchBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  stayHostBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  stayHostText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
    textDecorationLine: 'underline',
  },
});
