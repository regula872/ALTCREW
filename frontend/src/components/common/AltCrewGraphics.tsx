import React from 'react';
import { View, Text, StyleSheet, ViewStyle, Image } from 'react-native';
import Svg, { Rect, Circle, Path, G, Polygon, Line } from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';

const ALTCrewLogoSource = require('../../../assets/altcrew_logo.png');

/**
 * Official AltCrew Icon
 * Organic rounded triangular pebble emblem with tilted central loop
 */
export const AltCrewIcon: React.FC<{ size?: number; style?: ViewStyle }> = ({
  size = 28,
  style,
}) => {
  return (
    <View style={style}>
      <Image
        source={ALTCrewLogoSource}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    </View>
  );
};

/**
 * Official AltCrew Brand Logo
 * Features the authentic Alt Crew pebble emblem with modern cream wordmark
 */
export const AltCrewLogo: React.FC<{
  size?: number;
  showText?: boolean;
  style?: ViewStyle;
  textColor?: string;
}> = ({
  size = 28,
  showText = true,
  style,
  textColor = '#FFF2DC',
}) => {
  if (showText) {
    const fontSize = Math.round(size * 0.76);
    return (
      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: Math.round(size * 0.28) }, style]}>
        <Image
          source={ALTCrewLogoSource}
          style={{ width: size, height: size }}
          resizeMode="contain"
        />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text
            style={{
              fontSize,
              fontWeight: '800',
              color: textColor,
              letterSpacing: -0.4,
            }}
          >
            altcr
          </Text>
          <Text
            style={{
              fontSize,
              fontWeight: '800',
              fontStyle: 'italic',
              color: textColor,
              transform: [{ skewX: '-10deg' }],
            }}
          >
            e
          </Text>
          <Text
            style={{
              fontSize,
              fontWeight: '900',
              fontStyle: 'italic',
              color: textColor,
              letterSpacing: 0.2,
            }}
          >
            w
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={style}>
      <Image
        source={ALTCrewLogoSource}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    </View>
  );
};

/**
 * Page 1 Exact Halftone Runners Hero Illustration:
 * - Halftone stipple dot background
 * - Cream glowing moon in center
 * - Mountain peaks behind
 * - Rolling black hill
 * - Three dynamic running silhouettes
 */
