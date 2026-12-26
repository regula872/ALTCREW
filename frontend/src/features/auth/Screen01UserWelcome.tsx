import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  Animated,
  Pressable,
  Easing,
  ImageSourcePropType,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from './AuthOnboardingHeader';
import { useReduceMotion } from './OnboardingMotion';

const AltCrewWordmarkImg = require('../../../assets/altcrew_wordmark.png');
const JoinEventsPosterImg = require('../../../assets/runner_sunrise_bg.jpg');
const FanPoster1 = require('../../../assets/discover_poster_1.jpg');
const FanPoster2 = require('../../../assets/host_welcome_hero.jpg');
const FanPoster3 = require('../../../assets/discover_poster_3.jpg');

export type RoleLandingChoice = 'join' | 'host';

export interface Screen00RoleLandingProps {
  initialRole?: RoleLandingChoice;
  onBack?: () => void;
  onContinue: (choice: RoleLandingChoice) => void;
}

export const Screen00RoleLanding: React.FC<Screen00RoleLandingProps> = ({
  onBack,
  onContinue,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={roleStyles.root}>
      <StatusBar barStyle="light-content" />

      {/* Top Half (flex: 1.08) — Join Events */}
      <View style={roleStyles.topHalf}>
        <Image source={JoinEventsPosterImg} style={roleStyles.topBgImage} resizeMode="cover" />
        <Svg
          width="100%"
          height="100%"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id="roleTopScrim" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#0A0A0B" stopOpacity="0.48" />
              <Stop offset="45%" stopColor="#0A0A0B" stopOpacity="0.22" />
              <Stop offset="100%" stopColor="#0A0A0B" stopOpacity="0.92" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#roleTopScrim)" />
        </Svg>

        <TouchableOpacity
          activeOpacity={0.95}
          onPress={() => onContinue('join')}
          style={roleStyles.joinAction}
          accessibilityRole="button"
          accessibilityLabel="Join events"
        >
          <View style={roleStyles.halfBottomRow}>
            <View style={roleStyles.halfCopyCol}>
              <Text style={roleStyles.topTitle}>Join events</Text>
              <Text style={roleStyles.topSub}>
                Find one near you and see how many at your pace are going
              </Text>
            </View>
            <View style={roleStyles.whiteCircleArrow}>
              <Ionicons name="arrow-forward" size={22} color="#0A0A0B" />
            </View>
          </View>
        </TouchableOpacity>

        {/* Top Bar Overlay */}
        <View style={[roleStyles.topHeaderBar, { paddingTop: Math.max(insets.top + 8, 14) }]}>
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.82}
            style={roleStyles.frostedBackBtn}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={roleStyles.topBarTitle}>How will you use altcrew?</Text>
          <View style={{ width: 40 }} />
        </View>
      </View>

      {/* Bottom Half (flex: 0.92) — Host Events */}
      <TouchableOpacity
        activeOpacity={0.95}
        onPress={() => onContinue('host')}
        style={[roleStyles.bottomHalf, { paddingBottom: Math.max(insets.bottom + 18, 26) }]}
        accessibilityRole="button"
        accessibilityLabel="Host events"
      >
        <View style={roleStyles.fannedCardsRow} pointerEvents="none">
          <Image
            source={FanPoster1}
            style={[roleStyles.fanCard, { transform: [{ rotate: '-10deg' }, { translateY: 14 }] }]}
            resizeMode="cover"
          />
          <Image
            source={FanPoster2}
            style={[roleStyles.fanCard, roleStyles.fanCardCenter, { transform: [{ rotate: '0deg' }] }]}
            resizeMode="cover"
          />
          <Image
            source={FanPoster3}
            style={[roleStyles.fanCard, { transform: [{ rotate: '10deg' }, { translateY: 14 }] }]}
            resizeMode="cover"
          />
        </View>

        <View style={roleStyles.halfBottomRow}>
          <View style={roleStyles.halfCopyCol}>
            <Text style={roleStyles.bottomTitle}>Host events</Text>
            <Text style={roleStyles.bottomSub}>
              Post it, sell tickets and check people in
            </Text>
          </View>
          <View style={roleStyles.blackCircleArrow}>
            <Ionicons name="arrow-forward" size={22} color="#FFFFFF" />
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const roleStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  topHalf: {
    flex: 1.08,
    position: 'relative',
    justifyContent: 'space-between',
    backgroundColor: '#0A0A0B',
    overflow: 'hidden',
  },
  topBgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  topHeaderBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    zIndex: 4,
  },
  joinAction: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
    zIndex: 1,
  },
  frostedBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(20, 21, 26, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: 'rgba(255, 255, 255, 0.88)',
  },
  halfBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingBottom: 24,
    gap: 16,
    zIndex: 4,
  },
  halfCopyCol: {
    flex: 1,
  },
  topTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: '#FFFFFF',
    marginBottom: 6,
  },
  topSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(255, 255, 255, 0.84)',
  },
  whiteCircleArrow: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomHalf: {
    flex: 0.92,
    backgroundColor: '#F2F1EE',
    justifyContent: 'space-between',
    paddingTop: 22,
    overflow: 'hidden',
  },
  fannedCardsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  fanCard: {
    width: 92,
    height: 122,
    borderRadius: 16,
    marginHorizontal: -10,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#DCDAD3',
  },
  fanCardCenter: {
    width: 102,
    height: 134,
    zIndex: 2,
  },
  bottomTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: '#0A0A0B',
    marginBottom: 6,
  },
  bottomSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: '#57585C',
  },
  blackCircleArrow: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#0A0A0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const BASE_W = 864;

