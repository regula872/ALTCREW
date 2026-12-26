import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton } from './HostUI';

export interface HostCrewIntroScreenProps {
  onBack: () => void;
  onStart: () => void;
}

export const HostCrewIntroScreen: React.FC<HostCrewIntroScreenProps> = ({
  onBack,
  onStart,
}) => {
  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />

      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader onBack={onBack} rightText="About 2 min" onRightPress={onStart} />

        <View style={styles.body}>
          {/* Instagram Preview Card + Auto-DM Bubble */}
          <View style={styles.previewWrap}>
            <View style={styles.igCard}>
              <View style={styles.igHeader}>
                <View style={styles.igAvatar}>
                  <Ionicons name="logo-instagram" size={20} color={HOST_COLORS.black} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.igHandle}>@your.crew</Text>
                  <Text style={styles.igMeta}>Public profile · Name, bio & photos</Text>
                </View>
                <Ionicons name="checkmark-circle" size={20} color={HOST_COLORS.successOnPaper} />
              </View>
              <View style={styles.igGrid}>
                <View style={styles.igTile} />
                <View style={styles.igTile} />
                <View style={styles.igTile} />
              </View>
            </View>

            <View style={styles.dmBubble}>
              <Ionicons name="chatbubble-ellipses" size={14} color={HOST_COLORS.black} />
              <Text style={styles.dmText}>
                We&apos;ll bring over your crew name, bio & recent photos automatically.
              </Text>
            </View>
          </View>

          <View>
            <Text style={styles.heading}>Start with your{'\n'}Instagram</Text>
            <Text style={styles.subtitle}>
              4 quick steps. We fill most of your crew page in for you — or fill it in manually.
            </Text>

            <HostPillButton label="Start" variant="paper" onPress={onStart} />
          </View>
        </View>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  body: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 26,
  },
  previewWrap: {
    flex: 1,
    justifyContent: 'center',
    gap: 14,
  },
  igCard: {
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 24,
    padding: 18,
  },
  igHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  igAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: HOST_COLORS.paperAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  igHandle: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 15,
    color: HOST_COLORS.black,
  },
  igMeta: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12,
    color: HOST_COLORS.greyOnPaper,
    marginTop: 2,
  },
  igGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  igTile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#DDDED8',
  },
  dmBubble: {
    alignSelf: 'flex-end',
    maxWidth: '88%',
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 18,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  dmText: {
    flex: 1,
    fontFamily: HOST_FONTS.medium,
    fontSize: 12.5,
    lineHeight: 17.5,
    color: HOST_COLORS.black,
  },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 36,
    lineHeight: 40,
    color: HOST_COLORS.paper,
  },
  subtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: HOST_COLORS.grey,
    marginTop: 8,
    marginBottom: 24,
  },
});
