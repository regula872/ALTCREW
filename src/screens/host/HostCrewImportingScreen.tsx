import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import {
  HostFadeScreen,
  HostTopHeader,
  HostPillButton,
  HostErrorLine,
  HostCheckPop,
  HostRunningLine,
} from './HostUI';

export interface HostCrewImportingScreenProps {
  username?: string;
  onComplete: () => void;
  onSkip: () => void;
}

const IMPORT_STAGES = [
  'Getting your name',
  'Reading your bio',
  'Bringing your photos',
  'We brought it all over',
];

const looksInvalidHandle = (raw: string) => {
  const clean = raw.replace(/[@\s]/g, '').toLowerCase();
  return clean.length < 3 || !/^[a-z0-9._]+$/.test(clean);
};

export const HostCrewImportingScreen: React.FC<HostCrewImportingScreenProps> = ({
  username = '',
  onComplete,
  onSkip,
}) => {
  const [activeUsername, setActiveUsername] = useState(username || '');
  const [phase, setPhase] = useState<'loading' | 'not_found'>('loading');
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    if (phase !== 'loading') return;
    setStageIdx(0);
    const t1 = setTimeout(() => setStageIdx(1), 550);
    const t2 = setTimeout(() => setStageIdx(2), 1100);
    const t3 = setTimeout(() => {
      if (looksInvalidHandle(activeUsername)) {
        setPhase('not_found');
      } else {
        setStageIdx(3);
      }
    }, 1650);
    const t4 = setTimeout(() => {
      if (!looksInvalidHandle(activeUsername)) {
        onComplete();
      }
    }, 2250);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [phase, activeUsername, onComplete]);

  if (phase === 'not_found') {
    return (
      <HostFadeScreen style={styles.root}>
        <StatusBar barStyle="light-content" />
        <SafeAreaView style={styles.flexOne}>
          <HostTopHeader currentStep={1} totalSteps={4} onBack={onSkip} />

          <View style={styles.contentWrap}>
            <Text style={styles.heading}>We couldn&apos;t find that page</Text>
            <Text style={styles.subtitle}>Check the username and try again.</Text>

            <View style={styles.errorInputCard}>
              <Text style={styles.atPrefix}>@</Text>
              <TextInput
                style={styles.usernameInput}
                value={activeUsername}
                onChangeText={(txt) => setActiveUsername(txt.replace(/[@\s]/g, '').toLowerCase())}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <HostErrorLine message="Make sure the handle is public and spelled right." />
          </View>

          <View style={styles.bottomActions}>
            <HostPillButton label="Try again" variant="paper" onPress={() => setPhase('loading')} />
            <TouchableOpacity style={styles.skipWrap} onPress={onSkip} activeOpacity={0.75}>
              <Text style={styles.skipText}>Skip, I&apos;ll fill it in myself</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </HostFadeScreen>
    );
  }

  const done = stageIdx === 3;

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader onClose={onSkip} />

        <View style={styles.stageCenter}>
          {done ? (
            <HostCheckPop size={68} showRipple style={{ marginBottom: 20 }} />
          ) : (
            <HostRunningLine width={180} style={{ marginBottom: 24 }} />
          )}

          <Text style={styles.stageTitle}>{IMPORT_STAGES[stageIdx]}</Text>
          <Text style={styles.stageSub}>@{activeUsername || 'yourcrew'}</Text>

          <View style={styles.stagesList}>
            {IMPORT_STAGES.slice(0, 3).map((label, idx) => {
              const completed = stageIdx > idx;
              const active = stageIdx === idx;
              return (
                <View key={label} style={styles.stageRow}>
                  <Ionicons
                    name={completed ? 'checkmark-circle' : active ? 'ellipse' : 'ellipse-outline'}
                    size={16}
                    color={
                      completed
                        ? HOST_COLORS.success
                        : active
                        ? HOST_COLORS.paper
                        : HOST_COLORS.greyDim
                    }
                  />
                  <Text
                    style={[
                      styles.stageRowText,
                      (completed || active) && { color: HOST_COLORS.paper },
                    ]}
                  >
                    {label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.skipWrap} onPress={onSkip} activeOpacity={0.75}>
            <Text style={styles.skipText}>Taking too long? Skip this</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  contentWrap: { flex: 1, paddingHorizontal: 22, paddingTop: 18 },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 30,
    color: HOST_COLORS.paper,
    lineHeight: 34,
  },
  subtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 14,
    color: HOST_COLORS.grey,
    marginTop: 6,
    marginBottom: 24,
  },
  errorInputCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1.5,
    borderColor: HOST_COLORS.errorOnBlack,
    borderRadius: 16,
    height: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  atPrefix: {
    fontSize: 18,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.bold,
  },
  usernameInput: {
    flex: 1,
    fontSize: 16,
    color: HOST_COLORS.paper,
    fontFamily: HOST_FONTS.semibold,
  },
  stageCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  stageTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 30,
    color: HOST_COLORS.paper,
    textAlign: 'center',
  },
  stageSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 14,
    color: HOST_COLORS.grey,
    marginTop: 6,
    marginBottom: 28,
  },
  stagesList: {
    width: '100%',
    maxWidth: 280,
    backgroundColor: HOST_COLORS.card,
    borderRadius: 20,
    padding: 18,
    gap: 12,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stageRowText: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 13.5,
    color: HOST_COLORS.greyDim,
  },
  bottomActions: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
  },
  skipWrap: {
    alignSelf: 'center',
  },
  skipText: {
    fontSize: 13.5,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.semibold,
    textDecorationLine: 'underline',
  },
});