const SINE_STEPS = 48;
const SINE_INPUT_RANGE = Array.from({ length: SINE_STEPS + 1 }, (_, i) => i / SINE_STEPS);

function createSineWave(
  phase: Animated.Value,
  amplitude: number,
  phaseOffsetRad = 0,
  center = 0
): Animated.AnimatedInterpolation<number> {
  return phase.interpolate({
    inputRange: SINE_INPUT_RANGE,
    outputRange: SINE_INPUT_RANGE.map(
      (t) => center + amplitude * Math.sin(2 * Math.PI * t + phaseOffsetRad)
    ),
  });
}

function createNativeLoop(phase: Animated.Value, durationMs: number): Animated.CompositeAnimation {
  phase.setValue(0);
  return Animated.loop(
    Animated.timing(phase, {
      toValue: 1,
      duration: durationMs,
      easing: Easing.linear,
      useNativeDriver: true,
    })
  );
}

interface CollageCardSpec {
  id: string;
  column: 0 | 1 | 2;
  source: ImageSourcePropType;
  x: number;
  y: number;
  w: number;
  h: number;
  staggerIndex: number;
}

const COLLAGE_CARDS: CollageCardSpec[] = [
  // Column 0 (Left)
  { id: 'c1_1', column: 0, source: require('../../../assets/welcome_cards/c1_1.jpg'), x: 0, y: 0, w: 264, h: 204, staggerIndex: 0 },
  { id: 'c1_2', column: 0, source: require('../../../assets/welcome_cards/c1_2.jpg'), x: 0, y: 252, w: 264, h: 324, staggerIndex: 3 },
  { id: 'c1_3', column: 0, source: require('../../../assets/welcome_cards/c1_3.jpg'), x: 0, y: 616, w: 264, h: 356, staggerIndex: 6 },
  // Column 1 (Center)
  { id: 'c2_1', column: 1, source: require('../../../assets/welcome_cards/c2_1.jpg'), x: 280, y: 0, w: 304, h: 342, staggerIndex: 1 },
  { id: 'c2_2', column: 1, source: require('../../../assets/welcome_cards/c2_2.jpg'), x: 280, y: 358, w: 304, h: 376, staggerIndex: 4 },
  { id: 'c2_3', column: 1, source: require('../../../assets/welcome_cards/c2_3.jpg'), x: 280, y: 750, w: 304, h: 292, staggerIndex: 7 },
  // Column 2 (Right)
  { id: 'c3_1', column: 2, source: require('../../../assets/welcome_cards/c3_1.jpg'), x: 600, y: 0, w: 264, h: 72, staggerIndex: 2 },
  { id: 'c3_2', column: 2, source: require('../../../assets/welcome_cards/c3_2.jpg'), x: 600, y: 104, w: 264, h: 376, staggerIndex: 5 },
  { id: 'c3_3', column: 2, source: require('../../../assets/welcome_cards/c3_3.jpg'), x: 600, y: 496, w: 264, h: 376, staggerIndex: 8 },
];

