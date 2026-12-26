import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG, StoneProgressHeader } from '../../features/tickets/BookingConfirmationViews';

export interface HostMembershipPerksScreenProps {
  crewName?: string;
  membershipName?: string;
  price?: number;
  initialPerks?: string[];
  onBack: () => void;
  onPublish: (membershipData: {
    membershipName: string;
    price: number;
    perks: string[];
  }) => void;
}

const PRESET_PERKS = [
  '20% off tickets',
  'Book 2 days early',
  'Free crew tee',
  'Members-only runs',
  'Coffee on us',
];

const getInitials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'AC';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

const formatCrewName = (raw: string): string => {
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

export const HostMembershipPerksScreen: React.FC<HostMembershipPerksScreenProps> = ({
  crewName = '',
  membershipName = '',
  price = 0,
  initialPerks = [],
  onBack,
  onPublish,
}) => {
  const [selectedPerks, setSelectedPerks] = useState<string[]>(initialPerks || []);

  const togglePerk = (perk: string) => {
    setSelectedPerks((prev) =>
      prev.includes(perk) ? prev.filter((p) => p !== perk) : [...prev, perk]
    );
  };

  const displayCrew = formatCrewName(crewName);
  const initials = getInitials(displayCrew);
  const displayMembership =
    membershipName && membershipName.trim() ? membershipName.trim() : 'Membership';
  const canPublish = selectedPerks.length > 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        <StoneProgressHeader step={3} totalSteps={3} onBack={onBack} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>What do members get?</Text>
          <Text style={styles.subtitle}>Pick at least one.</Text>

          {/* Perks Chips */}
          <View style={styles.chipsWrap}>
            {PRESET_PERKS.map((perk) => {
              const active = selectedPerks.includes(perk);
              return (
                <TouchableOpacity
                  key={perk}
                  onPress={() => togglePerk(perk)}
                  activeOpacity={0.84}
                  style={[styles.perkPill, active && styles.perkPillActive]}
                >
                  <Text style={[styles.perkText, active && styles.perkTextActive]}>
                    {perk}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Preview Section */}
          <Text style={styles.previewLabel}>The card members see</Text>

          <View style={styles.memberCard}>
            <View style={styles.cardTopRow}>
              <View style={styles.crewLeftRow}>
                <View style={styles.monogramCircle}>
                  <Text style={styles.monogramText}>{initials}</Text>
                </View>
                <Text style={styles.crewTitle}>{displayCrew}</Text>
              </View>
              <Text style={styles.membersTag}>Members</Text>
            </View>

            <Text style={styles.membershipTitle}>{displayMembership}</Text>
            <Text style={styles.priceLine}>₹{(price || 499).toLocaleString('en-IN')} a month</Text>

            <Text style={styles.perksLine} numberOfLines={2}>
              {selectedPerks.length > 0
                ? selectedPerks.join('. ')
                : 'Select at least one perk above'}
            </Text>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => {
              if (!canPublish) return;
              onPublish({
                membershipName: displayMembership,
                price: price || 499,
                perks: selectedPerks,
              });
            }}
            disabled={!canPublish}
            activeOpacity={0.88}
            style={[styles.blackPillBtn, !canPublish && styles.blackPillBtnDisabled]}
          >
            <Text style={[styles.blackPillText, !canPublish && styles.blackPillTextDisabled]}>
              Publish membership
            </Text>
          </TouchableOpacity>
        </View>
      </View>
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: '#111214',
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: '#6D6C67',
    marginTop: 6,
    marginBottom: 18,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  perkPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  perkPillActive: {
    backgroundColor: '#0F1012',
  },
  perkText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 13.5,
    color: '#111214',
  },
  perkTextActive: {
    fontFamily: ONBOARDING_FONTS.bold,
    color: '#FFFFFF',
  },
  previewLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
    marginTop: 24,
    marginBottom: 10,
  },
  memberCard: {
    backgroundColor: '#0F1012',
    borderRadius: 22,
    padding: 18,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  crewLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monogramCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#232428',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 10,
    color: '#FFFFFF',
  },
  crewTitle: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 13,
    color: '#FFFFFF',
  },
  membersTag: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#9A9994',
  },
  membershipTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    lineHeight: 32,
    color: '#FFFFFF',
    marginTop: 16,
  },
  priceLine: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: '#FFFFFF',
    marginTop: 4,
  },
  perksLine: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#9A9994',
    marginTop: 8,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
  },
  blackPillBtn: {
    height: 56,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillBtnDisabled: {
    backgroundColor: '#DCDAD2',
  },
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15.5,
    color: '#FFFFFF',
  },
  blackPillTextDisabled: {
    color: '#8E8D87',
  },
});
