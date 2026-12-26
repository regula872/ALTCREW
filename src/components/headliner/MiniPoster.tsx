import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Rect, Circle, Polygon, Path, Defs, Pattern } from 'react-native-svg';
import { colors, radius } from '../../theme/headliner';

export type MiniPosterColor =
  | 'cobalt'
  | 'green'
  | 'orange'
  | 'pink'
  | 'black'
  | 'grey';

export interface MiniPosterProps {
  color?: MiniPosterColor;
  width?: number;
  height?: number;
  style?: ViewStyle;
}

export const MiniPoster: React.FC<MiniPosterProps> = ({
  color = 'cobalt',
  width = 72,
  height = 80,
  style,
}) => {
  const getBackgroundColor = (): string => {
    switch (color) {
      case 'cobalt':
        return colors.cobalt;
      case 'green':
        return colors.green;
      case 'orange':
        return colors.orange;
      case 'pink':
        return colors.pink;
      case 'black':
        return colors.black;
      case 'grey':
        return colors.blueGrey;
      default:
        return colors.cobalt;
    }
  };

  const bg = getBackgroundColor();

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height,
          backgroundColor: bg,
        },
        style,
      ]}
      pointerEvents="none"
    >
      <Svg width={width} height={height} viewBox="0 0 72 80">
        {color === 'cobalt' && (
          <>
            {/* Halftone sun/moon in cobalt poster */}
            <Circle cx="36" cy="36" r="14" fill="#000000" />
            {/* Sun rays or concentric dots */}
            <Circle cx="36" cy="36" r="18" stroke="#FFFFFF" strokeWidth="1" strokeDasharray="2,3" fill="none" />
            <Circle cx="36" cy="36" r="22" stroke="#FFFFFF" strokeWidth="1" strokeDasharray="2,4" fill="none" />
            {/* White mountain peak in front */}
            <Polygon points="0,58 26,44 42,54 72,38 72,80 0,80" fill={colors.cream} />
          </>
        )}

        {color === 'orange' && (
          <>
            {/* Dotted pattern in orange sky */}
            <Circle cx="12" cy="12" r="1.5" fill="#000" />
            <Circle cx="24" cy="12" r="1.5" fill="#000" />
            <Circle cx="36" cy="12" r="1.5" fill="#000" />
            <Circle cx="48" cy="12" r="1.5" fill="#000" />
            <Circle cx="60" cy="12" r="1.5" fill="#000" />
            <Circle cx="18" cy="20" r="1.5" fill="#000" />
            <Circle cx="30" cy="20" r="1.5" fill="#000" />
            <Circle cx="42" cy="20" r="1.5" fill="#000" />
            <Circle cx="54" cy="20" r="1.5" fill="#000" />
            <Circle cx="12" cy="28" r="1.5" fill="#000" />
            <Circle cx="24" cy="28" r="1.5" fill="#000" />
            <Circle cx="36" cy="28" r="1.5" fill="#000" />
            <Circle cx="48" cy="28" r="1.5" fill="#000" />
            <Circle cx="60" cy="28" r="1.5" fill="#000" />
            {/* Black mountain peak in front */}
            <Polygon points="0,62 20,40 38,50 64,34 72,42 72,80 0,80" fill="#000000" />
          </>
        )}

        {color !== 'cobalt' && color !== 'orange' && (
          <Polygon points="0,55 24,35 48,50 72,30 72,80 0,80" fill="#000000" />
        )}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.miniPoster,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