export const Page1HeroIllustration: React.FC<{ height?: number; style?: ViewStyle }> = ({
  height = 190,
  style,
}) => {
  return (
    <View style={[{ height, width: '100%', overflow: 'hidden', backgroundColor: '#08090C' }, style]}>
      <Svg width="100%" height={height} viewBox="0 0 360 190" preserveAspectRatio="xMidYMid meet">
        {/* Halftone Dot Matrix in Sky */}
        <G opacity="0.4">
          {Array.from({ length: 14 }).map((_, r) =>
            Array.from({ length: 42 }).map((__, c) => {
              const cx = c * 8.5 + 4;
              const cy = r * 8.5 + 4;
              const distFromCenter = Math.hypot(cx - 180, cy - 80);
              const rSize = Math.max(0.6, 2.2 - distFromCenter * 0.012);
              return <Circle key={`sky-${r}-${c}`} cx={cx} cy={cy} r={rSize} fill="#FFFFFF" />;
            })
          )}
        </G>

        {/* Mountain Peaks with diagonal hatch lines */}
        {/* Left Mountain */}
        <Path d="M-20,150 L50,85 L140,150 Z" fill="#0D1017" />
        <G opacity="0.3">
          {Array.from({ length: 10 }).map((_, i) => (
            <Line
              key={`mtn-l-${i}`}
              x1={10 + i * 10}
              y1={140}
              x2={50 + (i - 5) * 5}
              y2={95 + i * 4}
              stroke="#FFFFFF"
              strokeWidth="1"
            />
          ))}
        </G>

        {/* Right Mountain */}
        <Path d="M220,150 L310,80 L380,150 Z" fill="#0D1017" />
        <G opacity="0.3">
          {Array.from({ length: 10 }).map((_, i) => (
            <Line
              key={`mtn-r-${i}`}
              x1={230 + i * 12}
              y1={140}
              x2={305 + (i - 5) * 6}
              y2={90 + i * 4}
              stroke="#FFFFFF"
              strokeWidth="1"
            />
          ))}
        </G>

        {/* Glowing Cream Moon in Center */}
        <Circle cx="180" cy="88" r="54" fill="#FFF2DC" />

        {/* Stipple Halftone dots texture on bottom of moon */}
        <G opacity="0.2">
          {Array.from({ length: 6 }).map((_, r) =>
            Array.from({ length: 14 }).map((__, c) => {
              const cx = 135 + c * 7;
              const cy = 80 + r * 7;
              if (Math.hypot(cx - 180, cy - 88) <= 52) {
                return <Circle key={`moon-${r}-${c}`} cx={cx} cy={cy} r="1.5" fill="#08090C" />;
              }
              return null;
            })
          )}
        </G>

        {/* Rolling Black Hill (Foreground) */}
        <Path
          d="M-20,135 Q180,95 380,135 L380,195 L-20,195 Z"
          fill="#08090C"
        />

        {/* --- THREE RUNNING HUMAN SILHOUETTES --- */}

        {/* 1. Left Runner (running up hill to the right) */}
        <G fill="#000000">
          {/* Head */}
          <Circle cx="120" cy="98" r="6" />
          {/* Torso */}
          <Path d="M117,105 L124,118 L128,116 L121,104 Z" />
          {/* Arms */}
          <Path d="M115,106 L108,114 L110,116 L117,109 Z" />
          <Path d="M123,107 L130,111 L129,114 L122,110 Z" />
          {/* Forward Right Leg */}
          <Path d="M123,118 L133,130 L137,129 L126,117 Z" />
          {/* Back Left Leg */}
          <Path d="M120,118 L112,124 L105,134 L108,135 L115,127 L122,119 Z" />
        </G>

        {/* 2. Center Runner (Mid-stride, crossing in front of cream moon) */}
        <G fill="#000000">
          {/* Head */}
          <Circle cx="186" cy="74" r="7.5" />
          {/* Torso leaning forward */}
          <Path d="M181,83 L190,99 L195,96 L186,81 Z" />
          {/* Arms pumping */}
          <Path d="M178,84 L168,93 L170,96 L180,88 Z" />
          <Path d="M189,85 L199,89 L198,93 L187,90 Z" />
          {/* Lead Leg (Knee bent forward) */}
          <Path d="M189,98 L201,114 L205,113 L194,97 Z" />
          {/* Back Leg (Extended backwards) */}
          <Path d="M185,98 L174,107 L164,120 L168,122 L178,111 L188,100 Z" />
        </G>

        {/* 3. Right Runner (running down hill to the right) */}
        <G fill="#000000">
          {/* Head */}
          <Circle cx="248" cy="102" r="5.5" />
          {/* Torso */}
          <Path d="M245,109 L251,121 L255,119 L249,108 Z" />
          {/* Arms */}
          <Path d="M243,110 L236,117 L238,119 L245,113 Z" />
          <Path d="M250,111 L257,114 L256,117 L249,114 Z" />
          {/* Forward Leg */}
          <Path d="M250,121 L258,131 L262,130 L253,120 Z" />
          {/* Back Leg */}
          <Path d="M247,121 L240,127 L235,135 L237,136 L243,129 L249,122 Z" />
        </G>
      </Svg>
    </View>
  );
};

/**
 * Sawtooth / Jagged Tape Ribbon Sticker
 * Exact reproduction of the "SHOW UP AT YOUR PACE" sticker with zig-zag notched ends!
 */
