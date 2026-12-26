import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  Modal,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AltCrewLogo } from '../../components/common/AltCrewGraphics';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { resolveMediaUrl } from '../../services/apiClient';
import { useApp } from '../../store/AppContext';
import { Ticket } from '../../types';
import { shoeLockerStore, ShoePairItem, promptShoePhotoSource } from '../shoes/shoeLockerState';
import { Screen76LogoutSheet } from './Screen76LogoutSheet';
import { ModeSwitchConfirmSheet } from '../../components/common/ModeSwitchConfirmSheet';

export interface Screen70YouTabProps {
  userName?: string;
  userPhone?: string;
  avatarUrl?: string | null;
  eventsDoneCount?: number;
  crewsCount?: number;
  kmLogged?: number;
  membershipTitle?: string;
  membershipSubtitle?: string;
  onEditProfile?: () => void;
  onOpenTickets?: () => void;
  onOpenSaved?: () => void;
  onOpenCrews?: () => void;
  onOpenShoeLocker?: () => void;
  onOpenFlashAlbum?: (ticket: Ticket, isLocked: boolean) => void;
  onOpenNotifications?: () => void;
  onOpenWallet?: () => void;
  onOpenLogout?: () => void;
  onOpenDeleteAccount?: () => void;
  onNavigateBoard9Screen?: (screenId: string) => void;
}

