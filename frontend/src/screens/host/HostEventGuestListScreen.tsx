import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Share,
  Image,
  Alert,
  Modal,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';

const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');
const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');
const HostWelcomeHero = require('../../../assets/host_welcome_hero.jpg');
const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');

export interface GuestAttendee {
  id: string;
  name: string;
  initial: string;
  avatarColor: string;
  paidAmount: number;
  waiverSigned: boolean;
  paceGroup: string;
  checkedIn: boolean;
  phone?: string;
  ticketTypeName?: string;
  seats?: number;
  purchaseDate?: string;
  checkedInAt?: string;
  waiverSignedAt?: string;
  questionnaireAnswers?: Array<{ id?: string; question: string; answer: string }>;
  guestSeats?: Array<{
    seatNumber: number;
    guestName: string;
    guestPhone?: string;
    status: 'open' | 'invited' | 'claimed';
  }>;
}

export interface HostEventGuestListScreenProps {
  eventName?: string;
  totalCapacity?: number;
  initialAttendees?: GuestAttendee[];
  onBack: () => void;
  onShareEvent?: () => void;
  onOpenCheckInScanner?: () => void;
  onToggleCheckIn?: (attendeeId: string, willBeCheckedIn: boolean) => Promise<boolean | void> | void;
}

const AVATAR_POOL = [WelcomeCollageImg, HostWelcomeHero, RunnerSunriseBg, DiscoverPoster1];

