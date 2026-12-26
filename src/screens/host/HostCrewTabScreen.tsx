import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Share,
  Modal,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TabBar, TabName } from '../../components/headliner';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen } from './HostUI';
import { HostCreateSheet } from './HostCreateSheet';
import { AnimatedStagger } from '../../components/common/Motion';

export interface HostBroadcastItem {
  id: string;
  title: string;
  subtitle: string;
  message?: string;
  createdAt?: string;
  targetGroup?: string;
}

export interface HostCrewTabScreenProps {
  crewName?: string;
  crewSlug?: string;
  membersCount?: number;
  eventsLiveCount?: number;
  membershipsCount?: number;
  currentTab?: TabName;
  broadcasts?: HostBroadcastItem[];
  coHostCrews?: Array<{ id: string; name: string; subtitle: string }>;
  hasMembership?: boolean;
  showSavedToast?: boolean;
  membershipName?: string;
  membershipPrice?: number;
  membershipPerks?: string[];
  membershipMembersCount?: number;
  onDismissSavedToast?: () => void;
  onBackToAttendee?: () => void;
  onBroadcasts?: () => void;
  onNewBroadcast?: () => void;
  onEditCrewPage?: () => void;
  onShareCrew?: () => void;
  onCreateAnotherCrew?: () => void;
  onSwitchCrew?: () => void;
  onOpenTeam?: () => void;
  onViewAllCrews?: () => void;
  onCreateMembership?: () => void;
  onEditMembership?: () => void;
  onViewMembershipMembers?: () => void;
  onCreateEvent?: () => void;
  onTabPress: (tab: TabName) => void;
  onPlusPress?: () => void;
}

