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
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TabBar, TabName } from '../../components/headliner';
import { resolveMediaUrl } from '../../services/apiClient';
import { ModeSwitchConfirmSheet } from '../../components/common/ModeSwitchConfirmSheet';
import { HOST_COLORS, HOST_FONTS, HOST_METRICS } from './hostDesign';
import { HostFadeScreen } from './HostUI';
import { HostCreateSheet } from './HostCreateSheet';
import { HostCrewsSheet, HostCrewItem } from './HostCrewsSheet';
import { HostLogoutSheet } from './HostLogoutSheet';
import { HostDeleteAccountSheet } from './HostDeleteAccountSheet';

export interface HostYouTabScreenProps {
  userName?: string;
  phone?: string;
  avatarUrl?: string | null;
  currentTab?: TabName;
  crews?: HostCrewItem[];
  activeCrewId?: string;
  activeEventName?: string;
  activeTicketsSold?: number;
  activePendingPayout?: string;
  initialCrewsSheetOpen?: boolean;
  initialLogoutSheetOpen?: boolean;
  initialDeleteSheetOpen?: boolean;
  onTabPress: (tab: TabName) => void;
  onPlusPress?: () => void;
  onEditProfile?: () => void;
  paymentStatus?: 'not_setup' | 'checking' | 'verified' | 'mismatch';
  bankLabel?: string;
  onPayments?: () => void;
  onMyCrews?: () => void;
  onSelectCrew?: (crewId: string) => void;
  onEditCrew?: (crewId: string) => void;
  onCreateAnotherCrew?: () => void;
  onCoHosts?: () => void;
  onNotifications?: () => void;
  onSwitchToGuestView?: () => void;
  onHelp?: () => void;
  onLogout?: () => void;
  onDeleteAccount?: () => void;
  onGoToMyEvent?: () => void;
  onCreateEvent?: () => void;
  onCreateMembership?: () => void;
  onBroadcast?: () => void;
}

const formatDisplayName = (raw: string): string => {
  const cleaned = (raw || '').trim();
  if (!cleaned || cleaned.toUpperCase() === 'HOST') return 'Host';
  if (cleaned === cleaned.toUpperCase()) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
  }
  return cleaned;
};

