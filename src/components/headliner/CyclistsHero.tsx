import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, {
  Rect,
  Circle,
  Polygon,
  Path,
  G,
} from 'react-native-svg';
import { colors } from '../../theme/headliner';
import { Starburst } from './Starburst';

export interface CyclistsHeroProps {
  width?: number;
  height?: number;
  style?: ViewStyle;
}

export const CyclistsHero: React.FC<CyclistsHeroProps> = ({
  width = 390,
  height = 340,
  style,
}) => {
  // Generate dot grid for halftone pattern in the sky and hills
  const skyDots: Array<{ cx: number; cy: number; r: number }> = [];
  for (let y = 10; y < 240; y += 14) {
    for (let x = 10; x < width; x += 14) {
      const r = Math.max(1, 3.5 - Math.abs(y - 120) / 60);
      skyDots.push({ cx: x, cy: y, r });
    }
  }

  return (
    <View style={[styles.container, { width, height }, style]}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Rect x="0" y="0" width={width} height={height} fill={colors.black} />

        {/* Halftone sky dots */}
        <G opacity={0.65}>
          {skyDots.map((dot, idx) => (
            <Circle key={idx} cx={dot.cx} cy={dot.cy} r={dot.r} fill={colors.cream} />
          ))}
        </G>

        {/* Big cream Sun/Moon in background */}
        <Circle cx={width * 0.58} cy="180" r="74" fill={colors.cream} />

        {/* Background mountains */}
        <Polygon
          points={`0,260 90,200 180,250 280,190 ${width},270 ${width},${height} 0,${height}`}
          fill="#1C1C1E"
        />

        {/* Foreground mountain ridge (black hill) */}
        <Path
          d={`M 0 270 Q ${width * 0.4} 245 ${width * 0.75} 255 T ${width} 270 L ${width} ${height} L 0 ${height} Z`}
          fill={colors.black}
        />

        {/* Cyclist 1 (Left - Small/Trailing Cyclist) */}
        <G transform={`translate(${width * 0.36}, 190) scale(0.75)`}>
          {/* Wheels */}
          <Circle cx="12" cy="40" r="12" stroke={colors.black} strokeWidth="3" fill="none" />
          <Circle cx="50" cy="40" r="12" stroke={colors.black} strokeWidth="3" fill="none" />
          {/* Frame */}
          <Path d="M 12 40 L 30 40 L 46 26 L 30 26 Z" stroke={colors.black} strokeWidth="3.5" fill="none" />
          <Path d="M 30 40 L 26 20" stroke={colors.black} strokeWidth="3.5" />
          <Path d="M 50 40 L 44 20" stroke={colors.black} strokeWidth="3.5" />
          {/* Rider */}
          <Circle cx="34" cy="6" r="5" fill={colors.black} />
          <Path d="M 34 11 L 30 24 L 38 32" stroke={colors.black} strokeWidth="4" strokeLinecap="round" />
          <Path d="M 30 18 L 44 20" stroke={colors.black} strokeWidth="3" strokeLinecap="round" />
        </G>

        {/* Cyclist 2 (Right - Lead Cyclist) */}
        <G transform={`translate(${width * 0.52}, 175) scale(0.95)`}>
          {/* Wheels */}
          <Circle cx="14" cy="42" r="14" stroke={colors.black} strokeWidth="3.5" fill="none" />
          <Circle cx="56" cy="42" r="14" stroke={colors.black} strokeWidth="3.5" fill="none" />
          {/* Frame */}
          <Path d="M 14 42 L 34 42 L 52 26 L 34 26 Z" stroke={colors.black} strokeWidth="4" fill="none" />
          <Path d="M 34 42 L 30 20" stroke={colors.black} strokeWidth="4" />
          <Path d="M 56 42 L 50 18" stroke={colors.black} strokeWidth="4" />
          {/* Rider */}
          <Circle cx="38" cy="4" r="5.5" fill={colors.black} />
          <Path d="M 38 9 L 34 24 L 42 34" stroke={colors.black} strokeWidth="4.5" strokeLinecap="round" />
          <Path d="M 34 18 L 50 20" stroke={colors.black} strokeWidth="3.5" strokeLinecap="round" />
        </G>

        {/* Ground dots */}
        <G opacity={0.35}>
          {skyDots
            .filter((d) => d.cy > 290)
            .map((dot, idx) => (
              <Circle key={idx} cx={dot.cx} cy={dot.cy} r={1.5} fill={colors.cream} />
            ))}
        </G>
      </Svg>

      {/* 2 MIN Starburst badge overlay in top right */}
      <View style={styles.starburstBadge}>
        <Starburst text="2 MIN" size={105} />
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
