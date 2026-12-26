import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { colors, rotations, typography } from '../../theme/headliner';

export interface StarburstProps {
  text?: string;
  size?: number;
  color?: string;
  textColor?: string;
  rotation?: string;
  style?: ViewStyle;
}

export const Starburst: React.FC<StarburstProps> = ({
  text = 'FREE TO\nSTART',
  size = 110,
  color = colors.orange,
  textColor = colors.black,
  rotation = rotations.starburst,
  style,
}) => {
  // Generate 16-point starburst polygon points
  const points: string[] = [];
  const numPoints = 16;
  const outerR = size / 2;
  const innerR = outerR * 0.82;
  const center = size / 2;

  for (let i = 0; i < numPoints * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / numPoints;
    const x = center + r * Math.sin(angle);
    const y = center - r * Math.cos(angle);
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          transform: [{ rotate: rotation }],
        },
        style,
      ]}
      pointerEvents="none"
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Polygon points={points.join(' ')} fill={color} />
      </Svg>
      <View style={StyleSheet.absoluteFill}>
        <View style={styles.textContainer}>
          <Text style={[styles.text, { color: textColor }]}>
            {text}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  text: {
    fontFamily: typography.posterMd.fontFamily,
    fontSize: 16,
    lineHeight: 16,
    textAlign: 'center',
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
});
