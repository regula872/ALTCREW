import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  Image,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostPillButton } from './HostUI';

const WordmarkPng = require('../../../assets/altcrew_wordmark.png');
const Poster1 = require('../../../assets/discover_poster_1.jpg');
const Poster2 = require('../../../assets/discover_poster_2.jpg');
const Poster3 = require('../../../assets/discover_poster_3.jpg');
const HeroPhoto = require('../../../assets/host_welcome_hero.jpg');

export interface HostWelcomeScreenProps {
  onGetStarted: () => void;
  onAlreadyHaveAccount: () => void;
  onBack?: () => void;
  onBackToGuest?: () => void;
}

export const HostWelcomeScreen: React.FC<HostWelcomeScreenProps> = ({
  onGetStarted,
  onAlreadyHaveAccount,
  onBack,
  onBackToGuest,
}) => {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  const leftY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const centerY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [-4, 6] });
  const rightY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [4, -6] });

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />

      <Image source={HeroPhoto} style={styles.bgPhoto} resizeMode="cover" />

      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="hostWelcomeScrim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#0A0A0B" stopOpacity="0.82" />
            <Stop offset="45%" stopColor="#0A0A0B" stopOpacity="0.58" />
            <Stop offset="76%" stopColor="#0A0A0B" stopOpacity="0.96" />
            <Stop offset="100%" stopColor="#0A0A0B" stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#hostWelcomeScrim)" />
      </Svg>

      <View style={styles.contentWrap}>
        {/* Top bar */}
        <View style={styles.topBar}>
          {onBack ? (
            <TouchableOpacity
              onPress={onBack}
              activeOpacity={0.8}
              style={styles.backBtnOverlay}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="chevron-back" size={20} color={HOST_COLORS.paper} />
            </TouchableOpacity>
          ) : null}
          <Image source={WordmarkPng} style={styles.wordmarkImg} resizeMode="contain" />
        </View>

        {/* Floating fanned event posters */}
        <View style={styles.posterStage} pointerEvents="none">
          <Animated.View
            style={[
              styles.fannedCard,
              styles.cardLeft,
              { transform: [{ rotate: '-10deg' }, { translateY: leftY }] },
            ]}
          >
            <Image source={Poster2} style={styles.posterImg} resizeMode="cover" />
          </Animated.View>
          <Animated.View
            style={[
              styles.fannedCard,
              styles.cardRight,
              { transform: [{ rotate: '9deg' }, { translateY: rightY }] },
            ]}
          >
            <Image source={Poster3} style={styles.posterImg} resizeMode="cover" />
          </Animated.View>
          <Animated.View
            style={[
              styles.fannedCard,
              styles.cardCenter,
              { transform: [{ translateY: centerY }] },
            ]}
          >
            <Image source={Poster1} style={styles.posterImg} resizeMode="cover" />
          </Animated.View>
        </View>

        {/* Bottom Host Hero Stack — sibling buttons outside any parent Touchable */}
        <View style={styles.bottomStack}>
          <View style={styles.hostBadgePill}>
            <Text style={styles.hostBadgeText}>Host mode · Free to start</Text>
          </View>

          <Text style={styles.heroHeading}>Host your{'\n'}own events</Text>

          <Text style={styles.heroSubtitle}>
            Make a crew, post events, sell tickets and check people in.
          </Text>

          <HostPillButton
            label="Get started"
            variant="paper"
            onPress={onGetStarted}
            style={styles.fullWidthBtn}
          />

          <HostPillButton
            label="I already have an account"
            variant="outline"
            onPress={onAlreadyHaveAccount}
            style={[styles.fullWidthBtn, { marginTop: 10 }]}
          />

          {onBackToGuest ? (
            <TouchableOpacity
              onPress={onBackToGuest}
              activeOpacity={0.78}
              style={styles.guestLinkBtn}
              accessibilityRole="button"
              accessibilityLabel="Back to guest view"
            >
              <Text style={styles.guestLinkText}>Back to guest view</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: HOST_COLORS.black,
    overflow: 'hidden',
    position: 'relative',
  },
  bgPhoto: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.35,
  },
  contentWrap: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 26,
  },
  topBar: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    minHeight: 40,
  },
  backBtnOverlay: {
    position: 'absolute',
    left: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmarkImg: {
    width: 116,
    height: 28,
    tintColor: HOST_COLORS.paper,
  },
  posterStage: {
    height: 230,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginVertical: 10,
  },
  fannedCard: {
    position: 'absolute',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(243,244,242,0.18)',
    backgroundColor: HOST_COLORS.card,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.48,
    shadowRadius: 22,
    elevation: 10,
  },
  cardLeft: {
    width: 132,
    height: 176,
    left: '10%',
    top: 28,
    opacity: 0.9,
  },
  cardRight: {
    width: 132,
    height: 176,
    right: '10%',
    top: 26,
    opacity: 0.9,
  },
  cardCenter: {
    width: 154,
    height: 204,
    zIndex: 3,
  },
  posterImg: {
    width: '100%',
    height: '100%',
  },
  bottomStack: {
    alignItems: 'center',
  },
  hostBadgePill: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 14,
  },
  hostBadgeText: {
    color: HOST_COLORS.paper,
    fontSize: 12,
    fontFamily: HOST_FONTS.semibold,
  },
  heroHeading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 40,
    lineHeight: 43,
    color: HOST_COLORS.paper,
    textAlign: 'center',
  },
  heroSubtitle: {
    color: HOST_COLORS.grey,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: HOST_FONTS.regular,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 22,
    paddingHorizontal: 14,
  },
  fullWidthBtn: {
    width: '100%',
  },
  guestLinkBtn: {
    marginTop: 14,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  guestLinkText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 13.5,
    color: HOST_COLORS.grey,
    textDecorationLine: 'underline',
  },
});