export const SawtoothRibbonSticker: React.FC<{
  text?: string;
  color?: string;
  textColor?: string;
  width?: number;
  height?: number;
  fontSize?: number;
  rotation?: string;
  style?: ViewStyle;
}> = ({
  text = 'SHOW UP AT YOUR PACE',
  color = '#FF5500',
  textColor = '#08090C',
  width = 270,
  height = 42,
  fontSize = 16,
  rotation = '-1.5deg',
  style,
}) => {
  const notch = Math.min(10, width * 0.04);
  const h = height;
  const w = width;
  const step = h / 6;
  const points = `
    ${notch},0 ${w - notch},0
    ${w},${step} ${w - notch},${step * 2} ${w},${step * 3} ${w - notch},${step * 4} ${w},${step * 5} ${w - notch},${h}
    ${notch},${h}
    0,${step * 5} ${notch},${step * 4} 0,${step * 3} ${notch},${step * 2} 0,${step} ${notch},0
  `;
  return (
    <View style={[{ width, height, transform: [{ rotate: rotation as any }], alignSelf: 'center', justifyContent: 'center' }, style]}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Polygon points={points} fill={color} />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }]}>
        <Text
          numberOfLines={1}
          style={[
            styles.ribbonText,
            { color: textColor, fontSize: fontSize, letterSpacing: 0.6 },
          ]}
        >
          {text}
        </Text>
      </View>
    </View>
  );
};

/**
 * 24-Point High-DPI Starburst Seal
 * Used in Check-in (State 1 and State 2), You're In (SEE YOU SUNDAY), and Badges
 */
export const StarburstSeal: React.FC<{
  size?: number;
  points?: number;
  color?: string;
  textColor?: string;
  text?: string;
  icon?: string;
  rotation?: string;
  innerRadiusRatio?: number;
  style?: ViewStyle;
}> = ({
  size = 180,
  points = 24,
  color = '#FF5500',
  textColor = '#08090C',
  text,
  icon,
  rotation = '0deg',
  innerRadiusRatio = 0.82,
  style,
}) => {
  const center = size / 2;
  const outerR = center * 0.94;
  const innerR = outerR * innerRadiusRatio;
  const total = points * 2;
  const polygonPoints = Array.from({ length: total })
    .map((_, i) => {
      const angle = (i * 360) / total;
      const rad = (angle * Math.PI) / 180;
      const r = i % 2 === 0 ? outerR : innerR;
      const x = center + r * Math.cos(rad);
      const y = center + r * Math.sin(rad);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          transform: [{ rotate: rotation as any }],
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Polygon points={polygonPoints} fill={color} />
      </Svg>
      <View
        style={[
          StyleSheet.absoluteFill,
          { alignItems: 'center', justifyContent: 'center', padding: 8 },
        ]}
      >
        {icon && (
          <Ionicons
            name={icon as any}
            size={size * 0.22}
            color={textColor}
            style={{ marginBottom: text ? 4 : 0 }}
          />
        )}
        {text && (
          <Text
            style={{
              color: textColor,
              fontSize: size * 0.11,
              fontWeight: '900',
              textAlign: 'center',
              letterSpacing: 0.5,
              lineHeight: size * 0.13,
              fontFamily: 'sans-serif-condensed',
            }}
          >
            {text}
          </Text>
        )}
      </View>
    </View>
  );
};

/**
 * Ultra-sharp High-DPI Vector QR Code
 */
export const VectorQRCode: React.FC<{
  code?: string;
  size?: number;
  color?: string;
  isExpired?: boolean;
  style?: ViewStyle;
}> = ({
  code,
  size = 110,
  color = '#08090C',
  isExpired = false,
  style,
}) => {
  const fillColor = isExpired ? '#9CA3AF' : color;

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          position: 'relative',
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      {code ? (
        <QRCode
          value={code}
          size={size}
          color={fillColor}
          backgroundColor="#FFFFFF"
        />
      ) : (
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="qr-code-outline" size={size * 0.62} color={fillColor} />
        </View>
      )}
      {isExpired && (
        <View
          style={{
            position: 'absolute',
            backgroundColor: '#DC2626',
            paddingHorizontal: 7,
            paddingVertical: 2.5,
            borderRadius: 5,
            borderWidth: 1,
            borderColor: '#FFFFFF',
            shadowColor: '#000',
            shadowOpacity: 0.35,
            shadowRadius: 3,
            elevation: 4,
          }}
        >
          <Text
            style={{
              color: '#FFFFFF',
              fontSize: 8.5,
              fontWeight: '900',
              letterSpacing: 1,
            }}
          >
            EXPIRED
          </Text>
        </View>
      )}
    </View>
  );
};