export const Screen70YouTab: React.FC<Screen70YouTabProps> = ({
  userName = '',
  userPhone = '',
  avatarUrl = null,
  eventsDoneCount = 0,
  crewsCount = 0,
  kmLogged = 0,
  membershipTitle = 'Memberships',
  membershipSubtitle = 'Manage crew memberships',
  onEditProfile,
  onOpenSaved,
  onOpenShoeLocker,
  onOpenFlashAlbum,
  onOpenNotifications,
  onOpenWallet,
  onOpenLogout,
  onNavigateBoard9Screen,
}) => {
  const insets = useSafeAreaInsets();
  const { user, savedEventIds, tickets } = useApp();
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [albumsModalVisible, setAlbumsModalVisible] = useState(false);
  const [modeSwitchVisible, setModeSwitchVisible] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [activeShoe, setActiveShoe] = useState<ShoePairItem | undefined>(() =>
    shoeLockerStore.getSelectedShoe()
  );

  React.useEffect(() => {
    setAvatarLoadError(false);
  }, [avatarUrl]);

  useEffect(() => {
    setActiveShoe(shoeLockerStore.getSelectedShoe());
    shoeLockerStore.hydrate().catch(() => {});
    return shoeLockerStore.subscribe(() => {
      setActiveShoe(shoeLockerStore.getSelectedShoe());
    });
  }, []);

  const trimmedName = (userName || '').trim();
  const isPlaceholder = [
    'guest',
    'athlete',
    'altcrew athlete',
    'host',
    'host captain',
    'user',
  ].includes(trimmedName.toLowerCase());
  const displayName =
    trimmedName && !isPlaceholder
      ? trimmedName === trimmedName.toUpperCase()
        ? trimmedName
            .split(/\s+/)
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
            .join(' ')
        : trimmedName.charAt(0).toUpperCase() + trimmedName.slice(1)
      : 'Guest';
  const displayPhone = userPhone && userPhone.trim() ? userPhone : 'No phone number added';
  const topInterests = useMemo(
    () => (user?.activityInterests || []).slice(0, 3),
    [user?.activityInterests]
  );

  const flashAlbums = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ ticket: Ticket; isLocked: boolean; remainingLabel: string }> = [];
    for (const t of tickets || []) {
      const checkedInAtRaw = (t as any).checkedInAt;
      const isCheckedIn = t.status === ('checked_in' as any) || Boolean(checkedInAtRaw);
      if (!isCheckedIn || !t.eventId || seen.has(t.eventId)) continue;
      seen.add(t.eventId);
      const checkedInAtMs = checkedInAtRaw ? new Date(checkedInAtRaw).getTime() : NaN;
      const msLeft = Number.isNaN(checkedInAtMs)
        ? 24 * 60 * 60 * 1000
        : checkedInAtMs + 24 * 60 * 60 * 1000 - Date.now();
      const isLocked = msLeft <= 0;
      const hrsLeft = Math.max(0, Math.floor(msLeft / (60 * 60 * 1000)));
      const minsLeft = Math.max(0, Math.floor((msLeft % (60 * 60 * 1000)) / (60 * 1000)));
      list.push({
        ticket: t,
        isLocked,
        remainingLabel: isLocked ? 'Locked' : `${hrsLeft}h ${minsLeft}m left`,
      });
    }
    return list;
  }, [tickets]);

  const liveAlbumsCount = flashAlbums.filter((a) => !a.isLocked).length;
  const lockedAlbumsCount = flashAlbums.filter((a) => a.isLocked).length;
  const flashAlbumsSubtitle =
    flashAlbums.length === 0
      ? 'Check in to unlock for 24 hours'
      : [
          liveAlbumsCount > 0 ? `${liveAlbumsCount} live` : '',
          lockedAlbumsCount > 0 ? `${lockedAlbumsCount} locked` : '',
        ]
          .filter(Boolean)
          .join(' · ');

  const handleLogoutPress = () => {
    if (onOpenLogout) {
      onOpenLogout();
    } else {
      setLogoutModalVisible(true);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Hanging Lanyard Strap behind top center */}
      <View style={styles.lanyardStrap} pointerEvents="none" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top, 12) + 8 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header */}
        <View style={styles.topHeader}>
          <Text style={styles.pageTitle}>You</Text>
          <TouchableOpacity
            style={styles.editProfilePill}
            onPress={onEditProfile}
            activeOpacity={0.85}
          >
            <Ionicons name="pencil-outline" size={14} color="#0A0A0B" />
            <Text style={styles.editProfileText}>Edit profile</Text>
          </TouchableOpacity>
        </View>

        {/* Hanging Member Lanyard Pass Card */}
        <View style={styles.passCard}>
          <View style={styles.slotCutout} />

          <View style={styles.passBrandRow}>
            <AltCrewLogo size={20} textColor="#0A0A0B" showText />
            <Text style={styles.guestLabel}>Guest</Text>
          </View>

          <View style={styles.identityRow}>
            <TouchableOpacity onPress={onEditProfile} activeOpacity={0.84}>
              {resolveMediaUrl(avatarUrl) && !avatarLoadError ? (
                <Image
                  source={{ uri: resolveMediaUrl(avatarUrl)! }}
                  style={styles.avatarImg}
                  resizeMode="cover"
                  onError={() => setAvatarLoadError(true)}
                />
              ) : (
                <View style={[styles.avatarImg, styles.avatarPlaceholder]}>
                  {displayName !== 'Guest' ? (
                    <Text style={styles.avatarInitialText}>
                      {displayName.charAt(0).toUpperCase()}
                    </Text>
                  ) : (
                    <Ionicons name="person-outline" size={26} color="#FFFFFF" />
                  )}
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.identityInfo}>
              <Text style={styles.userNameText} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.userPhoneText} numberOfLines={1}>
                {displayPhone}
              </Text>
              {topInterests.length > 0 && (
                <View style={styles.interestRow}>
                  {topInterests.map((interest) => (
                    <View key={interest} style={styles.interestPill}>
                      <Text style={styles.interestText} numberOfLines={1}>
                        {interest}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>

          {/* Integrated 3-Column Stats Strip */}
          <View style={styles.statsStrip}>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{eventsDoneCount}</Text>
              <Text style={styles.statLabel}>Events done</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{crewsCount}</Text>
              <Text style={styles.statLabel}>Crews</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{kmLogged}</Text>
              <Text style={styles.statLabel}>km logged</Text>
            </View>
          </View>
        </View>

        {/* Shoe Locker Card */}
        <TouchableOpacity
          style={styles.shoeLockerCard}
          onPress={onOpenShoeLocker}
          activeOpacity={0.85}
        >
          <View style={styles.shoeWhiteCircle}>
            {activeShoe?.photoUrl ? (
              <Image
                source={{ uri: resolveMediaUrl(activeShoe.photoUrl) || activeShoe.photoUrl }}
                style={styles.shoePhotoThumb}
              />
            ) : (
              <Ionicons name="footsteps-outline" size={20} color="#0A0A0B" />
            )}
          </View>
          <View style={styles.shoeTextCol}>
            <Text style={styles.shoeTitle}>Shoe locker</Text>
            <Text style={styles.shoeSubtitle} numberOfLines={2}>
              {activeShoe
                ? `${activeShoe.name} · ${activeShoe.currentKm} km`
                : 'For runners. Know when a pair is worn out.'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.shoeCameraBtn}
            onPress={(e) => {
              e?.stopPropagation?.();
              promptShoePhotoSource((photoDataUrl) => {
                if (activeShoe?.id) {
                  shoeLockerStore.updatePhoto(activeShoe.id, photoDataUrl);
                } else {
                  shoeLockerStore.setPendingPhotoUrl(photoDataUrl);
                  onNavigateBoard9Screen?.('72_add_pair');
                }
              });
            }}
            activeOpacity={0.8}
            accessibilityLabel="Add shoe photo"
          >
            <Ionicons name="camera-outline" size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <Ionicons name="chevron-forward" size={17} color="#8E929B" />
        </TouchableOpacity>

        {/* Grouped Settings Menu Card */}
        <View style={styles.menuCard}>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => onNavigateBoard9Screen?.('19_membership')}
            activeOpacity={0.78}
          >
            <View style={styles.iconBadge}>
              <Ionicons name="star-outline" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuTitle}>{membershipTitle}</Text>
              <Text style={styles.menuSub}>{membershipSubtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#8E929B" />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => setAlbumsModalVisible(true)}
            activeOpacity={0.78}
          >
            <View style={styles.iconBadge}>
              <Ionicons
                name={
                  flashAlbums.length > 0 && liveAlbumsCount === 0
                    ? 'lock-closed-outline'
                    : 'images-outline'
                }
                size={18}
                color="#FFFFFF"
              />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuTitle}>Flash albums</Text>
              <Text style={styles.menuSub}>{flashAlbumsSubtitle}</Text>
            </View>
            <Ionicons
              name={
                flashAlbums.length > 0 && liveAlbumsCount === 0
                  ? 'lock-closed-outline'
                  : 'chevron-forward'
              }
              size={17}
              color="#8E929B"
            />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={onOpenSaved}
            activeOpacity={0.78}
          >
            <View style={styles.iconBadge}>
              <Ionicons name="bookmark-outline" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuTitle}>Saved events</Text>
            </View>
            {savedEventIds.length > 0 && (
              <View style={styles.countCirclePill}>
                <Text style={styles.countCircleText}>{savedEventIds.length}</Text>
              </View>
            )}
            <Ionicons name="chevron-forward" size={17} color="#8E929B" />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={onOpenNotifications}
            activeOpacity={0.78}
          >
            <View style={styles.iconBadge}>
              <Ionicons name="notifications-outline" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuTitle}>Notifications</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#8E929B" />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => {
              if (onOpenWallet) onOpenWallet();
              else onNavigateBoard9Screen?.('wallet');
            }}
            activeOpacity={0.78}
          >
            <View style={styles.iconBadge}>
              <Ionicons name="wallet-outline" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuTitle}>Wallet</Text>
              <Text style={styles.menuSub}>Your saved event passes</Text>
            </View>
            {(tickets || []).filter((t) => (t.status as string) !== 'cancelled' && t.status !== 'past').length > 0 && (
              <View style={styles.countCirclePill}>
                <Text style={styles.countCircleText}>
                  {(tickets || []).filter((t) => (t.status as string) !== 'cancelled' && t.status !== 'past').length}
                </Text>
              </View>
            )}
            <Ionicons name="chevron-forward" size={17} color="#8E929B" />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => setModeSwitchVisible(true)}
            activeOpacity={0.78}
          >
            <View style={styles.iconBadge}>
              <Ionicons name="swap-horizontal-outline" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuTitle}>Host your own events</Text>
              <Text style={styles.menuSub}>Switch to host mode</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#8E929B" />
          </TouchableOpacity>

          <View style={styles.menuDivider} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={handleLogoutPress}
            activeOpacity={0.78}
          >
            <View style={[styles.iconBadge, styles.logoutBadge]}>
              <Ionicons name="log-out-outline" size={18} color="#F87171" />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={[styles.menuTitle, { color: '#F87171' }]}>Log out</Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Flash Albums Bottom Sheet */}
      <Modal
        visible={albumsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAlbumsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setAlbumsModalVisible(false)} />
          <View style={styles.albumsSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.albumsHeader}>
              <Text style={styles.albumsHeading}>Flash albums</Text>
              <TouchableOpacity
                style={styles.sheetCloseBtn}
                onPress={() => setAlbumsModalVisible(false)}
                activeOpacity={0.8}
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <Text style={styles.albumsSub}>
              Albums stay open for 24 hours after check-in, then switch to lock mode.
            </Text>

            {flashAlbums.length === 0 ? (
              <View style={styles.emptyAlbumsBox}>
                <Ionicons name="lock-closed-outline" size={22} color="#8E929B" />
                <Text style={styles.emptyAlbumsText}>
                  No flash albums yet. Check in at an event to unlock its 24-hour album.
                </Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
                {flashAlbums.map(({ ticket, isLocked, remainingLabel }) => (
                  <TouchableOpacity
                    key={ticket.id}
                    style={styles.albumItemRow}
                    activeOpacity={0.82}
                    onPress={() => {
                      setAlbumsModalVisible(false);
                      onOpenFlashAlbum?.(ticket, isLocked);
                    }}
                  >
                    <View style={[styles.albumIconCircle, isLocked && styles.albumIconCircleLocked]}>
                      <Ionicons
                        name={isLocked ? 'lock-closed' : 'images-outline'}
                        size={18}
                        color={isLocked ? '#8E929B' : '#0A0A0B'}
                      />
                    </View>
                    <View style={styles.menuTextCol}>
                      <Text style={styles.menuTitle} numberOfLines={1}>
                        {ticket.eventTitle || 'Event album'}
                      </Text>
                      <Text style={styles.menuSub} numberOfLines={1}>
                        {ticket.eventDateDisplay || ticket.eventDate || 'Checked in'}
                      </Text>
                    </View>
                    <View style={[styles.albumStatusPill, isLocked && styles.albumStatusPillLocked]}>
                      {isLocked ? (
                        <Ionicons name="lock-closed" size={11} color="#8E929B" />
                      ) : (
                        <View style={styles.liveDot} />
                      )}
                      <Text
                        style={[
                          styles.albumStatusText,
                          isLocked && styles.albumStatusTextLocked,
                        ]}
                      >
                        {remainingLabel}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Screen76LogoutSheet
        visible={logoutModalVisible}
        onClose={() => setLogoutModalVisible(false)}
        onConfirmLogout={() => {
          setLogoutModalVisible(false);
          if (onOpenLogout) {
            onOpenLogout();
          } else {
            onNavigateBoard9Screen?.('76_logout');
          }
        }}
      />

      <ModeSwitchConfirmSheet
        visible={modeSwitchVisible}
        targetMode="host"
        onConfirm={() => {
          setModeSwitchVisible(false);
          onNavigateBoard9Screen?.('host_welcome');
        }}
        onCancel={() => setModeSwitchVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  lanyardStrap: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: 28,
    height: 92,
    backgroundColor: '#191C22',
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 112,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  pageTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    color: '#FFFFFF',
  },
  editProfilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  editProfileText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#0A0A0B',
  },
  passCard: {
    backgroundColor: '#F5F4F0',
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 16,
    marginBottom: 14,
  },
  slotCutout: {
    alignSelf: 'center',
    width: 44,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#0A0A0B',
    marginBottom: 12,
  },
  passBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  guestLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#5F5E59',
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  avatarImg: {
    width: 68,
    height: 68,
    borderRadius: 20,
  },
  avatarPlaceholder: {
    backgroundColor: '#1E2129',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitialText: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 26,
    color: '#FFFFFF',
  },
  identityInfo: {
    flex: 1,
  },
  userNameText: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    lineHeight: 32,
    color: '#0A0A0B',
  },
  userPhoneText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: '#63625C',
    marginTop: 2,
  },
  interestRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  interestPill: {
    backgroundColor: '#E5E3DD',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  interestText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 11,
    color: '#2B2B27',
  },
  statsStrip: {
    flexDirection: 'row',
    backgroundColor: '#EAE8E2',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(10,10,11,0.1)',
  },
  statValue: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#0A0A0B',
  },
  statLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11,
    color: '#63625C',
    marginTop: 1,
  },
  shoeLockerCard: {
    backgroundColor: '#14161B',
    borderWidth: 1,
    borderColor: '#242730',
    borderRadius: 20,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  shoeWhiteCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  shoePhotoThumb: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  shoeCameraBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1E2129',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shoeTextCol: {
    flex: 1,
  },
  shoeTitle: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  shoeSubtitle: {
    color: '#8E929B',
    fontSize: 12,
    lineHeight: 16.5,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  menuCard: {
    backgroundColor: '#14161B',
    borderWidth: 1,
    borderColor: '#242730',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1E2129',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBadge: {
    backgroundColor: 'rgba(248, 113, 113, 0.12)',
  },
  menuTextCol: {
    flex: 1,
  },
  menuTitle: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  menuSub: {
    color: '#8E929B',
    fontSize: 12,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  countCirclePill: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  countCircleText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 11.5,
    color: '#0A0A0B',
  },
  menuDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginLeft: 62,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'flex-end',
  },
  albumsSheet: {
    backgroundColor: '#14161B',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: '#242730',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A3D47',
    alignSelf: 'center',
    marginBottom: 14,
  },
  albumsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  albumsHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
  },
  sheetCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#1E2129',
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumsSub: {
    fontSize: 12.5,
    color: '#8E929B',
    fontFamily: ONBOARDING_FONTS.regular,
    marginBottom: 14,
    lineHeight: 18,
  },
  emptyAlbumsBox: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 16,
    gap: 10,
  },
  emptyAlbumsText: {
    fontSize: 13,
    color: '#8E929B',
    fontFamily: ONBOARDING_FONTS.regular,
    textAlign: 'center',
    lineHeight: 19,
  },
  albumItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  albumIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumIconCircleLocked: {
    backgroundColor: '#1E2129',
    borderWidth: 1,
    borderColor: '#242730',
  },
  albumStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(110,231,183,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(110,231,183,0.35)',
  },
  albumStatusPillLocked: {
    backgroundColor: '#1E2129',
    borderColor: '#242730',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#6EE7B7',
  },
  albumStatusText: {
    fontSize: 11.5,
    color: '#6EE7B7',
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  albumStatusTextLocked: {
    color: '#8E929B',
  },
});
