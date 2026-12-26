import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ImageSourcePropType,
  Switch,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent } from '../../types';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { resolveEventCoverSource } from '../../services/apiClient';
import { PaceBarsIcon } from '../discovery/EventDetailsModals';

export const STONE_BG = '#F1F0EB';
export const SHEET_STONE_BG = '#F3F2EE';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const DiscoverPoster3 = require('../../../assets/discover_poster_3.jpg');
const RunnerSunriseBg = require('../../../assets/runner_sunrise_bg.jpg');
const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');

export const resolveBookingPoster = (event?: Partial<AltEvent>): ImageSourcePropType => {
  return resolveEventCoverSource(
    event?.coverImage,
    RunnerSunriseBg,
    event?.coverPageSettings?.coverTheme
  );
};

export const formatSignerName = (fullName?: string): string => {
  const raw = (fullName || 'Attendee').trim();
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]} ${parts[1].charAt(0).toUpperCase()}.`;
  }
  return raw;
};

export const paceIndexFromLabel = (pace: string): number => {
  const lower = (pace || '').toLowerCase();
  if (lower.includes('easy') || lower.includes('new') || lower.includes('beginner')) return 0;
  if (lower.includes('fast') || lower.includes('regular') || lower.includes('advanced')) return 2;
  return 1;
};

export const StoneProgressHeader: React.FC<{
  step: number;
  totalSteps?: number;
  onBack: () => void;
}> = ({ step, totalSteps = 5, onBack }) => (
  <View style={styles.stoneHeaderRow}>
    <TouchableOpacity style={styles.stoneBackBtn} onPress={onBack} activeOpacity={0.8}>
      <Ionicons name="chevron-back" size={18} color="#111214" />
    </TouchableOpacity>
    <View style={styles.stoneProgressTrack}>
      {Array.from({ length: totalSteps }).map((_, idx) => (
        <View
          key={`seg-${idx}`}
          style={[
            styles.stoneProgressSegment,
            idx < step && styles.stoneProgressSegmentActive,
          ]}
        />
      ))}
    </View>
  </View>
);

export const SelectRadioCircle: React.FC<{
  selected: boolean;
  disabled?: boolean;
  onDarkCard?: boolean;
}> = ({ selected, disabled, onDarkCard }) => {
  if (selected) {
    return (
      <View style={styles.radioSelected}>
        <Ionicons name="checkmark" size={14} color="#111214" />
      </View>
    );
  }
  return (
    <View
      style={[
        styles.radioUnselected,
        disabled && styles.radioDisabled,
        onDarkCard && !disabled && { borderColor: '#6B707B' },
      ]}
    />
  );
};

// ---------------------------------------------------------------------------
// Screen 31: Shared Pick your pace content (used by Screen08 & Screen09)
// ---------------------------------------------------------------------------
export const PACE_OPTIONS = [
  { name: 'Easy', speed: 'Slower than 7:00 a km. Chatty pace.', going: 6, firstTimers: 3 },
  { name: 'Medium', speed: '6:00 to 7:00 a km', going: 8, firstTimers: 2 },
  { name: 'Fast', speed: 'Under 6:00 a km', going: 4, firstTimers: 1 },
] as const;

export const PickYourPaceContent: React.FC<{
  selectedPace: string;
  onSelectPace: (pace: string) => void;
}> = ({ selectedPace, onSelectPace }) => {
  const activePaceObj = PACE_OPTIONS.find((p) => p.name === selectedPace) || PACE_OPTIONS[1];

  return (
    <View>
      <Text style={styles.stoneHeadingShared}>Pick your pace</Text>
      <Text style={styles.stoneSubheadingShared}>
        Pick the speed you can chat at. Not sure? Go Easy. You can switch on the day.
      </Text>

      <View style={styles.paceStackShared}>
        {PACE_OPTIONS.map((pace, idx) => {
          const isSelected = selectedPace === pace.name;
          return (
            <TouchableOpacity
              key={pace.name}
              style={[styles.paceCardShared, isSelected && styles.paceCardSharedActive]}
              onPress={() => onSelectPace(pace.name)}
              activeOpacity={0.85}
            >
              <View style={styles.paceLeftGroupShared}>
                <PaceBarsIcon levelIndex={idx} inverted={isSelected} />
                <View style={styles.flexOne}>
                  <Text
                    style={[
                      styles.paceCardTitleShared,
                      isSelected && styles.paceCardTitleSharedActive,
                    ]}
                  >
                    {pace.name}
                  </Text>
                  <Text
                    style={[
                      styles.paceCardSubShared,
                      isSelected && styles.paceCardSubSharedActive,
                    ]}
                  >
                    {pace.speed}
                  </Text>
                </View>
              </View>

              <View style={styles.paceRightGroupShared}>
                <Text
                  style={[
                    styles.paceGoingShared,
                    isSelected && styles.paceCardSubSharedActive,
                  ]}
                >
                  {pace.going} going
                </Text>
                <SelectRadioCircle selected={isSelected} onDarkCard={isSelected} />
              </View>
            </TouchableOpacity>
          );
        })}

        <View style={styles.paceInfoNoteShared}>
          <Ionicons name="people-outline" size={18} color="#7A7A76" style={{ marginTop: 2 }} />
          <Text style={styles.paceInfoTextShared}>
            <Text style={styles.paceInfoBoldShared}>
              {activePaceObj.going} people run {activePaceObj.name}, {activePaceObj.firstTimers} for the first time.
            </Text>{' '}
            You'll see their names once you're in.
          </Text>
        </View>
      </View>
    </View>
  );
};

// ---------------------------------------------------------------------------
// Screen 38: Free event: save your spot
// ---------------------------------------------------------------------------
export const FreeEventSaveSpotView: React.FC<{
  event: AltEvent;
  posterSource: ImageSourcePropType;
  selectedLevel: string;
  onSelectLevel: (lvl: string) => void;
  waiverAgreed: boolean;
  onToggleWaiver: () => void;
  signerDisplayName: string;
  onClose: () => void;
  onConfirmFreeSpot: () => void;
  isSubmitting?: boolean;
}> = ({
  event,
  posterSource,
  selectedLevel,
  onSelectLevel,
  waiverAgreed,
  onToggleWaiver,
  signerDisplayName,
  onClose,
  onConfirmFreeSpot,
  isSubmitting,
}) => {
  const isYogaLike = (event?.activity || '').toLowerCase().includes('yoga');
  const levelOptions =
    event?.levels && event.levels.length >= 3
      ? event.levels.slice(0, 3).map((l, idx) => ({
          name: l.name.replace(/^(Easy|Medium|Fast)\s+pace$/i, '$1'),
          goingCount: idx === 0 ? 4 : idx === 1 ? 3 : 2,
        }))
      : isYogaLike
      ? [
          { name: 'New to yoga', goingCount: 4 },
          { name: 'Some practice', goingCount: 3 },
          { name: 'Regular', goingCount: 2 },
        ]
      : [
          { name: 'Easy', goingCount: 6 },
          { name: 'Medium', goingCount: 8 },
          { name: 'Fast', goingCount: 4 },
        ];

  return (
    <View style={styles.freeBackdropRoot}>
      <StatusBar barStyle="light-content" />

      {/* Dimmed background header & poster matching Screen 38 top */}
      <View style={styles.freeDimmedHero}>
        <View style={styles.freeDimmedTopBar}>
          <TouchableOpacity style={styles.darkCircleBtn} onPress={onClose} activeOpacity={0.8}>
            <Ionicons name="chevron-back" size={18} color="#9C9CA1" />
          </TouchableOpacity>
          <View style={styles.freeDimmedRightBtns}>
            <View style={styles.darkCircleBtn}>
              <Ionicons name="share-outline" size={17} color="#9C9CA1" />
            </View>
            <View style={styles.darkCircleBtn}>
              <Ionicons name="bookmark-outline" size={17} color="#9C9CA1" />
            </View>
          </View>
        </View>
        <View style={styles.freeDimmedPosterWrap}>
          <Image source={posterSource} style={styles.freeDimmedPoster} resizeMode="cover" />
          <View style={styles.freeDimScrim} />
        </View>
      </View>

      {/* Light Stone Bottom Sheet */}
      <View style={styles.freeSheetCard}>
        <View style={styles.dragHandle} />
        <View style={styles.freeSheetHeader}>
          <Text style={styles.freeSheetTitle}>Save your spot</Text>
          <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose} activeOpacity={0.8}>
            <Ionicons name="close" size={18} color="#111214" />
          </TouchableOpacity>
        </View>

        <View style={styles.freeEventMiniRow}>
          <Image source={posterSource} style={styles.freeMiniThumb} resizeMode="cover" />
          <View style={styles.freeMiniInfo}>
            <Text style={styles.freeMiniTitle} numberOfLines={1}>
              {event?.title || 'Yoga and mobility'}
            </Text>
            <Text style={styles.freeMiniMeta} numberOfLines={1}>
              {event?.dateDisplay || event?.date || 'Date TBA'}, {event?.time || 'Time TBA'}. Free
            </Text>
          </View>
        </View>

        <Text style={styles.freeLevelLabel}>Your level</Text>

        <View style={styles.freeLevelList}>
          {levelOptions.map((item, idx) => {
            const isSelected = selectedLevel.toLowerCase() === item.name.toLowerCase();
            return (
              <TouchableOpacity
                key={item.name}
                style={[styles.freeLevelCard, isSelected && styles.freeLevelCardActive]}
                onPress={() => onSelectLevel(item.name)}
                activeOpacity={0.85}
              >
                <View style={styles.freeLevelLeft}>
                  <PaceBarsIcon levelIndex={idx} inverted={isSelected} />
                  <Text
                    style={[
                      styles.freeLevelName,
                      isSelected && styles.freeLevelNameActive,
                    ]}
                  >
                    {item.name}
                  </Text>
                </View>
                <View style={styles.freeLevelRight}>
                  <Text
                    style={[
                      styles.freeLevelGoing,
                      isSelected && styles.freeLevelGoingActive,
                    ]}
                  >
                    {item.goingCount} going
                  </Text>
                  <SelectRadioCircle selected={isSelected} />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={styles.waiverCheckRow}
          onPress={onToggleWaiver}
          activeOpacity={0.8}
        >
          <View style={[styles.checkboxBox, waiverAgreed && styles.checkboxBoxChecked]}>
            {waiverAgreed && <Ionicons name="checkmark" size={13} color="#FFFFFF" />}
          </View>
          <Text style={styles.waiverCheckText}>
            I've read the crew's waiver and I agree. Signed as {signerDisplayName}.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.stonePrimaryBtn, (!waiverAgreed || isSubmitting) && { opacity: 0.5 }]}
          disabled={!waiverAgreed || isSubmitting}
          onPress={onConfirmFreeSpot}
          activeOpacity={0.88}
        >
          <Text style={styles.stonePrimaryBtnText}>
            {isSubmitting ? 'Saving your spot...' : 'Save my spot'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ---------------------------------------------------------------------------
// Screen 36: You're in
// ---------------------------------------------------------------------------
export const YoureInView: React.FC<{
  posterSource: ImageSourcePropType;
  paceLabel: string;
  paceCount: number;
  subtitleText?: string;
  onClose: () => void;
  onOpenPacePals: () => void;
  onViewTicket: () => void;
  onBackToDiscover: () => void;
}> = ({
  posterSource,
  paceLabel,
  paceCount,
  subtitleText = 'You are in. Your ticket is in the Tickets tab and works offline too.',
  onClose,
  onOpenPacePals,
  onViewTicket,
  onBackToDiscover,
}) => (
  <View style={styles.darkScreenRoot}>
    <StatusBar barStyle="light-content" />

    <View style={styles.youreInTopBar}>
      <TouchableOpacity style={styles.darkCircleBtn} onPress={onClose} activeOpacity={0.8}>
        <Ionicons name="close" size={18} color={ONBOARDING_COLORS.textPrimary} />
      </TouchableOpacity>
    </View>

    <ScrollView
      style={styles.flexOne}
      contentContainerStyle={styles.youreInScroll}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.darkDisplayTitle}>You're in</Text>
      <Text style={styles.darkSubtitle}>{subtitleText}</Text>

      <View style={styles.youreInPosterFrame}>
        <Image source={posterSource} style={styles.youreInPosterImg} resizeMode="cover" />
      </View>

      <TouchableOpacity style={styles.pacePalsEntryCard} onPress={onOpenPacePals} activeOpacity={0.85}>
        <View style={styles.avatarStack}>
          <Image source={WelcomeCollageImg} style={[styles.stackAvatar, { marginLeft: 0 }]} />
          <Image source={RunnerSunriseBg} style={styles.stackAvatar} />
          <Image source={DiscoverPoster1} style={styles.stackAvatar} />
        </View>
        <View style={styles.pacePalsEntryTextCol}>
          <Text style={styles.pacePalsEntryTitle}>Meet your pace pals</Text>
          <Text style={styles.pacePalsEntrySub}>
            {paceCount} people in {paceLabel}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={ONBOARDING_COLORS.textSecondary} />
      </TouchableOpacity>
    </ScrollView>

    <View style={styles.youreInBottomActions}>
      <TouchableOpacity style={styles.darkWhiteCtaBtn} onPress={onViewTicket} activeOpacity={0.88}>
        <Text style={styles.darkWhiteCtaText}>View ticket</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.backToDiscoverLink} onPress={onBackToDiscover} activeOpacity={0.75}>
        <Text style={styles.backToDiscoverText}>Back to Discover</Text>
      </TouchableOpacity>
    </View>
  </View>
);

// ---------------------------------------------------------------------------
// Screen 37: Pace pals
// ---------------------------------------------------------------------------
export const PacePalsView: React.FC<{
  eventTitle: string;
  paceLabel: string;
  meetingShortLabel: string;
  showMyName: boolean;
  onToggleShowMyName: (val: boolean) => void;
  onBack: () => void;
  onViewTicket: () => void;
  roster?: { name: string; meta: string; avatar?: any }[];
}> = ({
  eventTitle,
  paceLabel,
  meetingShortLabel,
  showMyName,
  onToggleShowMyName,
  onBack,
  onViewTicket,
  roster = [],
}) => {
  const paceIdx = paceIndexFromLabel(paceLabel);

  return (
    <View style={styles.darkScreenRoot}>
      <StatusBar barStyle="light-content" />

      <View style={styles.pacePalsTopBar}>
        <TouchableOpacity style={styles.darkCircleBtn} onPress={onBack} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color={ONBOARDING_COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.pacePalsNavTitle} numberOfLines={1}>
          {eventTitle}
        </Text>
        <View style={styles.topSpacer38} />
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.pacePalsScroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.paceChip}>
          <PaceBarsIcon levelIndex={paceIdx} inverted />
          <Text style={styles.paceChipText}>{paceLabel}</Text>
        </View>

        <Text style={styles.darkDisplayTitle}>Your pace pals</Text>
        <Text style={styles.darkSubtitle}>
          You won't be the only new face. Say hi at {meetingShortLabel}.
        </Text>

        {/* Show my name toggle card */}
        <View style={styles.darkToggleCard}>
          <Image source={WelcomeCollageImg} style={styles.palRowAvatar} />
          <View style={styles.palRowTextCol}>
            <Text style={styles.palRowTitle}>Show my name</Text>
            <Text style={styles.palRowSub}>Others going see your first name</Text>
          </View>
          <Switch
            value={showMyName}
            onValueChange={onToggleShowMyName}
            trackColor={{ false: '#262830', true: '#F2F2F2' }}
            thumbColor={showMyName ? '#090A0D' : '#8E929B'}
          />
        </View>

        {/* Roster Card */}
        <View style={styles.darkRosterCard}>
          {roster.length === 0 ? (
            <View style={styles.palRow}>
              <View style={styles.anonymousAvatarPlaceholder} />
              <View style={styles.palRowTextCol}>
                <Text style={styles.palRowTitle}>No other names shown yet</Text>
                <Text style={styles.palRowSub}>
                  Other attendees in {paceLabel} will appear here as they book
                </Text>
              </View>
            </View>
          ) : (
            roster.map((person, idx) => (
              <React.Fragment key={person.name}>
                <View style={styles.palRow}>
                  <Image
                    source={person.avatar || WelcomeCollageImg}
                    style={styles.palRowAvatar}
                  />
                  <View style={styles.palRowTextCol}>
                    <Text style={styles.palRowTitle}>{person.name}</Text>
                    <Text style={styles.palRowSub}>{person.meta}</Text>
                  </View>
                </View>
                {idx < roster.length - 1 && <View style={styles.palRowDivider} />}
              </React.Fragment>
            ))
          )}
        </View>

        <Text style={styles.pacePalsFootnote}>
          Only first names are shown. No phone numbers.
        </Text>
      </ScrollView>

      <View style={styles.pacePalsBottomBar}>
        <TouchableOpacity style={styles.darkWhiteCtaBtn} onPress={onViewTicket} activeOpacity={0.88}>
          <Text style={styles.darkWhiteCtaText}>View ticket</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  // Stone Header (Steps 1-5)
  stoneHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 12,
  },
  stoneBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stoneProgressTrack: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stoneProgressSegment: {
    flex: 1,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: '#D8D7D1',
  },
  stoneProgressSegmentActive: {
    backgroundColor: '#111214',
  },

  // Radio Circles
  radioSelected: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioUnselected: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#C5C4BE',
  },
  radioDisabled: {
    borderColor: '#E1E0DB',
  },

  // Checkboxes & Primary Stone CTA
  waiverCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    marginBottom: 18,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#111214',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    backgroundColor: '#111214',
  },
  waiverCheckText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: '#5C5C58',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  stonePrimaryBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stonePrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },

  // Screen 38: Free Event Save Spot
  freeBackdropRoot: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
    justifyContent: 'space-between',
  },
  freeDimmedHero: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    alignItems: 'center',
  },
  freeDimmedTopBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  freeDimmedRightBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  freeDimmedPosterWrap: {
    width: 196,
    height: 196,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  freeDimmedPoster: {
    width: '100%',
    height: '100%',
  },
  freeDimScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(9,10,13,0.45)',
  },
  freeSheetCard: {
    backgroundColor: SHEET_STONE_BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#B8B8B3',
    alignSelf: 'center',
    marginBottom: 14,
  },
  freeSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  freeSheetTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 25,
    color: '#111214',
  },
  sheetCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  freeEventMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
  },
  freeMiniThumb: {
    width: 46,
    height: 46,
    borderRadius: 10,
  },
  freeMiniInfo: {
    flex: 1,
  },
  freeMiniTitle: {
    fontSize: 15,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  freeMiniMeta: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  freeLevelLabel: {
    fontSize: 13.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    marginTop: 16,
    marginBottom: 10,
  },
  freeLevelList: {
    gap: 9,
  },
  freeLevelCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  freeLevelCardActive: {
    backgroundColor: '#111214',
  },
  freeLevelLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  freeLevelName: {
    fontSize: 14,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  freeLevelNameActive: {
    color: '#FFFFFF',
  },
  freeLevelRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  freeLevelGoing: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  freeLevelGoingActive: {
    color: '#9C9CA1',
  },

  // Screens 36 & 37 Dark Theme
  darkScreenRoot: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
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
  topSpacer38: {
    width: 38,
  },
  darkDisplayTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 6,
  },
  darkSubtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: ONBOARDING_COLORS.textSecondary,
    fontFamily: ONBOARDING_FONTS.regular,
    marginBottom: 18,
  },
  darkWhiteCtaBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkWhiteCtaText: {
    color: ONBOARDING_COLORS.pillWhiteText,
    fontSize: 15,
    fontFamily: ONBOARDING_FONTS.bold,
  },

  // Screen 36 You're In
  youreInTopBar: {
    alignItems: 'flex-end',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 6,
  },
  youreInScroll: {
    paddingHorizontal: 20,
    paddingBottom: 18,
  },
  youreInPosterFrame: {
    width: 242,
    height: 242,
    borderRadius: 18,
    overflow: 'hidden',
    alignSelf: 'center',
    backgroundColor: ONBOARDING_COLORS.surface,
    marginTop: 4,
  },
  youreInPosterImg: {
    width: '100%',
    height: '100%',
  },
  pacePalsEntryCard: {
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: ONBOARDING_COLORS.surface,
    marginLeft: -8,
  },
  pacePalsEntryTextCol: {
    flex: 1,
    marginLeft: 12,
  },
  pacePalsEntryTitle: {
    fontSize: 14,
    color: ONBOARDING_COLORS.textPrimary,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  pacePalsEntrySub: {
    fontSize: 12.5,
    color: ONBOARDING_COLORS.textSecondary,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 1,
  },
  youreInBottomActions: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 20,
  },
  backToDiscoverLink: {
    marginTop: 14,
    alignSelf: 'center',
  },
  backToDiscoverText: {
    color: ONBOARDING_COLORS.textPrimary,
    fontSize: 13.5,
    fontFamily: ONBOARDING_FONTS.semibold,
    textDecorationLine: 'underline',
  },

  // Screen 37 Pace Pals
  pacePalsTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  pacePalsNavTitle: {
    fontSize: 14.5,
    color: ONBOARDING_COLORS.textPrimary,
    fontFamily: ONBOARDING_FONTS.bold,
  },
  pacePalsScroll: {
    paddingHorizontal: 18,
    paddingBottom: 20,
  },
  paceChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: ONBOARDING_COLORS.surface,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    marginBottom: 14,
  },
  paceChipText: {
    fontSize: 12,
    color: ONBOARDING_COLORS.textPrimary,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  darkToggleCard: {
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  darkRosterCard: {
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  palRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  palRowAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  anonymousAvatarPlaceholder: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#262830',
  },
  palRowTextCol: {
    flex: 1,
    marginHorizontal: 12,
  },
  palRowTitle: {
    fontSize: 14,
    color: ONBOARDING_COLORS.textPrimary,
    fontFamily: ONBOARDING_FONTS.semibold,
  },
  palRowSub: {
    fontSize: 12,
    color: ONBOARDING_COLORS.textSecondary,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 1,
  },
  palRowDivider: {
    height: 1,
    backgroundColor: '#22242C',
  },
  pacePalsFootnote: {
    fontSize: 11.5,
    color: ONBOARDING_COLORS.textMuted,
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 12,
  },
  pacePalsBottomBar: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 20,
  },
  stoneHeadingShared: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#111214',
    lineHeight: 33,
  },
  stoneSubheadingShared: {
    fontSize: 13,
    lineHeight: 18,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 4,
    marginBottom: 18,
  },
  paceStackShared: {
    gap: 10,
  },
  paceCardShared: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  paceCardSharedActive: {
    backgroundColor: '#111214',
  },
  paceLeftGroupShared: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  paceRightGroupShared: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  paceCardTitleShared: {
    fontSize: 15,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  paceCardTitleSharedActive: {
    color: '#FFFFFF',
  },
  paceCardSubShared: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 2,
  },
  paceCardSubSharedActive: {
    color: '#9C9CA1',
  },
  paceGoingShared: {
    fontSize: 12.5,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  paceInfoNoteShared: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 4,
  },
  paceInfoTextShared: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
  },
  paceInfoBoldShared: {
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
});