const COLUMNS: Array<0 | 1 | 2> = [0, 1, 2];
const CARDS_BY_COLUMN: Record<0 | 1 | 2, CollageCardSpec[]> = {
  0: COLLAGE_CARDS.filter((c) => c.column === 0),
  1: COLLAGE_CARDS.filter((c) => c.column === 1),
  2: COLLAGE_CARDS.filter((c) => c.column === 2),
};

export interface Screen01UserWelcomeProps {
  onGetStarted: () => void;
  onAlreadyHaveAccount: () => void;
  onBack?: () => void;
  onTerms?: () => void;
  onPrivacy?: () => void;
}

interface MovingCollageCardProps {
  card: CollageCardSpec;
  scaleFactor: number;
  breathPhase: Animated.Value;
  reduceMotion: boolean;
  onPress: () => void;
}

const MovingCollageCard: React.FC<MovingCollageCardProps> = ({
  card,
  scaleFactor,
  breathPhase,
  reduceMotion,
  onPress,
}) => {
  const enterOpacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const enterScale = useRef(new Animated.Value(reduceMotion ? 1 : 0.95)).current;
  const enterY = useRef(new Animated.Value(reduceMotion ? 0 : 16)).current;
  const hoverAnim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      enterOpacity.setValue(1);
      enterScale.setValue(1);
      enterY.setValue(0);
      return;
    }

    const delay = card.staggerIndex * 38;
    const enterAnim = Animated.parallel([
      Animated.timing(enterOpacity, {
        toValue: 1,
        duration: 380,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(enterScale, {
        toValue: 1,
        duration: 420,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(enterY, {
        toValue: 0,
        duration: 420,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    enterAnim.start();
    return () => enterAnim.stop();
  }, [card.staggerIndex, reduceMotion, enterOpacity, enterScale, enterY]);

  const animateHover = (toValue: number) => {
    if (reduceMotion) return;
    Animated.timing(hoverAnim, {
      toValue,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const animatePress = (toValue: number) => {
    if (reduceMotion) return;
    Animated.timing(pressAnim, {
      toValue,
      duration: 140,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const animNodes = useMemo(() => {
    const phaseOffset = ((card.staggerIndex % 5) / 5) * Math.PI * 2;
    const breathImageZoom = createSineWave(breathPhase, 0.025, phaseOffset, 1.032);

    const hoverLiftY = hoverAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, -4],
    });

    const interactiveScale = Animated.multiply(
      hoverAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 1.025],
      }),
      pressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 0.97],
      })
    );

    const cardTranslateY = Animated.add(enterY, hoverLiftY);
    const cardScale = Animated.multiply(enterScale, interactiveScale);

    const imageZoom = Animated.add(
      breathImageZoom,
      Animated.add(
        hoverAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 0.04],
        }),
        pressAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 0.025],
        })
      )
    );

    return { cardTranslateY, cardScale, imageZoom };
  }, [card.staggerIndex, breathPhase, hoverAnim, pressAnim, enterY, enterScale]);

  const left = card.x * scaleFactor;
  const top = card.y * scaleFactor;
  const cardWidth = card.w * scaleFactor;
  const cardHeight = card.h * scaleFactor;

  return (
    <Animated.View
      style={[
        styles.cardSlot,
        {
          left,
          top,
          width: cardWidth,
          height: cardHeight,
          zIndex: card.column === 1 ? 3 : 2,
          opacity: enterOpacity,
          transform: reduceMotion
            ? undefined
            : [
                { translateY: animNodes.cardTranslateY },
                { scale: animNodes.cardScale },
              ],
        },
      ]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={() => animatePress(1)}
        onPressOut={() => animatePress(0)}
        onHoverIn={() => animateHover(1)}
        onHoverOut={() => animateHover(0)}
        style={styles.cardPressable}
      >
        <Animated.Image
          source={card.source}
          fadeDuration={0}
          style={[
            styles.cardImage,
            !reduceMotion && { transform: [{ scale: animNodes.imageZoom }] },
          ]}
          resizeMode="cover"
        />
      </Pressable>
    </Animated.View>
  );
};