const getInitials = (name: string): string => {
  const words = (name || 'AC').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return (words[0] || 'AC').slice(0, 2).toUpperCase();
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

export const HostCrewTabScreen: React.FC<HostCrewTabScreenProps> = ({
  crewName = '',
  crewSlug = '',
  membersCount = 0,
  eventsLiveCount = 0,
  membershipsCount,
  currentTab = 'CREW',
  broadcasts = [],
  coHostCrews = [],
  hasMembership = false,
  showSavedToast = false,
  membershipName = '',
  membershipPrice = 0,
  membershipMembersCount = 0,
  onDismissSavedToast,
  onBroadcasts,
  onNewBroadcast,
  onEditCrewPage,
  onShareCrew,
  onCreateAnotherCrew,
  onSwitchCrew,
  onOpenTeam,
  onViewAllCrews,
  onCreateMembership,
  onEditMembership,
  onViewMembershipMembers,
  onCreateEvent,
  onTabPress,
}) => {
  const [createSheetVisible, setCreateSheetVisible] = useState(false);
  const [selectedBroadcast, setSelectedBroadcast] = useState<HostBroadcastItem | null>(null);

  const displayCrewName = formatCrewTitle(crewName);
  const displaySlug = (crewSlug || 'your.crew').trim();
  const initials = getInitials(displayCrewName);
  const displayMembershipName =
    membershipName && membershipName !== 'CREW MEMBERSHIP' ? membershipName : 'Crew membership';
  const displayPrice = membershipPrice || 0;
  const displayMembershipsCount =
    membershipsCount !== undefined ? membershipsCount : hasMembership ? 1 : 0;

  const formatTargetLabel = (targetGroup?: string) => {
    if (targetGroup === 'members_only') return 'Paid members';
    if (targetGroup === 'attendees') return 'Event guests';
    return 'All crew';
  };

  const formatBroadcastDate = (iso?: string) => {
    if (!iso) return 'Sent update';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Sent update';
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const handleSharePress = async () => {
    if (onShareCrew) {
      onShareCrew();
      return;
    }
    try {
      await Share.share({
        message: `Join ${displayCrewName} on AltCrew: https://altcrew.in/${displaySlug}`,
      });
    } catch {}
  };

  return (
    <HostFadeScreen style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {showSavedToast && (
            <TouchableOpacity
              onPress={onDismissSavedToast}
              activeOpacity={0.9}
              style={styles.savedToast}
            >
              <Ionicons name="checkmark-circle" size={16} color={HOST_COLORS.black} />
              <Text style={styles.savedToastText}>Saved. Your crew is up to date.</Text>
            </TouchableOpacity>
          )}

          {/* Header */}
          <View style={styles.headerRow}>
            <TouchableOpacity
              onPress={onSwitchCrew || onEditCrewPage}
              activeOpacity={0.82}
              style={styles.crewIdentityBtn}
            >
              <View style={styles.initialsCircle}>
                <Text style={styles.initialsText}>{initials}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={styles.crewName} numberOfLines={1}>
                    {displayCrewName}
                  </Text>
                  <Ionicons name="chevron-down" size={15} color={HOST_COLORS.paper} />
                </View>
                <Text style={styles.crewSlug} numberOfLines={1}>
                  altcrew.in/{displaySlug}
                </Text>
              </View>
            </TouchableOpacity>

            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={handleSharePress}
                activeOpacity={0.82}
                style={styles.iconCircleBtn}
                accessibilityLabel="Share crew"
              >
                <Ionicons name="share-outline" size={18} color={HOST_COLORS.paper} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onEditCrewPage}
                activeOpacity={0.82}
                style={styles.iconCircleBtn}
                accessibilityLabel="Crew settings"
              >
                <Ionicons name="settings-outline" size={18} color={HOST_COLORS.paper} />
              </TouchableOpacity>
            </View>
          </View>

          {/* 3 KPI Stat Cards */}
          <AnimatedStagger index={0} style={styles.kpiRow}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiNum}>{membersCount}</Text>
              <Text style={styles.kpiLabel}>Members</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiNum}>{eventsLiveCount}</Text>
              <Text style={styles.kpiLabel}>Events live</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiNum}>{displayMembershipsCount}</Text>
              <Text style={styles.kpiLabel}>Membership</Text>
            </View>
          </AnimatedStagger>

          {/* Manage crew card */}
          <Text style={styles.sectionTitle}>Manage crew</Text>
          <AnimatedStagger index={1} style={styles.groupCard}>
            <TouchableOpacity
              onPress={onOpenTeam || onEditCrewPage}
              activeOpacity={0.82}
              style={styles.menuRow}
            >
              <View style={styles.menuIconCircle}>
                <Ionicons name="people-outline" size={18} color={HOST_COLORS.paper} />
              </View>
              <View style={styles.cardCopyCol}>
                <Text style={styles.cardBoldTitle}>Your team</Text>
                <Text style={styles.cardSubtext}>Co-hosts, managers and invites</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              onPress={onEditCrewPage}
              activeOpacity={0.82}
              style={styles.menuRow}
            >
              <View style={styles.menuIconCircle}>
                <Ionicons name="settings-outline" size={18} color={HOST_COLORS.paper} />
              </View>
              <View style={styles.cardCopyCol}>
                <Text style={styles.cardBoldTitle}>Crew settings</Text>
                <Text style={styles.cardSubtext}>Page, Instagram, what it shares</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              onPress={onViewAllCrews || onSwitchCrew}
              activeOpacity={0.82}
              style={styles.menuRow}
            >
              <View style={styles.menuIconCircle}>
                <Ionicons name="layers-outline" size={18} color={HOST_COLORS.paper} />
              </View>
              <View style={styles.cardCopyCol}>
                <Text style={styles.cardBoldTitle}>All crews together</Text>
                <Text style={styles.cardSubtext}>Events and money across your crews</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
            </TouchableOpacity>
          </AnimatedStagger>

          {/* Dashed Add another crew button */}
          <TouchableOpacity
            onPress={onCreateAnotherCrew}
            activeOpacity={0.84}
            style={styles.addCrewDashed}
          >
            <Ionicons name="add" size={18} color={HOST_COLORS.paper} />
            <Text style={styles.addCrewDashedText}>Add another crew or club</Text>
          </TouchableOpacity>

          {/* Memberships */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitleNoTop}>Memberships</Text>
            <TouchableOpacity onPress={onCreateMembership} activeOpacity={0.75}>
              <Text style={styles.newLink}>New</Text>
            </TouchableOpacity>
          </View>

          {hasMembership ? (
            <TouchableOpacity
              onPress={() => {
                if (onViewMembershipMembers) onViewMembershipMembers();
                else if (onEditMembership) onEditMembership();
              }}
              activeOpacity={0.88}
              style={styles.paperRowCard}
            >
              <View style={styles.paperIconCircle}>
                <Ionicons name="star" size={17} color={HOST_COLORS.black} />
              </View>
              <View style={styles.cardCopyCol}>
                <Text style={[styles.cardBoldTitle, { color: HOST_COLORS.black }]} numberOfLines={1}>
                  {displayMembershipName}
                </Text>
                <Text style={[styles.cardSubtext, { color: HOST_COLORS.greyOnPaper }]} numberOfLines={1}>
                  ₹{displayPrice.toLocaleString('en-IN')}/mo · {membershipMembersCount}{' '}
                  {membershipMembersCount === 1 ? 'member' : 'members'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyOnPaper} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={onCreateMembership}
              activeOpacity={0.88}
              style={styles.darkRowCard}
            >
              <View style={styles.menuIconCircle}>
                <Ionicons name="star-outline" size={18} color={HOST_COLORS.paper} />
              </View>
              <View style={styles.cardCopyCol}>
                <Text style={styles.cardBoldTitle}>Start a crew membership</Text>
                <Text style={styles.cardSubtext}>Give regulars early access and perks</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
            </TouchableOpacity>
          )}

          {/* Broadcasts */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitleNoTop}>Broadcasts</Text>
            <TouchableOpacity
              onPress={() => {
                if (onNewBroadcast) onNewBroadcast();
                else if (onBroadcasts) onBroadcasts();
              }}
              activeOpacity={0.75}
            >
              <Text style={styles.newLink}>New</Text>
            </TouchableOpacity>
          </View>

          {broadcasts.length === 0 ? (
            <TouchableOpacity
              onPress={onNewBroadcast || onBroadcasts}
              activeOpacity={0.85}
              style={styles.darkRowCard}
            >
              <View style={styles.menuIconCircle}>
                <Ionicons name="megaphone-outline" size={18} color={HOST_COLORS.paper} />
              </View>
              <View style={styles.cardCopyCol}>
                <Text style={styles.cardBoldTitle}>No broadcasts yet</Text>
                <Text style={styles.cardSubtext}>Send an update to everyone in {displayCrewName}</Text>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.groupCard}>
              {broadcasts.map((item, idx) => (
                <React.Fragment key={item.id}>
                  {idx > 0 && <View style={styles.divider} />}
                  <TouchableOpacity
                    onPress={() => setSelectedBroadcast(item)}
                    activeOpacity={0.82}
                    style={styles.menuRow}
                  >
                    <View style={styles.menuIconCircle}>
                      <Ionicons name="megaphone-outline" size={17} color={HOST_COLORS.paper} />
                    </View>
                    <View style={styles.cardCopyCol}>
                      <Text style={styles.cardBoldTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={styles.cardSubtext} numberOfLines={1}>
                        {item.subtitle}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={HOST_COLORS.greyDim} />
                  </TouchableOpacity>
                </React.Fragment>
              ))}
            </View>
          )}

          {/* Co-host crews */}
          {coHostCrews.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Co-host crews</Text>
              <View style={styles.groupCard}>
                {coHostCrews.map((c, idx) => (
                  <React.Fragment key={c.id}>
                    {idx > 0 && <View style={styles.divider} />}
                    <TouchableOpacity
                      onPress={onSwitchCrew}
                      activeOpacity={0.82}
                      style={styles.menuRow}
                    >
                      <View style={styles.menuIconCircle}>
                        <Ionicons name="shield-checkmark-outline" size={17} color={HOST_COLORS.paper} />
                      </View>
                      <View style={styles.cardCopyCol}>
                        <Text style={styles.cardBoldTitle}>{c.name}</Text>
                        <Text style={styles.cardSubtext}>{c.subtitle}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={16} color={HOST_COLORS.greyDim} />
                    </TouchableOpacity>
                  </React.Fragment>
                ))}
              </View>
            </>
          )}
        </ScrollView>

        <TabBar
          currentTab={currentTab}
          onTabPress={onTabPress}
          onPlusPress={() => setCreateSheetVisible(true)}
        />

        <HostCreateSheet
          visible={createSheetVisible}
          onClose={() => setCreateSheetVisible(false)}
          onCreateEvent={() => {
            setCreateSheetVisible(false);
            onCreateEvent?.();
          }}
          onCreateMembership={() => {
            setCreateSheetVisible(false);
            onCreateMembership?.();
          }}
          onBroadcast={() => {
            setCreateSheetVisible(false);
            (onNewBroadcast || onBroadcasts)?.();
          }}
          onAddCoHost={() => {
            setCreateSheetVisible(false);
            onOpenTeam?.();
          }}
          onCreateAnotherCrew={() => {
            setCreateSheetVisible(false);
            onCreateAnotherCrew?.();
          }}
        />

        {/* Broadcast Detail Dark Modal */}
        <Modal
          visible={Boolean(selectedBroadcast)}
          transparent
          animationType="slide"
          onRequestClose={() => setSelectedBroadcast(null)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setSelectedBroadcast(null)}>
            <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
              <View style={styles.handleBar} />
              <Text style={styles.modalTitle}>{selectedBroadcast?.title}</Text>
              <Text style={styles.modalMeta}>
                {formatTargetLabel(selectedBroadcast?.targetGroup)} ·{' '}
                {formatBroadcastDate(selectedBroadcast?.createdAt)}
              </Text>
              <Text style={styles.modalBody}>
                {selectedBroadcast?.message || selectedBroadcast?.subtitle || 'Sent to crew members.'}
              </Text>
              <TouchableOpacity
                onPress={() => setSelectedBroadcast(null)}
                activeOpacity={0.86}
                style={styles.modalClosePill}
              >
                <Text style={styles.modalCloseText}>Done</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 24 },
  savedToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
    marginBottom: 14,
  },
  savedToastText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 13,
    color: HOST_COLORS.black,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 18,
  },
  crewIdentityBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  initialsCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontFamily: HOST_FONTS.extrabold,
    fontSize: 15,
    color: HOST_COLORS.black,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  crewName: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 22,
    color: HOST_COLORS.paper,
    flexShrink: 1,
  },
  crewSlug: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12,
    color: HOST_COLORS.grey,
    marginTop: 1,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiRow: { flexDirection: 'row', gap: 10, marginBottom: 22 },
  kpiCard: {
    flex: 1,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  kpiNum: { fontFamily: HOST_FONTS.heading, fontSize: 28, color: HOST_COLORS.paper },
  kpiLabel: { fontFamily: HOST_FONTS.medium, fontSize: 12, color: HOST_COLORS.grey, marginTop: 2 },
  sectionTitle: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14,
    color: HOST_COLORS.grey,
    marginBottom: 10,
    marginTop: 20,
  },
  sectionTitleNoTop: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14,
    color: HOST_COLORS.grey,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 10,
  },
  newLink: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 13.5,
    color: HOST_COLORS.paper,
    textDecorationLine: 'underline',
  },
  groupCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 20,
    paddingHorizontal: 14,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  menuIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#262629',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  paperIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: HOST_COLORS.paperAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardCopyCol: { flex: 1, paddingRight: 8 },
  cardBoldTitle: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  cardSubtext: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 2 },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)' },
  addCrewDashed: {
    height: 54,
    borderRadius: 999,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.20)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  addCrewDashedText: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  paperRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 15,
  },
  darkRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: HOST_COLORS.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A3B40',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontFamily: HOST_FONTS.heading, fontSize: 26, color: HOST_COLORS.paper },
  modalMeta: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 12.5,
    color: HOST_COLORS.grey,
    marginTop: 4,
    marginBottom: 14,
  },
  modalBody: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 14.5,
    lineHeight: 21,
    color: HOST_COLORS.paper,
    marginBottom: 20,
  },
  modalClosePill: {
    height: 56,
    borderRadius: 999,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: { fontFamily: HOST_FONTS.bold, fontSize: 15.5, color: HOST_COLORS.black },
});