/**
 * Ultra-sharp High-DPI Vector Barcode
 */
export const VectorBarcode: React.FC<{
  width?: number;
  height?: number;
  color?: string;
  style?: ViewStyle;
}> = ({
  width = 240,
  height = 40,
  color = '#08090C',
  style,
}) => {
  const bars = [
    3,1,2,1,1,3,2,1,3,1,1,2,1,3,2,1,1,2,3,1,2,1,1,3,2,1,3,1,1,2,1,3,2,1,1,2,3,1,2,1,1,3
  ];
  const totalUnits = bars.reduce((a, b) => a + b, 0);
  const unitWidth = width / totalUnits;
  let currentX = 0;

  return (
    <View style={[{ width, height }, style]}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {bars.map((bar, i) => {
          const x = currentX;
          const isBlack = i % 2 === 0;
          currentX += bar * unitWidth;
          if (!isBlack) return null;
          return (
            <Rect
              key={`bar-${i}`}
              x={x}
              y={0}
              width={bar * unitWidth}
              height={height}
              fill={color}
            />
          );
        })}
      </Svg>
    </View>
  );
};

/**
 * TWO STEPS Jagged Starburst Seal
 * Exact reproduction of the seal in Page 2
 */
export const TwoStepsSeal: React.FC<{ style?: ViewStyle }> = ({ style }) => {
  // Generate 16-point starburst points
  const points = Array.from({ length: 32 })
    .map((_, i) => {
      const angle = (i * 360) / 32;
      const rad = (angle * Math.PI) / 180;
      const r = i % 2 === 0 ? 30 : 25;
      const x = 32 + r * Math.cos(rad);
      const y = 32 + r * Math.sin(rad);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <View style={[{ width: 64, height: 64, transform: [{ rotate: '5deg' }] }, style]}>
      <Svg width="64" height="64" viewBox="0 0 64 64">
        <Polygon points={points} fill="#C7D4DF" />
      </Svg>
      <View style={styles.sealTextOverlay}>
        <Text style={styles.sealText}>TWO{'\n'}STEPS</Text>
      </View>
    </View>
  );
};

/**
 * Background Halftone Dots for Text
 */
export const HalftoneTextBackground: React.FC<{ height?: number }> = ({ height = 110 }) => {
  return (
    <View style={[StyleSheet.absoluteFill, { height, overflow: 'hidden' }]} pointerEvents="none">
      <Svg width="100%" height={height} viewBox="0 0 340 110">
        <G opacity="0.25">
          {Array.from({ length: 12 }).map((_, r) =>
            Array.from({ length: 38 }).map((__, c) => (
              <Circle
                key={`txt-dot-${r}-${c}`}
                cx={c * 9 + 4}
                cy={r * 9 + 4}
                r={1.2}
                fill="#FFFFFF"
              />
            ))
          )}
        </G>
      </Svg>
    </View>
  );
};

/**
 * Generic Sticker Badges for other screens
 */
export const StickerBadge: React.FC<{
  text: string;
  variant?: 'orange' | 'pink' | 'blue' | 'yellow' | 'green';
  rotation?: string;
  style?: ViewStyle;
}> = ({
  text,
  variant = 'orange',
  rotation = '-1deg',
  style,
}) => {
  const getColors = () => {
    switch (variant) {
      case 'pink':
        return { bg: '#FFA1B2', text: '#08090C' };
      case 'blue':
        return { bg: '#CFE2FE', text: '#1E3A8A' };
      case 'yellow':
        return { bg: '#FACC15', text: '#08090C' };
      case 'green':
        return { bg: '#22C55E', text: '#FFFFFF' };
      case 'orange':
      default:
        return { bg: '#FF5500', text: '#FFFFFF' };
    }
  };

  const { bg, text: textColor } = getColors();

  return (
    <View
      style={[
        styles.stickerBase,
        {
          backgroundColor: bg,
          transform: [{ rotate: rotation as any }],
        },
        style,
      ]}
    >
      <Text style={[styles.stickerText, { color: textColor }]}>{text}</Text>
    </View>
  );
};

export const HalftoneRunnersGraphic: React.FC<{ height?: number; width?: string | number; style?: ViewStyle }> = ({
  height = 140,
  style,
}) => {
  return <Page1HeroIllustration height={height} style={style} />;
};

const styles = StyleSheet.create({
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoText: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: -1,
  },
  ribbonTextOverlay: {
    ...StyleSheet.absoluteFill as any,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ribbonText: {
    color: '#08090C',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.8,
    fontFamily: 'sans-serif-condensed',
  },
  stickerBase: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 3,
    alignSelf: 'flex-start',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 2,
  },
  stickerText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  sealTextOverlay: {
    ...StyleSheet.absoluteFill as any,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealText: {
    color: '#08090C',
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 13,
    letterSpacing: 0.5,
    fontFamily: 'sans-serif-condensed',
  },
});

/**
 * 100% Crisp Vector Kayak Illustration (replaces blurry raster thumbnail)
 */
export const VectorKayakIllustration: React.FC<{ width?: number; height?: number; style?: ViewStyle }> = ({
  width = 120,
  height = 70,
  style,
}) => {
  return (
    <View style={[{ width, height, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Svg width={width} height={height} viewBox="0 0 120 70" fill="none">
        {/* Soft Background Sun */}
        <Circle cx="60" cy="28" r="18" fill="#FFF2DC" opacity="0.9" />
        
        {/* Water Ripple Waves */}
        <Path d="M10,48 Q35,44 60,48 T110,48" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
        <Path d="M20,55 Q45,51 70,55 T100,55" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
        <Path d="M5,62 Q35,58 65,62 T115,62" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" opacity="0.4" />

        {/* Kayak Hull (Tapered sleek racing kayak) */}
        <Path
          d="M15,44 Q60,53 105,44 Q60,37 15,44 Z"
          fill="#FF5500"
          stroke="#08090C"
          strokeWidth="1.5"
        />
        {/* Cockpit opening */}
        <Path d="M48,43 Q60,46 72,43 Q60,41 48,43 Z" fill="#08090C" />

        {/* Kayaker Torso */}
        <Path
          d="M55,30 Q60,26 65,30 L64,43 L56,43 Z"
          fill="#08090C"
        />
        {/* Kayaker Cap & Head */}
        <Circle cx="60" cy="23" r="5" fill="#08090C" />
        <Path d="M56,22 Q60,20 64,22 L67,24 L60,24 Z" fill="#0284C7" />

        {/* Double-blade paddle */}
        <Line x1="38" y1="20" x2="82" y2="48" stroke="#08090C" strokeWidth="2" strokeLinecap="round" />
        {/* Left blade */}
        <Path d="M36,18 Q33,22 41,25 Z" fill="#FFF2DC" stroke="#08090C" strokeWidth="1" />
        {/* Right blade dipping in water */}
        <Path d="M79,43 Q87,46 84,50 Z" fill="#FFF2DC" stroke="#08090C" strokeWidth="1" />

        {/* Water Splash droplets */}
        <Circle cx="87" cy="42" r="1.5" fill="#38BDF8" />
        <Circle cx="90" cy="46" r="1" fill="#38BDF8" />
      </Svg>
    </View>
  );
};

/**
 * 100% Crisp Vector Athlete Avatar (replaces blurry 84px raster avatar)
 */
export const VectorAthleteAvatar: React.FC<{
  size?: number;
  name?: string;
  avatarColor?: string;
  gender?: string;
  style?: ViewStyle;
}> = ({
  size = 80,
  name = 'ATHLETE',
  avatarColor = '#FF5500',
  gender,
  style,
}) => {
  const initial = name ? name.trim().charAt(0).toUpperCase() : 'A';

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: avatarColor,
          borderWidth: 2,
          borderColor: '#FFF2DC',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        {/* Background Radial Glow */}
        <Circle cx="40" cy="40" r="38" fill={avatarColor} />
        {/* Stipple Dots on Avatar */}
        <G opacity="0.2">
          {Array.from({ length: 6 }).map((_, r) =>
            Array.from({ length: 6 }).map((__, c) => (
              <Circle
                key={`dot-${r}-${c}`}
                cx={15 + c * 10}
                cy={15 + r * 10}
                r="1.2"
                fill="#08090C"
              />
            ))
          )}
        </G>
        {/* Stylized Runner Silhouette */}
        {/* Torso */}
        <Path d="M30,76 Q40,48 50,76 Z" fill="#08090C" />
        {/* Head */}
        <Circle cx="40" cy="38" r="14" fill="#FFF2DC" stroke="#08090C" strokeWidth="2.5" />
        {/* Athletic Headband */}
        <Path d="M26,35 Q40,32 54,35 L54,39 Q40,36 26,39 Z" fill="#08090C" />
        {/* Cool modern runner shades / visor */}
        <Path d="M32,39 Q40,41 48,39 L47,44 Q40,46 33,44 Z" fill="#08090C" />
        {/* Initial Badge on Shoulder */}
        <Circle cx="40" cy="62" r="9" fill="#FFF2DC" stroke="#08090C" strokeWidth="1.5" />
      </Svg>
      {/* Monogram overlay on bottom chest */}
      <View style={{ position: 'absolute', bottom: size * 0.12 }}>
        <Text
          style={{
            fontSize: size * 0.16,
            fontWeight: '900',
            color: '#08090C',
            fontFamily: 'sans-serif-condensed',
          }}
        >
          {initial}
        </Text>
      </View>
    </View>
  );
};

/**
 * 100% Crisp Vector Crew Figures Illustration for Support/Sidebar
 */
export const VectorCrewFigures: React.FC<{
  width?: number;
  height?: number;
  style?: ViewStyle;
}> = ({
  width = 240,
  height = 130,
  style,
}) => {
  return (
    <View style={[{ width, height, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Svg width={width} height={height} viewBox="0 0 240 130" fill="none">
        {/* Ground Baseline */}
        <Line x1="10" y1="110" x2="230" y2="110" stroke="#3F3F46" strokeWidth="2" strokeDasharray="4 4" />

        {/* --- FIGURE 1: RUNNER (LEFT) --- */}
        <G transform="translate(30, 20)">
          {/* Head & Athletic Cap */}
          <Circle cx="20" cy="18" r="7" fill="#FFF2DC" stroke="#08090C" strokeWidth="1.5" />
          <Path d="M15,16 Q20,13 27,16 L31,17 L25,19 Z" fill="#FF5500" />
          {/* Torso */}
          <Line x1="20" y1="25" x2="24" y2="52" stroke="#FFF2DC" strokeWidth="3" strokeLinecap="round" />
          {/* Left Arm driving forward */}
          <Path d="M21,30 L32,38 L38,32" stroke="#FFF2DC" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Right Arm pumping back */}
          <Path d="M21,30 L10,38 L4,34" stroke="#FFF2DC" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Front Leg in stride */}
          <Path d="M24,52 L36,66 L44,85" stroke="#FFF2DC" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Back Leg pushing off ground */}
          <Path d="M24,52 L8,64 L2,78" stroke="#FFF2DC" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </G>

        {/* --- FIGURE 2: CREW PACER CELEBRATING (CENTER) --- */}
        <G transform="translate(100, 10)">
          {/* Head & Headband */}
          <Circle cx="20" cy="16" r="7" fill="#FFA1B2" stroke="#08090C" strokeWidth="1.5" />
          <Line x1="13" y1="15" x2="27" y2="15" stroke="#08090C" strokeWidth="2" />
          {/* Torso */}
          <Line x1="20" y1="23" x2="20" y2="55" stroke="#FFF2DC" strokeWidth="3.5" strokeLinecap="round" />
          {/* Both Arms raised celebrating */}
          <Path d="M20,30 L8,18 L4,6" stroke="#FFF2DC" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <Path d="M20,30 L32,18 L36,6" stroke="#FFF2DC" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          {/* Legs standing ready */}
          <Path d="M20,55 L10,78 L6,95" stroke="#FFF2DC" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Path d="M20,55 L30,78 L34,95" stroke="#FFF2DC" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Whistle / Stopwatch necklace */}
          <Circle cx="20" cy="38" r="3.5" fill="#FF5500" />
        </G>

        {/* --- FIGURE 3: STRETCHING ATHLETE (RIGHT) --- */}
        <G transform="translate(170, 22)">
          {/* Head */}
          <Circle cx="16" cy="16" r="7" fill="#B4C6CF" stroke="#08090C" strokeWidth="1.5" />
          {/* Torso leaning */}
          <Line x1="16" y1="23" x2="22" y2="50" stroke="#FFF2DC" strokeWidth="3" strokeLinecap="round" />
          {/* Arms holding water bottle */}
          <Path d="M18,30 L28,38 L25,46" stroke="#FFF2DC" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Rect x="26" y="44" width="6" height="12" rx="2" fill="#0284C7" />
          {/* Left leg lunging forward */}
          <Path d="M22,50 L34,65 L36,83" stroke="#FFF2DC" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Right leg extended in stretch */}
          <Path d="M22,50 L8,68 L-2,83" stroke="#FFF2DC" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </G>
      </Svg>
    </View>
  );
};

/**
 * Authentic AltCrew Vector Sneaker Graphic
 * Modern line-art profile of a lightweight athletic running shoe with cushioned sole, laces and collar.
 */
export const VectorSneakerGraphic: React.FC<{
  width?: number;
  height?: number;
  color?: string;
  soleColor?: string;
  style?: ViewStyle;
}> = ({
  width = 46,
  height = 24,
  color = '#08090C',
  soleColor = '#FF6B00',
  style,
}) => {
  return (
    <View style={[{ width, height, justifyContent: 'center', alignItems: 'center' }, style]}>
      <Svg width={width} height={height} viewBox="0 0 54 28" fill="none">
        {/* Outsole and midsole cushioning */}
        <Path
          d="M4,22 C8,22 14,24 22,24 C34,24 46,23 50,21 C51,20.5 51,19 49,18 C46,17.5 35,17 24,17 C14,17 7,18 3,19 C2,19.5 2,21.5 4,22 Z"
          fill={soleColor}
          opacity={0.35}
        />
        <Path
          d="M3,22.5 C10,23 24,24 36,23.5 C46,23 51,21 51,20.5 C51,19.5 48,18 40,18 C30,18 16,18 4,19.5 C2,20 2,22 3,22.5 Z"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Sole flex grooves */}
        <Path d="M12,23 L14,19" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
        <Path d="M22,23.5 L23,18.5" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
        <Path d="M32,23.5 L33,18.5" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
        <Path d="M42,22.5 L43,18" stroke={color} strokeWidth="1.2" strokeLinecap="round" />

        {/* Upper contour */}
        <Path
          d="M4,19.5 C5,16 9,14 13,14 C15,14 16,11 18,8 C19,6 22,6 25,9 C28,12 32,14 38,15 C44,16 48,17 50,19"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Heel collar & counter */}
        <Path
          d="M13,14 C11,10 12,7 15,6 C16.5,5.5 17.5,6.5 18,8"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Lacing eyelets and tongue */}
        <Path d="M22,8 L20,11" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
        <Path d="M25,9 L23,12" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
        <Path d="M28,11 L26,14" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
        <Path d="M31,12.5 L30,15" stroke={color} strokeWidth="1.4" strokeLinecap="round" />

        {/* Athletic speed stripe / swoosh mark */}
        <Path
          d="M17,14 C24,15.5 32,16 39,15.2"
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <Path
          d="M19,16.5 C25,17.5 32,17.5 37,17"
          stroke={color}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
};