export const HostYouTabScreen: React.FC<HostYouTabScreenProps> = ({
  userName = '',
  phone = '',
  avatarUrl = null,
  currentTab = 'YOU',
  crews = [],
  activeCrewId,
  activeEventName,
  activeTicketsSold = 0,
  activePendingPayout = '₹0',
  paymentStatus = 'not_setup',
  bankLabel,
  initialCrewsSheetOpen = false,
  initialLogoutSheetOpen = false,
  initialDeleteSheetOpen = false,
  onTabPress,
  onPlusPress,
  onEditProfile,
  onPayments,
  onSelectCrew,
  onEditCrew,
  onCreateAnotherCrew,
  onCoHosts,
  onNotifications,
  onSwitchToGuestView,
  onHelp,
  onLogout,
  onDeleteAccount,
  onGoToMyEvent,
  onCreateEvent,
  onCreateMembership,
  onBroadcast,
}) => {
  const [createSheetVisible, setCreateSheetVisible] = useState(false);
  const [crewsSheetVisible, setCrewsSheetVisible] = useState(initialCrewsSheetOpen);
  const [logoutSheetVisible, setLogoutSheetVisible] = useState(initialLogoutSheetOpen);
  const [deleteSheetVisible, setDeleteSheetVisible] = useState(initialDeleteSheetOpen);
  const [guestViewConfirmVisible, setGuestViewConfirmVisible] = useState(false);
  const [selectedCrewId, setSelectedCrewId] = useState(
    activeCrewId || crews[0]?.id || ''
  );

  const displayName = formatDisplayName(userName);
  const resolvedAvatar = resolveMediaUrl(avatarUrl);
  const crewCount = crews.length;
  const crewSubtitle =
    crewCount === 1 ? 'Host of 1 crew' : `Host of ${crewCount} crews`;

  const moneySubtitle =
    paymentStatus === 'verified'
      ? bankLabel || 'Razorpay approved'
      : paymentStatus === 'checking'
        ? 'Checking your bank'
        : paymentStatus === 'mismatch'
          ? 'Action needed: fix mismatch'
          : 'Add your bank';

  const handleHelp = () => {
    if (onHelp) {
      onHelp();
      return;
    }
    Alert.alert(
      'Host Support',
      'Talk to a person on WhatsApp or email support@altcrew.in.'
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <HostFadeScreen style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          {/* 1. Profile Header Row */}
          <TouchableOpacity
            onPress={onEditProfile}
            activeOpacity={0.84}
            style={styles.profileRow}
            accessibilityRole="button"
            accessibilityLabel="Edit host profile"
          >
            {resolvedAvatar ? (
              <Image
                source={{ uri: resolvedAvatar }}
                style={styles.avatarImg}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.avatarImg, styles.avatarPlaceholder]}>
                <Ionicons name="person" size={24} color={HOST_COLORS.paper} />
              </View>
            )}
            <View style={styles.profileCopy}>
              <Text style={styles.profileName} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.profileSub} numberOfLines={1}>
                {crewSubtitle}
                {phone?.trim() ? ` · ${phone.trim()}` : ''}
              </Text>
            </View>
            <View style={styles.editIconCircle}>
              <Ionicons name="pencil-outline" size={16} color={HOST_COLORS.paper} />
            </View>
          </TouchableOpacity>

          {/* 2. Mode Switch Paper Card */}
          <TouchableOpacity
            onPress={() => setGuestViewConfirmVisible(true)}
            activeOpacity={0.88}
            style={styles.switchPaperCard}
            accessibilityRole="button"
            accessibilityLabel="Switch to guest mode"
          >
            <View style={styles.switchIconCircle}>
              <Ionicons name="swap-horizontal" size={20} color={HOST_COLORS.paper} />
            </View>
            <View style={styles.switchCopy}>
              <Text style={styles.switchTitle}>Switch to guest</Text>
              <Text style={styles.switchSubtitle}>Find and book events</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={HOST_COLORS.black} />
          </TouchableOpacity>

          {/* 3. Settings Rows */}
          <View style={styles.menuList}>
            <TouchableOpacity
              onPress={() => setCrewsSheetVisible(true)}
              activeOpacity={0.8}
              style={styles.menuRow}
            >
              <View style={styles.iconBadge}>
                <Ionicons name="people-outline" size={19} color={HOST_COLORS.paper} />
              </View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuTitle}>Your crews</Text>
                <Text style={styles.menuSub} numberOfLines={1}>
                  {crewCount === 0
                    ? 'Create or manage your crews'
                    : `${crewCount} ${crewCount === 1 ? 'crew' : 'crews'}`}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              onPress={onPayments}
              activeOpacity={0.8}
              style={styles.menuRow}
            >
              <View style={styles.iconBadge}>
                <Ionicons name="business-outline" size={19} color={HOST_COLORS.paper} />
              </View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuTitle}>Money</Text>
                <Text style={styles.menuSub} numberOfLines={1}>
                  {moneySubtitle}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              onPress={onNotifications}
              activeOpacity={0.8}
              style={styles.menuRow}
            >
              <View style={styles.iconBadge}>
                <Ionicons name="notifications-outline" size={19} color={HOST_COLORS.paper} />
              </View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuTitle}>Notifications</Text>
                <Text style={styles.menuSub} numberOfLines={1}>
                  Tickets, questions, money
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              onPress={handleHelp}
              activeOpacity={0.8}
              style={styles.menuRow}
            >
              <View style={styles.iconBadge}>
                <Ionicons name="help-buoy-outline" size={19} color={HOST_COLORS.paper} />
              </View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuTitle}>Help</Text>
                <Text style={styles.menuSub} numberOfLines={1}>
                  Talk to a person on WhatsApp
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              onPress={() => setLogoutSheetVisible(true)}
              activeOpacity={0.8}
              style={styles.menuRow}
            >
              <View style={styles.iconBadge}>
                <Ionicons name="log-out-outline" size={19} color={HOST_COLORS.paper} />
              </View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuTitle}>Log out</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              onPress={() => setDeleteSheetVisible(true)}
              activeOpacity={0.8}
              style={styles.menuRow}
            >
              <View style={[styles.iconBadge, styles.dangerBadge]}>
                <Ionicons name="trash-outline" size={19} color={HOST_COLORS.errorOnBlack} />
              </View>
              <View style={styles.menuCopy}>
                <Text style={styles.dangerTitle}>Delete account</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.greyDim} />
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* 4. Bottom Floating TabBar */}
        <TabBar
          currentTab={currentTab}
          onTabPress={onTabPress}
          onPlusPress={() => setCreateSheetVisible(true)}
        />

        <ModeSwitchConfirmSheet
          visible={guestViewConfirmVisible}
          targetMode="guest"
          onConfirm={() => {
            setGuestViewConfirmVisible(false);
            onSwitchToGuestView?.();
          }}
          onCancel={() => setGuestViewConfirmVisible(false)}
        />

        <HostCreateSheet
          visible={createSheetVisible}
          onClose={() => setCreateSheetVisible(false)}
          onCreateEvent={() => {
            setCreateSheetVisible(false);
            if (onCreateEvent) onCreateEvent();
            else if (onPlusPress) onPlusPress();
          }}
          onCreateMembership={() => {
            setCreateSheetVisible(false);
            onCreateMembership?.();
          }}
          onBroadcast={() => {
            setCreateSheetVisible(false);
            onBroadcast?.();
          }}
          onAddCoHost={() => {
            setCreateSheetVisible(false);
            onCoHosts?.();
          }}
          onCreateAnotherCrew={() => {
            setCreateSheetVisible(false);
            onCreateAnotherCrew?.();
          }}
        />

        <HostCrewsSheet
          visible={crewsSheetVisible}
          activeCrewId={selectedCrewId}
          crews={crews}
          onClose={() => setCrewsSheetVisible(false)}
          onSelectCrew={(crewId) => {
            setSelectedCrewId(crewId);
            setCrewsSheetVisible(false);
            onSelectCrew?.(crewId);
            onTabPress('HOME');
          }}
          onEditCrew={(crewId) => {
            setSelectedCrewId(crewId);
            setCrewsSheetVisible(false);
            onEditCrew?.(crewId);
          }}
          onCreateAnotherCrew={() => {
            setCrewsSheetVisible(false);
            onCreateAnotherCrew?.();
          }}
        />

        <HostLogoutSheet
          visible={logoutSheetVisible}
          onClose={() => setLogoutSheetVisible(false)}
          onLogout={() => {
            setLogoutSheetVisible(false);
            onLogout?.();
          }}
        />

        <HostDeleteAccountSheet
          visible={deleteSheetVisible}
          eventName={activeEventName}
          ticketsSold={activeTicketsSold}
          pendingPayout={activePendingPayout}
          onClose={() => setDeleteSheetVisible(false)}
          onGoToEvent={() => {
            setDeleteSheetVisible(false);
            if (onGoToMyEvent) onGoToMyEvent();
            else onTabPress('HOME');
          }}
          onConfirmDelete={async () => {
            if (onDeleteAccount) {
              await onDeleteAccount();
              setDeleteSheetVisible(false);
            } else {
              setDeleteSheetVisible(false);
              Alert.alert(
                'Account deletion requested',
                'Your account data has been scheduled for removal.'
              );
              onLogout?.();
            }
          }}
        />
      </HostFadeScreen>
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
    paddingHorizontal: HOST_METRICS.screenPaddingX,
    paddingTop: 16,
    paddingBottom: 28,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },
  avatarImg: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 14,
  },
  avatarPlaceholder: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCopy: {
    flex: 1,
    paddingRight: 10,
    minWidth: 0,
  },
  profileName: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 30,
    lineHeight: 34,
    color: HOST_COLORS.paper,
  },
  profileSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13,
    color: HOST_COLORS.grey,
    marginTop: 2,
  },
  editIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchPaperCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 15,
    marginBottom: 20,
    gap: 12,
  },
  switchIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: HOST_COLORS.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchCopy: {
    flex: 1,
  },
  switchTitle: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 15,
    color: HOST_COLORS.black,
  },
  switchSubtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12.5,
    color: HOST_COLORS.greyOnPaper,
    marginTop: 1,
  },
  menuList: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.10)',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    gap: 14,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: HOST_COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBadge: {
    backgroundColor: 'rgba(255, 154, 143, 0.12)',
  },
  menuCopy: {
    flex: 1,
    paddingRight: 8,
  },
  menuTitle: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 15,
    color: HOST_COLORS.paper,
  },
  menuSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12.5,
    color: HOST_COLORS.grey,
    marginTop: 2,
  },
  dangerTitle: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 15,
    color: HOST_COLORS.errorOnBlack,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.10)',
    marginLeft: 54,
  },
});
