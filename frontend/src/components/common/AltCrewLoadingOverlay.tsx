import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Image } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from '../../screens/host/hostDesign';
import { AltCrewLogo } from './AltCrewGraphics';

const POSTER_1 = require('../../../assets/discover_poster_1.jpg');
const POSTER_2 = require('../../../assets/discover_poster_2.jpg');
const POSTER_3 = require('../../../assets/discover_poster_3.jpg');
const POSTER_4 = require('../../../assets/welcome_collage.jpg');

const COLLAGE_IMAGES = [POSTER_1, POSTER_2, POSTER_3, POSTER_4, POSTER_1, POSTER_2];

/**
 * Evenodd SVG `A`-emblem cutout window over continuously scrolling event posters.
 */
export const AltCrewLogoCollageWindow: React.FC<{
  size?: number;
  maskColor?: string;
}> = ({ size = 148, maskColor = HOST_COLORS.black }) => {
  const scrollX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const distance = size * 2.4;
    const loop = Animated.loop(
      Animated.timing(scrollX, {
        toValue: -distance,
        duration: 7200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [scrollX, size]);

  // Rounded triangular AltCrew A-emblem with inner cutout (evenodd)
  const maskPath =
    'M0,0 H100 V100 H0 Z ' +
    'M50,12 C56,12 60,16 64,24 L84,69 C88,78 82,86 72,86 L28,86 C18,86 12,78 16,69 L36,24 C40,16 44,12 50,12 Z ' +
    'M50,38 L39,65 L61,65 Z';

  return (
    <View style={{ width: size, height: size, overflow: 'hidden', backgroundColor: maskColor }}>
      <Animated.View
        style={{
          flexDirection: 'row',
          height: size,
          transform: [{ translateX: scrollX }],
        }}
      >
        {COLLAGE_IMAGES.map((src, i) => (
          <Image
            key={`collage-${i}`}
            source={src}
            style={{ width: size * 0.8, height: size }}
            resizeMode="cover"
          />
        ))}
      </Animated.View>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        style={{ position: 'absolute', top: 0, left: 0 }}
        pointerEvents="none"
      >
        <Path d={maskPath} fill={maskColor} fillRule="evenodd" />
      </Svg>
    </View>
  );
};

export type AltCrewOverlayMode = 'loading' | 'processing' | 'success';

export interface AltCrewLoadingOverlayProps {
  visible: boolean;
  mode?: AltCrewOverlayMode;
  title?: string;
  subtitle?: string;
}

/**
 * Global milestone animation overlay matching the AltCrew workflow video.
 * - mode="loading": A-logo collage window + running bar + zoom-out reveal on exit
 * - mode="processing": compact pulsing A-logo + running line
 * - mode="success": spring circular checkmark pop + expanding ripple ring
 */
export const AltCrewLoadingOverlay: React.FC<AltCrewLoadingOverlayProps> = ({
  visible,
  mode = 'loading',
  title,
  subtitle,
}) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.96)).current;
  const pulse = useRef(new Animated.Value(0.92)).current;
  const checkScale = useRef(new Animated.Value(0.35)).current;
  const rippleScale = useRef(new Animated.Value(0.8)).current;
  const rippleOpacity = useRef(new Animated.Value(0.6)).current;
  const barTranslate = useRef(new Animated.Value(-80)).current;

  useEffect(() => {
    if (!visible) {
      opacity.setValue(0);
      return;
    }

    opacity.setValue(0);
    scale.setValue(0.96);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const barLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(barTranslate, {
          toValue: 180,
          duration: 950,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(barTranslate, {
          toValue: -80,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    barLoop.start();

    let pulseLoop: Animated.CompositeAnimation | undefined;
    if (mode === 'processing') {
      pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1.06,
            duration: 550,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 0.92,
            duration: 550,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      pulseLoop.start();
    }

    if (mode === 'success') {
      checkScale.setValue(0.35);
      rippleScale.setValue(0.8);
      rippleOpacity.setValue(0.6);
      Animated.spring(checkScale, {
        toValue: 1,
        friction: 6,
        tension: 130,
        useNativeDriver: true,
      }).start();
      Animated.parallel([
        Animated.timing(rippleScale, {
          toValue: 2.0,
          duration: 750,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(rippleOpacity, {
          toValue: 0,
          duration: 750,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    }

    return () => {
      barLoop.stop();
      if (pulseLoop) pulseLoop.stop();
    };
  }, [barTranslate, checkScale, mode, opacity, pulse, rippleOpacity, rippleScale, scale, visible]);

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="auto"
      style={[
        styles.backdrop,
        {
          opacity,
        },
      ]}
    >
      <Animated.View style={[styles.centerCol, { transform: [{ scale }] }]}>
        {mode === 'loading' && (
          <AltCrewLogoCollageWindow size={142} maskColor={HOST_COLORS.black} />
        )}

        {mode === 'processing' && (
          <Animated.View style={{ transform: [{ scale: pulse }] }}>
            <AltCrewLogo showText={false} size={76} textColor={HOST_COLORS.paper} />
          </Animated.View>
        )}

        {mode === 'success' && (
          <View style={styles.checkWrap}>
            <Animated.View
              style={[
                styles.rippleRing,
                {
                  opacity: rippleOpacity,
                  transform: [{ scale: rippleScale }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.checkCircle,
                {
                  transform: [{ scale: checkScale }],
                },
              ]}
            >
              <Ionicons name="checkmark" size={38} color={HOST_COLORS.black} />
            </Animated.View>
          </View>
        )}

        {(mode === 'loading' || mode === 'processing') && (
          <View style={styles.track}>
            <Animated.View
              style={[
                styles.bar,
                {
                  transform: [{ translateX: barTranslate }],
                },
              ]}
            />
          </View>
        )}

        {title ? <Text style={styles.title}>{title}</Text> : null}
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: HOST_COLORS.black,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    paddingHorizontal: 32,
  },
  centerCol: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    width: 180,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(243,244,242,0.16)',
    overflow: 'hidden',
    marginTop: 28,
  },
  bar: {
    width: 78,
    height: 3,
    borderRadius: 2,
    backgroundColor: HOST_COLORS.paper,
  },
  checkWrap: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  rippleRing: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    borderColor: HOST_COLORS.paper,
  },
  checkCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: 22,
    fontFamily: HOST_FONTS.heading,
    fontSize: 28,
    color: HOST_COLORS.paper,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  subtitle: {
    marginTop: 8,
    fontFamily: HOST_FONTS.regular,
    fontSize: 14,
    color: HOST_COLORS.grey,
    textAlign: 'center',
    lineHeight: 20,
  },
});