export const HostEventGuestListScreen: React.FC<HostEventGuestListScreenProps> = ({
  eventName = '',
  totalCapacity = 0,
  initialAttendees = [],
  onBack,
  onShareEvent,
  onOpenCheckInScanner,
  onToggleCheckIn,
}) => {
  const [attendees, setAttendees] = useState<GuestAttendee[]>(initialAttendees || []);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'NOT_YET' | 'CHECKED_IN'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGuest, setSelectedGuest] = useState<{ attendee: GuestAttendee; avatarSrc: any } | null>(null);

  useEffect(() => {
    setAttendees(initialAttendees || []);
  }, [initialAttendees]);

  const toggleCheckIn = async (id: string) => {
    const target = attendees.find((a) => a.id === id);
    if (!target) return;
    if (target.checkedIn) {
      Alert.alert('Already Checked In', 'Gate check-in passes are single-use and cannot be reverted.');
      return;
    }
    const result = onToggleCheckIn ? await onToggleCheckIn(id, true) : true;
    if (result === false) return;
    setAttendees((prev) =>
      prev.map((att) => (att.id === id ? { ...att, checkedIn: true } : att))
    );
  };

  const checkedInCount = attendees.filter((a) => a.checkedIn).length;
  const notInCount = attendees.length - checkedInCount;
  const spotsLeft = Math.max(0, totalCapacity - attendees.length);

  const filteredAttendees = attendees.filter((att) => {
    const matchesSearch =
      !searchQuery.trim() ||
      att.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      att.paceGroup.toLowerCase().includes(searchQuery.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (activeFilter === 'CHECKED_IN') return att.checkedIn;
    if (activeFilter === 'NOT_YET') return !att.checkedIn;
    return true;
  });

  const handleShare = async () => {
    if (onShareEvent) {
      onShareEvent();
      return;
    }
    try {
      await Share.share({
        message: `Guest list for ${eventName}: ${attendees.length} going.`,
      });
    } catch {
      // cancelled
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.82}
            style={styles.circleBtn}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color="#111214" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Guest list</Text>
          <TouchableOpacity
            onPress={handleShare}
            activeOpacity={0.82}
            style={styles.circleBtn}
            accessibilityRole="button"
            accessibilityLabel="Share guest list"
          >
            <Ionicons name="share-outline" size={18} color="#111214" />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.summaryLine}>
            {attendees.length} going. {spotsLeft} spots left.{' '}
            <Text style={styles.summaryBold}>{checkedInCount} checked in</Text>
          </Text>

          {/* Search Pill */}
          <View style={styles.searchPill}>
            <Ionicons name="search" size={17} color="#7A7974" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search guests"
              placeholderTextColor="#9A9994"
              returnKeyType="search"
            />
          </View>

          {/* Filter Pills */}
          <View style={styles.filterWrap}>
            {(
              [
                { id: 'ALL' as const, label: `All, ${attendees.length}` },
                { id: 'NOT_YET' as const, label: `Not in, ${notInCount}` },
                { id: 'CHECKED_IN' as const, label: `In, ${checkedInCount}` },
              ]
            ).map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  onPress={() => setActiveFilter(tab.id)}
                  activeOpacity={0.85}
                  style={[styles.filterTab, active && styles.filterTabActive]}
                >
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* White Card List */}
          <View style={styles.guestCard}>
            {filteredAttendees.length === 0 ? (
              <View style={styles.guestRow}>
                <View style={styles.guestCopy}>
                  <Text style={styles.guestName}>
                    {attendees.length === 0 ? 'No guests yet' : 'No matching guests'}
                  </Text>
                  <Text style={styles.guestSub}>
                    {attendees.length === 0
                      ? 'Guests who book tickets appear here.'
                      : 'Try clearing the search or filter.'}
                  </Text>
                </View>
              </View>
            ) : (
              filteredAttendees.map((att, idx) => {
                const avatarSrc = AVATAR_POOL[idx % AVATAR_POOL.length];
                return (
                  <React.Fragment key={att.id}>
                    {idx > 0 && <View style={styles.divider} />}
                    <View style={styles.guestRow}>
                      <TouchableOpacity
                        onPress={() => setSelectedGuest({ attendee: att, avatarSrc })}
                        activeOpacity={0.8}
                        style={styles.avatarTouch}
                        accessibilityRole="button"
                        accessibilityLabel={`View details for ${att.name}`}
                      >
                        <Image source={avatarSrc} style={styles.avatarImg} resizeMode="cover" />
                      </TouchableOpacity>

                      <View style={styles.guestCopy}>
                        <Text style={styles.guestName}>{att.name}</Text>
                        <Text style={styles.guestSub} numberOfLines={2}>
                          {!att.waiverSigned ? (
                            <>
                              <Text style={styles.waiverMissing}>Waiver not signed.</Text>
                              {` ${att.paceGroup}`}
                            </>
                          ) : (
                            `${
                              att.paidAmount > 0 ? `Paid ₹${att.paidAmount}` : 'Crew member'
                            }. Waiver signed. ${att.paceGroup}`
                          )}
                        </Text>
                      </View>

                      {att.checkedIn ? (
                        <TouchableOpacity
                          onPress={() => toggleCheckIn(att.id)}
                          activeOpacity={0.75}
                          style={styles.inStatusRow}
                        >
                          <Ionicons name="checkmark" size={14} color="#1B7A43" />
                          <Text style={styles.inStatusText}>In</Text>
                        </TouchableOpacity>
                      ) : !att.waiverSigned ? (
                        <TouchableOpacity
                          onPress={() => {
                            if (onOpenCheckInScanner) {
                              onOpenCheckInScanner();
                            } else {
                              Alert.alert(
                                "Can't check in yet",
                                `${att.name} hasn't signed the safety waiver yet. Send them the sign link before checking in.`
                              );
                            }
                          }}
                          activeOpacity={0.75}
                        >
                          <Text style={styles.helpLink}>Help</Text>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          onPress={() => toggleCheckIn(att.id)}
                          activeOpacity={0.85}
                          style={styles.checkInBtn}
                        >
                          <Text style={styles.checkInBtnText}>Check in</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </React.Fragment>
                );
              })
            )}
          </View>

          <Text style={styles.footerCaption}>
            Checking someone in, by scan or by hand, opens the event&apos;s flash album for them.
          </Text>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={onOpenCheckInScanner}
            activeOpacity={0.88}
            style={styles.blackPillBtn}
          >
            <Ionicons name="scan-outline" size={17} color="#FFFFFF" />
            <Text style={styles.blackPillText}>Scan tickets</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={Boolean(selectedGuest)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedGuest(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedGuest(null)} />
          {selectedGuest && (() => {
            const g = selectedGuest.attendee;
            const answers = (g.questionnaireAnswers || []).filter((q) => (q.answer || '').trim().length > 0);
            const seatsList = (g.guestSeats || []).filter((s) => (s.guestName || '').trim().length > 0);
            return (
              <View style={styles.detailCard}>
                <View style={styles.detailHeader}>
                  <Image source={selectedGuest.avatarSrc} style={styles.detailAvatar} resizeMode="cover" />
                  <View style={styles.detailHeaderCopy}>
                    <Text style={styles.detailName}>{g.name}</Text>
                    <Text style={styles.detailBadge}>
                      {g.checkedIn ? 'Checked in' : 'Not checked in'} · {g.paceGroup}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setSelectedGuest(null)}
                    activeOpacity={0.8}
                    style={styles.detailCloseBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Close user details"
                  >
                    <Ionicons name="close" size={18} color="#111214" />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  style={styles.detailScroll}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.detailSection}>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailKey}>Phone</Text>
                      <Text style={styles.detailVal}>{g.phone || 'Not provided'}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailKey}>Ticket</Text>
                      <Text style={styles.detailVal}>
                        {g.ticketTypeName || (g.paidAmount > 0 ? 'Paid Pass' : 'Free Pass')} ({g.seats || 1} {(g.seats || 1) === 1 ? 'seat' : 'seats'})
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailKey}>Amount</Text>
                      <Text style={styles.detailVal}>{g.paidAmount > 0 ? `₹${g.paidAmount}` : 'Free'}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailKey}>Waiver</Text>
                      <Text style={styles.detailVal}>{g.waiverSigned ? 'Signed' : 'Not signed'}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailKey}>Ticket ID</Text>
                      <Text style={styles.detailVal} numberOfLines={1}>{g.id}</Text>
                    </View>
                    {g.purchaseDate ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailKey}>Booked</Text>
                        <Text style={styles.detailVal}>{new Date(g.purchaseDate).toLocaleString()}</Text>
                      </View>
                    ) : null}
                    {g.checkedInAt ? (
                      <View style={styles.detailRow}>
                        <Text style={styles.detailKey}>Checked in at</Text>
                        <Text style={styles.detailVal}>{new Date(g.checkedInAt).toLocaleString()}</Text>
                      </View>
                    ) : null}
                  </View>

                  {answers.length > 0 && (
                    <View style={styles.detailAnswersWrap}>
                      <Text style={styles.detailSectionTitle}>Responses</Text>
                      {answers.map((ans, i) => (
                        <View key={ans.id || `ans_${i}`} style={styles.detailRow}>
                          <Text style={styles.detailKey}>{ans.question}</Text>
                          <Text style={styles.detailVal}>{ans.answer}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {seatsList.length > 0 && (
                    <View style={styles.detailAnswersWrap}>
                      <Text style={styles.detailSectionTitle}>Group seats</Text>
                      {seatsList.map((seat) => (
                        <View key={`seat_${seat.seatNumber}`} style={styles.detailRow}>
                          <Text style={styles.detailKey}>Seat {seat.seatNumber}</Text>
                          <Text style={styles.detailVal}>
                            {seat.guestName}{seat.guestPhone ? ` (${seat.guestPhone})` : ''}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </ScrollView>

                <TouchableOpacity
                  onPress={() => setSelectedGuest(null)}
                  activeOpacity={0.85}
                  style={styles.detailDoneBtn}
                >
                  <Text style={styles.blackPillText}>Close</Text>
                </TouchableOpacity>
              </View>
            );
          })()}
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  container: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 8,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15.5,
    color: '#111214',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 24,
  },
  summaryLine: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: '#7A7974',
    marginBottom: 12,
  },
  summaryBold: {
    fontFamily: ONBOARDING_FONTS.bold,
    color: '#111214',
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 48,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    color: '#111214',
    padding: 0,
  },
  filterWrap: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    padding: 4,
    marginBottom: 14,
  },
  filterTab: {
    flex: 1,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTabActive: {
    backgroundColor: '#0F1012',
  },
  filterText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#111214',
  },
  filterTextActive: {
    fontFamily: ONBOARDING_FONTS.bold,
    color: '#FFFFFF',
  },
  guestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 16,
  },
  guestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  avatarTouch: {
    marginRight: 12,
  },
  avatarImg: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  guestCopy: {
    flex: 1,
    paddingRight: 10,
  },
  guestName: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
  },
  guestSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
  },
  waiverMissing: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 12,
    color: '#B9382C',
  },
  inStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  inStatusText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#1B7A43',
  },
  helpLink: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#111214',
    textDecorationLine: 'underline',
    paddingHorizontal: 6,
  },
  checkInBtn: {
    backgroundColor: '#0F1012',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  checkInBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  divider: {
    height: 1,
    backgroundColor: '#ECEBE6',
  },
  footerCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: '#7A7974',
    marginTop: 12,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
  },
  blackPillBtn: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 16, 18, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    maxHeight: '78%',
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  detailAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  detailHeaderCopy: {
    flex: 1,
    paddingRight: 8,
  },
  detailName: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 17,
    color: '#111214',
  },
  detailBadge: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: '#7A7974',
    marginTop: 2,
  },
  detailCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: STONE_BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailScroll: {
    marginBottom: 14,
  },
  detailSection: {
    backgroundColor: STONE_BG,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  detailAnswersWrap: {
    backgroundColor: STONE_BG,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 10,
  },
  detailSectionTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 12.5,
    color: '#7A7974',
    marginBottom: 4,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 7,
    gap: 12,
  },
  detailKey: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 13,
    color: '#7A7974',
    flexShrink: 0,
  },
  detailVal: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#111214',
    flex: 1,
    textAlign: 'right',
  },
  detailDoneBtn: {
    height: 48,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
