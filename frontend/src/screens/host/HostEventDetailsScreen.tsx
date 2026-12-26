import React from 'react';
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
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostPillButton } from './HostUI';
import { EventBuilderHeader } from './EventBuilderHeader';

const Poster2 = require('../../../assets/discover_poster_2.jpg');

export interface HostEventDetailsScreenProps {
  eventName?: string;
  onBack: () => void;
  onExitBuilder?: () => void;
  onDeleteDraft?: () => void;
  onNext: () => void;
  onDirectPublish?: () => void;
  hasWaiver?: boolean;
  hasPaceGroups?: boolean;
  paceGroupCount?: number;
  paceSubtitle?: string;
  hasSchedule?: boolean;
  scheduleCount?: number;
  scheduleSubtitle?: string;
  hasRefunds?: boolean;
  refundSummary?: string;
  hasQuestions?: boolean;
  questionsCount?: number;
  questionsSubtitle?: string;
  hasCoHost?: boolean;
  coHostSummary?: string;
  hasSponsors?: boolean;
  sponsorsCount?: number;
  sponsorsSubtitle?: string;
  onOpenWaiver?: () => void;
  onOpenPaceGroups?: () => void;
  onOpenSchedule?: () => void;
  onOpenRefunds?: () => void;
  onOpenQuestions?: () => void;
  onOpenCoHost?: () => void;
  onOpenSponsors?: () => void;
}

interface DetailRowItem {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  saved: boolean;
  onPress?: () => void;
}

export const HostEventDetailsScreen: React.FC<HostEventDetailsScreenProps> = ({
  eventName,
  onBack,
  onExitBuilder,
  onDeleteDraft,
  onNext,
  hasWaiver = false,
  hasPaceGroups = false,
  paceGroupCount,
  paceSubtitle,
  hasSchedule = false,
  scheduleCount,
  scheduleSubtitle,
  hasRefunds = false,
  refundSummary,
  hasQuestions = false,
  questionsCount,
  questionsSubtitle,
  hasCoHost = false,
  coHostSummary,
  hasSponsors = false,
  sponsorsCount,
  sponsorsSubtitle,
  onOpenWaiver,
  onOpenPaceGroups,
  onOpenSchedule,
  onOpenRefunds,
  onOpenQuestions,
  onOpenCoHost,
  onOpenSponsors,
}) => {
  const effectivePaceCount = paceGroupCount ?? (hasPaceGroups ? 1 : 0);
  const effectiveScheduleCount = scheduleCount ?? (hasSchedule ? 1 : 0);
  const effectiveQuestionsCount = questionsCount ?? (hasQuestions ? 1 : 0);
  const effectiveSponsorsCount = sponsorsCount ?? (hasSponsors ? 1 : 0);

  const askAndTellRows: DetailRowItem[] = [
    {
      id: 'questions',
      icon: 'help-circle-outline',
      title: 'Questions for guests',
      subtitle: questionsSubtitle || 'Ask while booking',
      saved: effectiveQuestionsCount > 0,
      onPress: onOpenQuestions,
    },
    {
      id: 'schedule',
      icon: 'time-outline',
      title: 'Plan for the day',
      subtitle: scheduleSubtitle || 'Schedule and timeline',
      saved: effectiveScheduleCount > 0,
      onPress: onOpenSchedule,
    },
    {
      id: 'pace',
      icon: 'layers-outline',
      title: 'Levels and pace groups',
      subtitle: paceSubtitle || 'Group people by experience',
      saved: effectivePaceCount > 0,
      onPress: onOpenPaceGroups,
    },
  ];

  const rulesTeamRows: DetailRowItem[] = [
    {
      id: 'waiver',
      icon: 'document-text-outline',
      title: 'Waiver / safety form',
      subtitle: 'People sign before they join',
      saved: hasWaiver,
      onPress: onOpenWaiver,
    },
    {
      id: 'refunds',
      icon: 'card-outline',
      title: 'Refund policy',
      subtitle: refundSummary || 'Full refund till the day before',
      saved: hasRefunds,
      onPress: onOpenRefunds,
    },
    {
      id: 'cohost',
      icon: 'person-outline',
      title: 'Co-hosts',
      subtitle: coHostSummary || 'Help on the day',
      saved: hasCoHost,
      onPress: onOpenCoHost,
    },
    {
      id: 'sponsors',
      icon: 'star-outline',
      title: 'Sponsors',
      subtitle: sponsorsSubtitle || 'Logos on the event page',
      saved: effectiveSponsorsCount > 0,
      onPress: onOpenSponsors,
    },
  ];

  const renderGroup = (rows: DetailRowItem[]) => (
    <View style={styles.groupCard}>
      {rows.map((row, idx) => (
        <React.Fragment key={row.id}>
          {idx > 0 && <View style={styles.divider} />}
          <TouchableOpacity
            onPress={() => {
              if (row.onPress) row.onPress();
              else Alert.alert(row.title, `${row.title} configuration`);
            }}
            activeOpacity={0.82}
            style={styles.detailRow}
          >
            <View style={styles.iconCircle}>
              <Ionicons name={row.icon} size={18} color={HOST_COLORS.paper} />
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>{row.title}</Text>
              <Text style={styles.rowSub} numberOfLines={1}>
                {row.subtitle}
              </Text>
            </View>
            <View style={styles.rowRight}>
              {row.saved ? (
                <View style={styles.savedBadge}>
                  <Text style={styles.savedBadgeText}>Saved</Text>
                </View>
              ) : (
                <Ionicons name="chevron-forward" size={16} color={HOST_COLORS.greyDim} />
              )}
            </View>
          </TouchableOpacity>
        </React.Fragment>
      ))}
    </View>
  );

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <EventBuilderHeader
          currentStep={6}
          totalSteps={8}
          onBack={onBack}
          onExitBuilder={onExitBuilder}
          onDeleteDraft={onDeleteDraft}
          eventName={eventName}
        />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Top summary row with mini poster */}
          <View style={styles.summaryRow}>
            <Image source={Poster2} style={styles.miniPoster} resizeMode="cover" />
            <View style={{ flex: 1 }}>
              <Text style={styles.heading}>Event details</Text>
              <Text style={styles.subtitle}>Add what helps. You can skip the rest.</Text>
            </View>
          </View>

          <Text style={styles.groupLabel}>Ask and tell</Text>
          {renderGroup(askAndTellRows)}

          <Text style={[styles.groupLabel, { marginTop: 20 }]}>Rules &amp; team</Text>
          {renderGroup(rulesTeamRows)}
        </ScrollView>

        <View style={styles.bottomBar}>
          <HostPillButton label="See your event page" variant="paper" onPress={onNext} />
        </View>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 24,
  },
  miniPoster: {
    width: 58,
    height: 70,
    borderRadius: 14,
    backgroundColor: HOST_COLORS.card,
  },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: HOST_COLORS.paper,
  },
  subtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: HOST_COLORS.grey,
    marginTop: 4,
  },
  groupLabel: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 13,
    color: HOST_COLORS.grey,
    marginBottom: 10,
  },
  groupCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 20,
    paddingHorizontal: 14,
  },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#262629',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowCopy: { flex: 1, paddingRight: 8 },
  rowTitle: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  rowSub: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 2 },
  rowRight: { alignItems: 'center', justifyContent: 'center' },
  savedBadge: {
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  savedBadgeText: { fontFamily: HOST_FONTS.bold, fontSize: 11.5, color: HOST_COLORS.black },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.10)' },
  bottomBar: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 22 },
});
