import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  Pressable,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostPillButton } from './HostUI';
import { EventBuilderHeader } from './EventBuilderHeader';

const WelcomeCollageImg = require('../../../assets/welcome_collage.jpg');

export interface HostEventNameScreenProps {
  initialName?: string;
  initialHost?: string;
  initialHostSelection?: string;
  userName?: string;
  crewMemberCount?: number;
  onBack: () => void;
  onExitBuilder?: () => void;
  onDeleteDraft?: () => void;
  onNext: (eventName: string, hostedBy: string) => void;
}

const getInitials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'AC';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

const guessCategory = (title: string): string => {
  const t = title.toLowerCase();
  if (/run|5k|10k|marathon|jog|pace/.test(t)) return 'Running';
  if (/trek|hike|trail|summit|hill/.test(t)) return 'Trekking';
  if (/ride|cycle|bike|cycling/.test(t)) return 'Cycling';
  if (/yoga|stretch|breath|meditat/.test(t)) return 'Yoga & Mindfulness';
  if (/swim|pool|tri/.test(t)) return 'Swimming';
  if (/coffee|social|mixer|brunch|party/.test(t)) return 'Social';
  return 'Movement event';
};

export const HostEventNameScreen: React.FC<HostEventNameScreenProps> = ({
  initialName = '',
  initialHost = '',
  initialHostSelection,
  userName = '',
  crewMemberCount = 0,
  onBack,
  onExitBuilder,
  onDeleteDraft,
  onNext,
}) => {
  const crewDisplay = (initialHost || 'Your Crew').trim();
  const hostPersonName = userName.trim() || 'You';
  const soloHostLabel = `Just you, ${hostPersonName}`;

  const [eventName, setEventName] = useState(initialName || '');
  const [hostedBy, setHostedBy] = useState<string>(initialHostSelection || crewDisplay);
  const [hostSheetVisible, setHostSheetVisible] = useState(false);
  const [pendingHostMode, setPendingHostMode] = useState<'crew' | 'solo'>(
    hostedBy.toLowerCase().startsWith('just you') ? 'solo' : 'crew'
  );

  const isCrewHost = !hostedBy.toLowerCase().startsWith('just you');
  const initials = getInitials(crewDisplay);
  const isValid = eventName.trim().length > 0;
  const categoryGuess = isValid ? guessCategory(eventName) : null;

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <EventBuilderHeader
          currentStep={2}
          totalSteps={8}
          onBack={onBack}
          onExitBuilder={onExitBuilder}
          onDeleteDraft={onDeleteDraft}
          eventName={eventName}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>Name your event</Text>

          {/* Paper poster title input */}
          <View style={styles.paperPoster}>
            <View style={styles.posterTopRow}>
              <Text style={styles.posterEyebrow}>EVENT POSTER</Text>
              {categoryGuess && (
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryBadgeText}>{categoryGuess}</Text>
                </View>
              )}
            </View>
            <TextInput
              style={styles.posterInput}
              value={eventName}
              onChangeText={setEventName}
              placeholder="Sunday Sunrise 10K"
              placeholderTextColor="#B5B6B2"
              multiline
              maxLength={60}
              returnKeyType="done"
            />
            <Text style={styles.posterFooter}>Hosted by {hostedBy}</Text>
          </View>

          <Text style={styles.helperCaption}>
            Keep it short. Say what it is and how long.
          </Text>

          {/* Hosted by card */}
          <View style={styles.hostedByCard}>
            {isCrewHost ? (
              <View style={styles.crewCircle}>
                <Text style={styles.crewCircleText}>{initials}</Text>
              </View>
            ) : (
              <Image source={WelcomeCollageImg} style={styles.avatarThumb} resizeMode="cover" />
            )}

            <View style={styles.hostedByCopy}>
              <Text style={styles.hostedByEyebrow}>Hosted by</Text>
              <Text style={styles.hostedByName} numberOfLines={1}>
                {hostedBy}
              </Text>
              <Text style={styles.hostedBySub}>
                {isCrewHost ? 'Members get told when it goes live' : 'Shows your name, no crew'}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => {
                setPendingHostMode(isCrewHost ? 'crew' : 'solo');
                setHostSheetVisible(true);
              }}
              activeOpacity={0.75}
            >
              <Text style={styles.changeBtnText}>Change</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <HostPillButton
            label="Next"
            variant="paper"
            disabled={!isValid}
            onPress={() => isValid && onNext(eventName.trim(), hostedBy)}
          />
        </View>
      </SafeAreaView>

      <Modal
        visible={hostSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setHostSheetVisible(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setHostSheetVisible(false)}>
          <Pressable style={styles.sheetCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handleBar} />
            <Text style={styles.sheetTitle}>Who&apos;s hosting?</Text>

            <TouchableOpacity
              onPress={() => setPendingHostMode('crew')}
              activeOpacity={0.86}
              style={[
                styles.hostOptionCard,
                pendingHostMode === 'crew' && styles.hostOptionSelected,
              ]}
            >
              <View style={styles.crewCircle}>
                <Text style={styles.crewCircleText}>{initials}</Text>
              </View>
              <View style={styles.hostOptionCopy}>
                <Text
                  style={[
                    styles.hostOptionTitle,
                    pendingHostMode === 'crew' && { color: HOST_COLORS.black },
                  ]}
                >
                  {crewDisplay}
                </Text>
                <Text
                  style={[
                    styles.hostOptionSub,
                    pendingHostMode === 'crew' && { color: HOST_COLORS.greyOnPaper },
                  ]}
                >
                  {crewMemberCount} members get told
                </Text>
              </View>
              <Ionicons
                name={pendingHostMode === 'crew' ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={pendingHostMode === 'crew' ? HOST_COLORS.black : HOST_COLORS.greyDim}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setPendingHostMode('solo')}
              activeOpacity={0.86}
              style={[
                styles.hostOptionCard,
                pendingHostMode === 'solo' && styles.hostOptionSelected,
              ]}
            >
              <Image source={WelcomeCollageImg} style={styles.avatarThumb} resizeMode="cover" />
              <View style={styles.hostOptionCopy}>
                <Text
                  style={[
                    styles.hostOptionTitle,
                    pendingHostMode === 'solo' && { color: HOST_COLORS.black },
                  ]}
                >
                  {soloHostLabel}
                </Text>
                <Text
                  style={[
                    styles.hostOptionSub,
                    pendingHostMode === 'solo' && { color: HOST_COLORS.greyOnPaper },
                  ]}
                >
                  Shows your name, no crew
                </Text>
              </View>
              <Ionicons
                name={pendingHostMode === 'solo' ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={pendingHostMode === 'solo' ? HOST_COLORS.black : HOST_COLORS.greyDim}
              />
            </TouchableOpacity>

            <HostPillButton
              label="Done"
              variant="paper"
              onPress={() => {
                setHostedBy(pendingHostMode === 'crew' ? crewDisplay : soloHostLabel);
                setHostSheetVisible(false);
              }}
              style={{ marginTop: 10 }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: HOST_COLORS.paper,
    marginBottom: 18,
  },
  paperPoster: {
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 24,
    padding: 20,
    minHeight: 196,
    justifyContent: 'space-between',
  },
  posterTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  posterEyebrow: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: HOST_COLORS.greyOnPaper,
  },
  categoryBadge: {
    backgroundColor: HOST_COLORS.black,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  categoryBadgeText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 11,
    color: HOST_COLORS.paper,
  },
  posterInput: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: HOST_COLORS.black,
    paddingVertical: 14,
  },
  posterFooter: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 12.5,
    color: HOST_COLORS.greyOnPaper,
  },
  helperCaption: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12.5,
    color: HOST_COLORS.greyDim,
    marginTop: 10,
    marginBottom: 20,
  },
  hostedByCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  crewCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  crewCircleText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 12.5,
    color: HOST_COLORS.black,
  },
  avatarThumb: { width: 40, height: 40, borderRadius: 20, marginRight: 12 },
  hostedByCopy: { flex: 1, paddingRight: 8 },
  hostedByEyebrow: { fontFamily: HOST_FONTS.regular, fontSize: 11.5, color: HOST_COLORS.grey },
  hostedByName: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  hostedBySub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 11.5,
    color: HOST_COLORS.greyDim,
    marginTop: 1,
  },
  changeBtnText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 13.5,
    color: HOST_COLORS.paper,
    textDecorationLine: 'underline',
  },
  bottomBar: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 22 },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#141518',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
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
  sheetTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 24,
    color: HOST_COLORS.paper,
    marginBottom: 14,
  },
  hostOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 10,
    backgroundColor: HOST_COLORS.card,
  },
  hostOptionSelected: { backgroundColor: HOST_COLORS.paper },
  hostOptionCopy: { flex: 1, paddingRight: 10 },
  hostOptionTitle: { fontFamily: HOST_FONTS.bold, fontSize: 14.5, color: HOST_COLORS.paper },
  hostOptionSub: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 2 },
});
