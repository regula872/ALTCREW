import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader } from './HostUI';

export type HostGoalChoice = 'crew' | 'event';

export interface HostChoiceScreenProps {
  userName?: string;
  initialChoice?: HostGoalChoice;
  onBack: () => void;
  onNext: (choice: HostGoalChoice) => void;
}

export const HostChoiceScreen: React.FC<HostChoiceScreenProps> = ({
  userName = '',
  onBack,
  onNext,
}) => {
  const rawName = (userName || '').trim();
  const displayName = rawName ? rawName.charAt(0).toUpperCase() + rawName.slice(1) : '';

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />

      <SafeAreaView style={styles.flexOne}>
        <HostTopHeader currentStep={4} totalSteps={4} onBack={onBack} />

        <View style={styles.headerBlock}>
          <Text style={styles.heading}>
            {displayName ? `You're in, ${displayName}.\nWhat's next?` : "You're in.\nWhat's next?"}
          </Text>
          <Text style={styles.subtitle}>Pick one. You can switch any time.</Text>
        </View>

        <View style={styles.splitStack}>
          {/* Dark half: Start a crew */}
          <TouchableOpacity
            style={styles.darkHalf}
            onPress={() => onNext('crew')}
            activeOpacity={0.9}
          >
            <View style={styles.cardTopRow}>
              <View style={styles.iconCircleDark}>
                <Ionicons name="people" size={22} color={HOST_COLORS.paper} />
              </View>
              <View style={styles.arrowCirclePaper}>
                <Ionicons name="arrow-forward" size={20} color={HOST_COLORS.black} />
              </View>
            </View>
            <View>
              <Text style={styles.darkCardTitle}>Start a crew</Text>
              <Text style={styles.darkCardSub}>
                A recurring group with its own page, members, broadcasts and events.
              </Text>
            </View>
          </TouchableOpacity>

          {/* Paper half: One event / Join a crew */}
          <TouchableOpacity
            style={styles.paperHalf}
            onPress={() => onNext('event')}
            activeOpacity={0.9}
          >
            <View style={styles.cardTopRow}>
              <View style={styles.iconCirclePaper}>
                <Ionicons name="calendar" size={22} color={HOST_COLORS.black} />
              </View>
              <View style={styles.arrowCircleDark}>
                <Ionicons name="arrow-forward" size={20} color={HOST_COLORS.paper} />
              </View>
            </View>
            <View>
              <Text style={styles.paperCardTitle}>Post one event</Text>
              <Text style={styles.paperCardSub}>
                Just one trek, run or meetup. You can build a full crew later.
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: HOST_COLORS.black,
  },
  flexOne: {
    flex: 1,
  },
  headerBlock: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 18,
  },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: HOST_COLORS.paper,
  },
  subtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 14,
    color: HOST_COLORS.grey,
    marginTop: 6,
  },
  splitStack: {
    flex: 1,
    paddingHorizontal: 18,
    paddingBottom: 24,
    gap: 14,
  },
  darkHalf: {
    flex: 1,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 28,
    padding: 22,
    justifyContent: 'space-between',
  },
  paperHalf: {
    flex: 1,
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 28,
    padding: 22,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconCircleDark: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#292A2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCirclePaper: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: HOST_COLORS.paperAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowCirclePaper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowCircleDark: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: HOST_COLORS.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkCardTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 30,
    color: HOST_COLORS.paper,
  },
  darkCardSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: HOST_COLORS.grey,
    marginTop: 6,
  },
  paperCardTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 30,
    color: HOST_COLORS.black,
  },
  paperCardSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: HOST_COLORS.greyOnPaper,
    marginTop: 6,
  },
});
