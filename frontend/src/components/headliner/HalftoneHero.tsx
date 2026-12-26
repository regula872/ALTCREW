import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, {
  Rect,
  Circle,
  Polygon,
  Path,
  Defs,
  Pattern,
  Mask,
  G,
} from 'react-native-svg';
import { colors } from '../../theme/headliner';
import { Starburst } from './Starburst';

export interface HalftoneHeroProps {
  width?: number;
  height?: number;
  style?: ViewStyle;
  starburstText?: string;
}

export const HalftoneHero: React.FC<HalftoneHeroProps> = ({
  width = 390,
  height = 360,
  style,
  starburstText = 'FREE TO\nSTART',
}) => {
  // Generate dot grid for halftone pattern in the sky and hills
  const skyDots: Array<{ cx: number; cy: number; r: number }> = [];
  for (let y = 10; y < 240; y += 14) {
    for (let x = 10; x < width; x += 14) {
      // Density increases towards middle
      const distFromCenter = Math.abs(x - width / 2);
      const r = Math.max(1, 3.5 - Math.abs(y - 120) / 60);
      skyDots.push({ cx: x, cy: y, r });
    }
  }

  return (
    <View style={[styles.container, { width, height }, style]}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {/* Black background */}
        <Rect x="0" y="0" width={width} height={height} fill={colors.black} />

        {/* Halftone sky dots */}
        <G opacity={0.65}>
          {skyDots.map((dot, idx) => (
            <Circle key={idx} cx={dot.cx} cy={dot.cy} r={dot.r} fill={colors.cream} />
          ))}
        </G>

        {/* Big cream Sun/Moon */}
        <Circle cx={width * 0.58} cy="180" r="74" fill={colors.cream} />

        {/* Background mountains (patterned) */}
        <Polygon
          points={`0,260 90,200 180,250 280,190 ${width},270 ${width},${height} 0,${height}`}
          fill="#1C1C1E"
        />

        {/* Foreground mountain ridge (black hill) */}
        <Path
          d={`M 0 280 Q ${width * 0.4} 240 ${width * 0.75} 255 T ${width} 275 L ${width} ${height} L 0 ${height} Z`}
          fill={colors.black}
        />

        {/* Runner 1 (Silhouetted figure running right) */}
        <G transform={`translate(${width * 0.44}, 185) scale(0.85)`}>
          {/* Head */}
          <Circle cx="12" cy="6" r="5" fill={colors.black} />
          {/* Torso */}
          <Path d="M 12 11 L 15 28" stroke={colors.black} strokeWidth="4" strokeLinecap="round" />
          {/* Arms */}
          <Path d="M 6 15 L 14 18 L 22 13" stroke={colors.black} strokeWidth="3" strokeLinecap="round" />
          {/* Legs */}
          <Path d="M 15 28 L 8 40 L 4 48" stroke={colors.black} strokeWidth="3.5" strokeLinecap="round" />
          <Path d="M 15 28 L 22 38 L 26 44" stroke={colors.black} strokeWidth="3.5" strokeLinecap="round" />
        </G>

        {/* Runner 2 (Lead runner) */}
        <G transform={`translate(${width * 0.58}, 170) scale(1.0)`}>
          <Circle cx="12" cy="6" r="5.5" fill={colors.black} />
          <Path d="M 12 11 L 16 30" stroke={colors.black} strokeWidth="4.5" strokeLinecap="round" />
          <Path d="M 4 16 L 14 20 L 24 14" stroke={colors.black} strokeWidth="3.5" strokeLinecap="round" />
          <Path d="M 16 30 L 8 42 L 2 52" stroke={colors.black} strokeWidth="4" strokeLinecap="round" />
          <Path d="M 16 30 L 25 40 L 30 46" stroke={colors.black} strokeWidth="4" strokeLinecap="round" />
        </G>

        {/* Runner 3 (Trailing runner) */}
        <G transform={`translate(${width * 0.74}, 190) scale(0.8)`}>
          <Circle cx="12" cy="6" r="5" fill={colors.black} />
          <Path d="M 12 11 L 15 28" stroke={colors.black} strokeWidth="4" strokeLinecap="round" />
          <Path d="M 6 15 L 14 18 L 20 14" stroke={colors.black} strokeWidth="3" strokeLinecap="round" />
          <Path d="M 15 28 L 10 40 L 6 48" stroke={colors.black} strokeWidth="3.5" strokeLinecap="round" />
          <Path d="M 15 28 L 22 38 L 26 44" stroke={colors.black} strokeWidth="3.5" strokeLinecap="round" />
        </G>

        {/* Bottom subtle dots in ground */}
        <G opacity={0.35}>
          {skyDots
            .filter((d) => d.cy > 290)
            .map((dot, idx) => (
              <Circle key={idx} cx={dot.cx} cy={dot.cy} r={1.5} fill={colors.cream} />
            ))}
        </G>
      </Svg>

      {/* FREE TO START / JOIN Starburst badge overlay in top right */}
      <View style={styles.starburstBadge}>
        <Starburst text={starburstText} size={105} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.black,
  },
  starburstBadge: {
    position: 'absolute',
    top: 24,
    right: 18,
    zIndex: 10,
  },
});
