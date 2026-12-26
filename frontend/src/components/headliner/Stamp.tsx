import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, rotations, typography } from '../../theme/headliner';

export interface StampProps {
  text?: string;
  width?: number;
  height?: number;
  color?: string;
  textColor?: string;
  rotation?: string;
  style?: ViewStyle;
}

export const Stamp: React.FC<StampProps> = ({
  text = 'FILLED IN',
  width = 96,
  height = 28,
  color = colors.pink,
  textColor = colors.black,
  rotation = rotations.stamp,
  style,
}) => {
  const toothDepth = 4;
  const teethCount = 4;
  const toothHeight = height / teethCount;

  // Top edge: from (0,0) to (width, 0)
  let pathD = `M 0 0 L ${width} 0`;

  // Right edge: teeth going down from y=0 to y=height
  for (let i = 0; i < teethCount; i++) {
    const yMid = (i + 0.5) * toothHeight;
    const yEnd = (i + 1) * toothHeight;
    pathD += ` L ${width - toothDepth} ${yMid} L ${width} ${yEnd}`;
  }

  // Bottom edge: to (0, height)
  pathD += ` L 0 ${height}`;

  // Left edge: teeth going up from y=height to y=0
  for (let i = teethCount - 1; i >= 0; i--) {
    const yMid = (i + 0.5) * toothHeight;
    const yEnd = i * toothHeight;
    pathD += ` L ${toothDepth} ${yMid} L 0 ${yEnd}`;
  }

  pathD += ' Z';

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
    paddingHorizontal: 6,
  },
  text: {
    fontFamily: typography.chip.fontFamily,
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 14,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
