import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, rotations, typography } from '../../theme/headliner';

export interface RibbonProps {
  text: string;
  width?: number;
  height?: number;
  color?: string;
  textColor?: string;
  rotation?: string;
  style?: ViewStyle;
}

export const Ribbon: React.FC<RibbonProps> = ({
  text = 'HOST MODE',
  width = 118,
  height = 32,
  color = colors.orange,
  textColor = colors.black,
  rotation = rotations.ribbon,
  style,
}) => {
  // SVG ticket / ribbon path with sawtooth edges
  const toothDepth = 6;
  const teethCount = 3;
  const toothHeight = height / teethCount;

  // 1. Top edge: from (0, 0) to (width, 0)
  let path = `M 0 0 L ${width} 0`;

  // 2. Right edge (going down from y=0 to y=height with sawtooth inward notches)
  for (let i = 0; i < teethCount; i++) {
    const yMid = (i + 0.5) * toothHeight;
    const yEnd = (i + 1) * toothHeight;
    path += ` L ${width - toothDepth} ${yMid} L ${width} ${yEnd}`;
  }

  // 3. Bottom edge: from (width, height) to (0, height)
  path += ` L 0 ${height}`;

  // 4. Left edge (going up from y=height to y=0 with sawtooth inward notches)
  for (let i = teethCount - 1; i >= 0; i--) {
    const yMid = (i + 0.5) * toothHeight;
    const yStart = i * toothHeight;
    path += ` L ${toothDepth} ${yMid} L 0 ${yStart}`;
  }

  path += ' Z';
  const pathD = path;

  return (
    <View
      style={[
        styles.wrapper,
        {
          width,
          height,
          transform: [{ rotate: rotation }],
        },
        style,
      ]}
      pointerEvents="none"
    >
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Path d={pathD} fill={color} />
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
    paddingHorizontal: 8,
  },
  text: {
    fontFamily: typography.chip.fontFamily,
    fontSize: 16,
    lineHeight: 18,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.black, // explicit fallback so Android doesn't render white
  },
});
