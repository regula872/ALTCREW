import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { STONE_BG } from '../tickets/BookingConfirmationViews';
import { storage } from '../../services/storage';
import { communityService } from '../../services/communityService';

interface Screen19MembershipProps {
  onBack: () => void;
  onJoinSuccess: () => void;
  initialView?: 'join' | 'manage';
  communityId?: string;
  crewName?: string;
  membershipName?: string;
  monthlyPrice?: number;
  savedSoFarAmount?: number;
  savedSoFarTickets?: number;
}

const MEMBERSHIP_PAY_METHODS = ['UPI', 'Debit / Credit Card'];
const MEMBERSHIP_STORAGE_KEY = '@altcrew_active_memberships_map';

export const Screen19Membership: React.FC<Screen19MembershipProps> = ({
  onBack,
  onJoinSuccess,
  initialView,
  communityId = 'default',
  crewName = 'Your Crew',
  membershipName = 'Crew Membership',
  monthlyPrice = 0,
  savedSoFarAmount = 0,
  savedSoFarTickets = 0,
}) => {
  const [viewMode, setViewMode] = useState<'join' | 'manage'>(initialView ?? 'join');
  const [payIdx, setPayIdx] = useState(0);

  React.useEffect(() => {
    let mounted = true;
    if (communityId && communityId !== 'default') {
      communityService.getMyMembership(communityId).then((res) => {
        if (mounted && res?.active && !initialView) {
          setViewMode('manage');
        }
      }).catch(() => {});
    }
    if (!initialView) {
      storage.getItem<Record<string, boolean>>(MEMBERSHIP_STORAGE_KEY, {}).then((map) => {
        if (mounted && map && map[communityId]) {
          setViewMode('manage');
        }
      }).catch(() => {});
    }
    return () => { mounted = false; };
  }, [communityId, initialView]);

  const initials =
    crewName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'AC';

  const priceStr = monthlyPrice > 0 ? `₹${monthlyPrice} a month` : 'Free';

  const handleJoin = async () => {
    setViewMode('manage');
    try {
      const map = await storage.getItem<Record<string, boolean>>(MEMBERSHIP_STORAGE_KEY, {});
      await storage.setItem(MEMBERSHIP_STORAGE_KEY, { ...map, [communityId]: true });
      if (communityId && communityId !== 'default') {
        await communityService
          .subscribeMembership(communityId, MEMBERSHIP_PAY_METHODS[payIdx])
          .catch(() => communityService.toggleJoinCommunity(communityId).catch(() => {}));
      }
    } catch {}
  };

  const handleChangePayment = () => {
    setPayIdx((prev) => (prev + 1) % MEMBERSHIP_PAY_METHODS.length);
  };

  const handleCancelMembership = () => {
    Alert.alert(
      'Cancel membership',
      `Cancel ${membershipName}? You keep your perks until the end of your current billing period.`,
      [
        { text: `Keep ${membershipName}`, style: 'cancel' },
        {
          text: 'Cancel membership',
          style: 'destructive',
          onPress: async () => {
            setViewMode('join');
            try {
              const map = await storage.getItem<Record<string, boolean>>(MEMBERSHIP_STORAGE_KEY, {});
              const next = { ...map };
              delete next[communityId];
              await storage.setItem(MEMBERSHIP_STORAGE_KEY, next);
              if (communityId && communityId !== 'default') {
                await communityService.cancelMembership(communityId).catch(() => {});
              }
            } catch {}
            onJoinSuccess();
          },
        },
      ]
    );
  };

  // -------------------------------------------------------------------------
  // Screen 57: Your membership (Dark #090A0D)
  // -------------------------------------------------------------------------
  if (viewMode === 'manage') {
    return (
      <View style={styles.darkRoot}>
        <StatusBar barStyle="light-content" />

        <View style={styles.topHeader}>
          <TouchableOpacity style={styles.darkCircleBtn} onPress={onBack} activeOpacity={0.8}>
            <Ionicons name="chevron-back" size={18} color={ONBOARDING_COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.darkHeaderTitle}>Membership</Text>
          <View style={styles.topSpacer} />
        </View>

        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Active Membership Card */}
          <View style={styles.darkMembershipCard}>
            <View style={styles.memberTopRow}>
              <View style={styles.memberCrewCluster}>
                <View style={styles.crewMonogramWhite}>
                  <Text style={styles.crewMonogramText}>{initials}</Text>
                </View>
                <Text style={styles.memberCrewName}>{crewName}</Text>
              </View>
              <Text style={styles.memberSinceText}>Active</Text>
            </View>

            <Text style={styles.memberHeroTitle}>{membershipName}</Text>

            <View style={styles.memberFooterRow}>
              <View style={styles.memberPerksCol}>
                <Text style={styles.memberSubDetail}>Member discounts</Text>
                <Text style={styles.memberSubDetail}>Early booking access</Text>
              </View>
              <View style={styles.memberPriceCol}>
                <Text style={styles.memberPriceHighlight}>{priceStr}</Text>
                <Text style={styles.memberSubDetail}>Auto-renews monthly</Text>
              </View>
            </View>
          </View>

          {/* Payment & Savings Details Card */}
          <View style={styles.darkDetailsCard}>
            <View style={styles.darkDetailRow}>
              <Ionicons
                name="wallet-outline"
                size={19}
                color={ONBOARDING_COLORS.textPrimary}
              />
              <View style={styles.darkDetailMid}>
                <Text style={styles.darkDetailTitle}>Payment</Text>
                <Text style={styles.darkDetailSub}>{MEMBERSHIP_PAY_METHODS[payIdx]}</Text>
              </View>
              <TouchableOpacity onPress={handleChangePayment} activeOpacity={0.75}>
                <Text style={styles.changeUnderlineText}>Change</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.darkDivider} />

            <View style={styles.darkDetailRow}>
              <Ionicons
                name="ticket-outline"
                size={19}
                color={ONBOARDING_COLORS.textPrimary}
              />
              <View style={styles.darkDetailMid}>
                <Text style={styles.darkDetailTitle}>Saved so far</Text>
                <Text style={styles.darkDetailSub}>
                  ₹{savedSoFarAmount} on {savedSoFarTickets}{' '}
                  {savedSoFarTickets === 1 ? 'ticket' : 'tickets'}
                </Text>
              </View>
            </View>
          </View>

          <Text style={styles.darkFootnote}>
            Cancel anytime and keep your perks until the end of your current month.
          </Text>
        </ScrollView>

        <View style={styles.bottomActions}>
          <TouchableOpacity
            style={styles.cancelMembershipBtn}
            onPress={handleCancelMembership}
            activeOpacity={0.85}
          >
            <Text style={styles.cancelMembershipText}>Cancel membership</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // -------------------------------------------------------------------------
  // Screen 56: Join Stride Plus (Stone #F1F0EB)
  // -------------------------------------------------------------------------
  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topHeader}>
        <TouchableOpacity style={styles.whiteCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color="#111214" />
        </TouchableOpacity>
        <Text style={styles.topCrewTitle}>{crewName}</Text>
        <View style={styles.topSpacer} />
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.heading}>Join {membershipName}</Text>
        <Text style={styles.subtitle}>
          {crewName}&apos;s membership for regulars. Cancel anytime from your profile.
        </Text>

        {/* Benefits Card */}
        <View style={styles.whiteCard}>
          <View style={styles.benefitRow}>
            <Ionicons name="ticket-outline" size={20} color="#111214" />
            <View style={styles.flexOne}>
              <Text style={styles.benefitTitle}>Member ticket discounts</Text>
              <Text style={styles.benefitSub}>Save automatically on crew events</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.benefitRow}>
            <Ionicons name="time-outline" size={20} color="#111214" />
            <View style={styles.flexOne}>
              <Text style={styles.benefitTitle}>Book early before public spots open</Text>
              <Text style={styles.benefitSub}>Priority access for regular sessions</Text>
            </View>
          </View>
        </View>

        {/* Price Summary Card */}
        <View style={styles.priceCard}>
          <View style={styles.priceRow}>
            <Text style={styles.priceKey}>Price</Text>
            <Text style={styles.priceVal}>{priceStr}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceKey}>First charge</Text>
            <Text style={styles.priceVal}>Today</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceKey}>Goes to</Text>
            <Text style={styles.priceVal}>{crewName}</Text>
          </View>
        </View>

        <Text style={styles.footnote}>Regular members save most on weekly sessions.</Text>
      </ScrollView>

      <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.blackPillBtn} onPress={handleJoin} activeOpacity={0.88}>
          <Ionicons name="lock-closed-outline" size={16} color="#FFFFFF" />
          <Text style={styles.blackPillText}>
            {monthlyPrice > 0 ? `Join for ${priceStr}` : 'Join membership'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.underlineWrap} onPress={onBack} activeOpacity={0.75}>
          <Text style={styles.underlineText}>Not now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  darkRoot: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
  },
  whiteCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: ONBOARDING_COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCrewTitle: {
    fontSize: 14,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  darkHeaderTitle: {
    fontSize: 15,
    color: ONBOARDING_COLORS.textPrimary,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  topSpacer: {
    width: 36,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
  },

  // Screen 57: Your membership styles
  darkMembershipCard: {
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    padding: 18,
    marginBottom: 14,
  },
  memberTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  memberCrewCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  crewMonogramWhite: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crewMonogramText: {
    color: '#111214',
    fontSize: 11.5,
    fontFamily: ONBOARDING_FONTS.extrabold,
  },
  memberCrewName: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  memberSinceText: {
    color: ONBOARDING_COLORS.textSecondary,
    fontSize: 11.5,
    fontFamily: ONBOARDING_FONTS.regular,
  },
  memberHeroTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 30,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 14,
  },
  memberFooterRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  memberPerksCol: {
    gap: 2,
  },
  memberPriceCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  memberPriceHighlight: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  memberSubDetail: {
    color: ONBOARDING_COLORS.textSecondary,
    fontSize: 12.5,
    fontFamily: ONBOARDING_FONTS.regular,
  },
  darkDetailsCard: {
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginBottom: 14,
  },
  darkDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  darkDetailMid: {
    flex: 1,
    marginHorizontal: 12,
  },
  darkDetailTitle: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 14,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  darkDetailSub: {
    color: ONBOARDING_COLORS.textSecondary,
    fontSize: 12.5,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  changeUnderlineText: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 13,
    fontFamily: ONBOARDING_FONTS.bold,
    textDecorationLine: 'underline',
  },
  darkDivider: {
    height: 1,
    backgroundColor: '#22242C',
  },
  darkFootnote: {
    color: ONBOARDING_COLORS.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
    fontFamily: ONBOARDING_FONTS.regular,
  },
  cancelMembershipBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#111215',
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelMembershipText: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 14.5,
    fontFamily: ONBOARDING_FONTS.bold,
  },

  // Screen 56: Join Stride Plus styles
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 30,
    color: '#111214',
    lineHeight: 35,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 6,
    marginBottom: 18,
  },
  whiteCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginBottom: 12,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  benefitTitle: {
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  benefitSub: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#EFEFEA',
  },
  priceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    gap: 11,
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceKey: {
    fontSize: 13,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  priceVal: {
    fontSize: 13,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  footnote: {
    fontSize: 12,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  bottomActions: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    gap: 12,
  },
  blackPillBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#111214',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  blackPillText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  underlineWrap: {
    alignSelf: 'center',
  },
  underlineText: {
    color: '#111214',
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.semibold,
    textDecorationLine: 'underline',
  },
});