export const Screen01UserWelcome: React.FC<Screen01UserWelcomeProps> = ({
  onGetStarted,
  onAlreadyHaveAccount,
  onBack,
  onTerms,
}) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  const scrollY = useRef(new Animated.Value(0)).current;
  const col0Phase = useRef(new Animated.Value(0)).current;
  const col1Phase = useRef(new Animated.Value(0)).current;
  const col2Phase = useRef(new Animated.Value(0)).current;
  const breathPhase = useRef(new Animated.Value(0)).current;
  const exitProgress = useRef(new Animated.Value(0)).current;
  const isExitingRef = useRef(false);
  const exitAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    return () => {
      exitAnimRef.current?.stop();
    };
  }, []);

  const triggerNextPage = useCallback(
    (action: () => void) => {
      if (isExitingRef.current) return;
      if (reduceMotion) {
        action();
        return;
      }
      isExitingRef.current = true;
      exitProgress.setValue(0);
      const anim = Animated.timing(exitProgress, {
        toValue: 1,
        duration: 175,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      });
      exitAnimRef.current = anim;
      anim.start(({ finished }) => {
        if (finished) {
          action();
        }
        isExitingRef.current = false;
      });
    },
    [reduceMotion, exitProgress]
  );

  // Pure native-thread continuous sine waves (zero JS sequence loop restarts, 60 FPS)
  useEffect(() => {
    if (reduceMotion) {
      col0Phase.setValue(0);
      col1Phase.setValue(0);
      col2Phase.setValue(0);
      breathPhase.setValue(0);
      return;
    }

    const loop0 = createNativeLoop(col0Phase, 5400);
    const loop1 = createNativeLoop(col1Phase, 6200);
    const loop2 = createNativeLoop(col2Phase, 5800);
    const loopBreath = createNativeLoop(breathPhase, 7200);

    loop0.start();
    loop1.start();
    loop2.start();
    loopBreath.start();

    return () => {
      loop0.stop();
      loop1.stop();
      loop2.stop();
      loopBreath.stop();
    };
  }, [reduceMotion, col0Phase, col1Phase, col2Phase, breathPhase]);

  const scaleFactor = useMemo(() => width / BASE_W, [width]);

  const motionNodes = useMemo(() => {
    const col0Drift = createSineWave(col0Phase, 14, 0);
    const col1Drift = createSineWave(col1Phase, 13, Math.PI);
    const col2Drift = createSineWave(col2Phase, 14, 0);

    const scrollParallax0 = scrollY.interpolate({
      inputRange: [0, 200],
      outputRange: [0, 12],
      extrapolate: 'clamp',
    });
    const scrollParallax1 = scrollY.interpolate({
      inputRange: [0, 200],
      outputRange: [0, -8],
      extrapolate: 'clamp',
    });
    const scrollParallax2 = scrollY.interpolate({
      inputRange: [0, 200],
      outputRange: [0, 14],
      extrapolate: 'clamp',
    });

    const exitCol0Y = exitProgress.interpolate({ inputRange: [0, 1], outputRange: [0, -22] });
    const exitCol1Y = exitProgress.interpolate({ inputRange: [0, 1], outputRange: [0, -34] });
    const exitCol2Y = exitProgress.interpolate({ inputRange: [0, 1], outputRange: [0, -22] });
    const exitCol0X = exitProgress.interpolate({ inputRange: [0, 1], outputRange: [0, -20] });
    const exitCol2X = exitProgress.interpolate({ inputRange: [0, 1], outputRange: [0, 20] });
    const exitColOpacity = exitProgress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
    const exitCenterScale = exitProgress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] });

    const exitBrandY = exitProgress.interpolate({ inputRange: [0, 1], outputRange: [0, -14] });
    const exitBottomX = exitProgress.interpolate({ inputRange: [0, 1], outputRange: [0, -18] });
    const exitBottomY = exitProgress.interpolate({ inputRange: [0, 1], outputRange: [0, 10] });

    return {
      colTransform: {
        0: [
          { translateX: exitCol0X },
          { translateY: Animated.add(col0Drift, Animated.add(scrollParallax0, exitCol0Y)) },
        ],
        1: [
          { translateY: Animated.add(col1Drift, Animated.add(scrollParallax1, exitCol1Y)) },
          { scale: exitCenterScale },
        ],
        2: [
          { translateX: exitCol2X },
          { translateY: Animated.add(col2Drift, Animated.add(scrollParallax2, exitCol2Y)) },
        ],
      } as Record<0 | 1 | 2, any[]>,
      exitColOpacity,
      exitBrandY,
      exitBottomX,
      exitBottomY,
    };
  }, [col0Phase, col1Phase, col2Phase, scrollY, exitProgress]);

  const collageHeight = Math.min(
    Math.max(Math.round(height * 0.62), 390),
    Math.round(width * 1.42)
  );
  const overlapOffset = Math.round(collageHeight * 0.25);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <Animated.ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 14, 22) },
        ]}
        bounces={false}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
      >
        {/* Edge-to-edge Top Poster Collage (exact card sizes with smooth card-only movement) */}
        <View style={[styles.collageWrap, { height: collageHeight }]}>
          <Animated.View
            style={[
              styles.cardsStage,
              !reduceMotion && styles.cardsStageActive,
              !reduceMotion && { opacity: motionNodes.exitColOpacity },
            ]}
          >
            {COLUMNS.map((col) => (
              <Animated.View
                key={`col-${col}`}
                pointerEvents="box-none"
                style={[
                  StyleSheet.absoluteFill,
                  { zIndex: col === 1 ? 3 : 2 },
                  !reduceMotion && { transform: motionNodes.colTransform[col] },
                ]}
              >
                {CARDS_BY_COLUMN[col].map((card) => (
                  <MovingCollageCard
                    key={card.id}
                    card={card}
                    scaleFactor={scaleFactor}
                    breathPhase={breathPhase}
                    reduceMotion={reduceMotion}
                    onPress={() => triggerNextPage(onGetStarted)}
                  />
                ))}
              </Animated.View>
            ))}
          </Animated.View>

          {/* Top subtle vignette & smooth bottom fade into #090A0D */}
          <Svg
            width="100%"
            height="100%"
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            <Defs>
              <LinearGradient id="welcomeCollageFade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#090A0D" stopOpacity="0.36" />
                <Stop offset="22%" stopColor="#090A0D" stopOpacity="0.05" />
                <Stop offset="62%" stopColor="#090A0D" stopOpacity="0.14" />
                <Stop offset="82%" stopColor="#090A0D" stopOpacity="0.68" />
                <Stop offset="95%" stopColor="#090A0D" stopOpacity="0.96" />
                <Stop offset="100%" stopColor="#090A0D" stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#welcomeCollageFade)" />
          </Svg>

          {/* Optional back button when returning to Role Landing */}
          {onBack && (
            <TouchableOpacity
              onPress={onBack}
              activeOpacity={0.8}
              style={[styles.backBtnOverlay, { top: Math.max(insets.top + 8, 18) }]}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="chevron-back" size={20} color={ONBOARDING_COLORS.textPrimary} />
            </TouchableOpacity>
          )}

          {/* Centered exact altcrew wordmark over top-center card */}
          <Animated.View
            style={[
              styles.brandOverlay,
              { top: Math.max(insets.top + 20, Math.round(collageHeight * 0.115)) },
              !reduceMotion && {
                opacity: motionNodes.exitColOpacity,
                transform: [{ translateY: motionNodes.exitBrandY }],
              },
            ]}
            pointerEvents="none"
          >
            <Image
              source={AltCrewWordmarkImg}
              style={styles.wordmarkImage}
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        {/* Bottom Content anchored cleanly over faded lower collage */}
        <Animated.View
          style={[
            styles.bottomSection,
            { marginTop: -overlapOffset },
            !reduceMotion && {
              opacity: motionNodes.exitColOpacity,
              transform: [
                { translateX: motionNodes.exitBottomX },
                { translateY: motionNodes.exitBottomY },
              ],
            },
          ]}
        >
          <View style={styles.freeBadge}>
            <Text style={styles.freeBadgeText}>Free to join</Text>
          </View>

          <Text style={styles.headline}>Meet the{'\n'}movement</Text>

          <Text style={styles.subtitle}>
            Events near you, run by real crews. Pick one,{'\n'}
            show up, and see who&apos;s going before you do.
          </Text>

          <View style={styles.ctaStack}>
            <TouchableOpacity
              onPress={() => triggerNextPage(onGetStarted)}
              activeOpacity={0.88}
              style={styles.primaryPill}
              accessibilityRole="button"
              accessibilityLabel="Get started"
            >
              <Text style={styles.primaryPillText}>Get started</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => triggerNextPage(onAlreadyHaveAccount)}
              activeOpacity={0.85}
              style={styles.secondaryPill}
              accessibilityRole="button"
              accessibilityLabel="I already have an account"
            >
              <Text style={styles.secondaryPillText}>I already have an account</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.termsRow}>
            <Text style={styles.termsMuted}>By going on you agree to the </Text>
            <TouchableOpacity onPress={onTerms} activeOpacity={0.75}>
              <Text style={styles.termsLink}>Terms</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  scroll: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  collageWrap: {
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  cardsStage: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  cardsStageActive: {
    top: -15,
  },
  cardSlot: {
    position: 'absolute',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#090A0D',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.36,
        shadowRadius: 12,
      },
      web: {
        boxShadow: '0px 8px 20px rgba(0, 0, 0, 0.44)',
      } as any,
    }),
  },
  cardPressable: {
    width: '100%',
    height: '100%',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  backBtnOverlay: {
    position: 'absolute',
    left: 16,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(18, 19, 24, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  brandOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  wordmarkImage: {
    width: 118,
    height: 29,
  },
  bottomSection: {
    paddingHorizontal: 18,
    alignItems: 'center',
    zIndex: 12,
  },
  freeBadge: {
    backgroundColor: 'rgba(42, 44, 50, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  freeBadgeText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 12,
    color: '#EFEFF1',
  },
  headline: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 44,
    lineHeight: 46,
    color: ONBOARDING_COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#B4B7C0',
    textAlign: 'center',
    marginBottom: 22,
  },
  ctaStack: {
    width: '100%',
    gap: 10,
  },
  primaryPill: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: ONBOARDING_COLORS.pillWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: ONBOARDING_COLORS.pillWhiteText,
  },
  secondaryPill: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: '#0E0F12',
    borderWidth: 1,
    borderColor: '#2E3038',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPillText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 15,
    color: ONBOARDING_COLORS.textPrimary,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  termsMuted: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: '#9A9EA7',
  },
  termsLink: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 11.5,
    color: '#D1D5DB',
    textDecorationLine: 'underline',
  },
});
