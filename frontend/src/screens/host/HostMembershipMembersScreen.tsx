import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';

const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');
const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');
const HostWelcomeHero = require('../../../assets/host_welcome_hero.jpg');
const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');

export interface MembershipMemberItem {
  id: string;
  name: string;
  subtitle: string;
  avatar?: any;
}

export interface HostMembershipMembersScreenProps {
  membershipName?: string;
  monthlyNet?: number;
  leftThisMonth?: number;
  members?: MembershipMemberItem[];
  onBack: () => void;
  onMessageMembers?: () => void;
}

export const HostMembershipMembersScreen: React.FC<HostMembershipMembersScreenProps> = ({
  membershipName = 'Membership',
  monthlyNet = 0,
  leftThisMonth = 0,
  members = [],
  onBack,
  onMessageMembers,
}) => {
  const [query, setQuery] = useState('');

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) => m.name.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q)
    );
  }, [members, query]);

  const totalMembersDisplay = members.length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.82}
            style={styles.backCircleBtn}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color="#111214" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {membershipName || 'Membership'}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 3 KPI Cards */}
          <View style={styles.kpiRow}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiNum}>{totalMembersDisplay}</Text>
              <Text style={styles.kpiLabel}>Members</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiNum}>₹{monthlyNet.toLocaleString('en-IN')}</Text>
              <Text style={styles.kpiLabel}>A month to you</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiNum}>{leftThisMonth}</Text>
              <Text style={styles.kpiLabel}>Left this month</Text>
            </View>
          </View>

          {/* Search Pill */}
          <View style={styles.searchPill}>
            <Ionicons name="search" size={17} color="#7A7974" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search members"
              placeholderTextColor="#9A9994"
              returnKeyType="search"
            />
          </View>

          {/* White Member List Card */}
          <View style={styles.listCard}>
            {filteredMembers.length > 0 ? (
              filteredMembers.map((member, idx) => (
                <React.Fragment key={member.id}>
                  {idx > 0 && <View style={styles.divider} />}
                  <TouchableOpacity
                    onPress={() => Alert.alert(member.name, member.subtitle)}
                    activeOpacity={0.82}
                    style={styles.memberRow}
                  >
                    <Image
                      source={member.avatar || WelcomeCollageImg}
                      style={styles.avatarImg}
                      resizeMode="cover"
                    />
                    <View style={styles.memberCopy}>
                      <Text style={styles.memberName}>{member.name}</Text>
                      <Text style={styles.memberSub}>{member.subtitle}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#8E8D87" />
                  </TouchableOpacity>
                </React.Fragment>
              ))
            ) : (
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>No matching members found.</Text>
              </View>
            )}
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => {
              if (onMessageMembers) onMessageMembers();
              else onBack();
            }}
            activeOpacity={0.88}
            style={styles.whitePillBtn}
          >
            <Ionicons name="megaphone-outline" size={17} color="#111214" />
            <Text style={styles.whitePillText}>Message members</Text>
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
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 8,
  },
  backCircleBtn: {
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
    maxWidth: '65%',
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  kpiNum: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    lineHeight: 26,
    color: '#111214',
  },
  kpiLabel: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: '#7A7974',
    marginTop: 2,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 48,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    color: '#111214',
    padding: 0,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 16,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  avatarImg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  memberCopy: {
    flex: 1,
    paddingRight: 8,
  },
  memberName: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
  },
  memberSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#ECEBE6',
  },
  emptyWrap: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    color: '#7A7974',
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
  },
  whitePillBtn: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  whitePillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#111214',
  },
});
