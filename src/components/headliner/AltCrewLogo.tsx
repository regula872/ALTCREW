import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, fonts } from '../../theme/headliner';

export interface AltCrewLogoProps {
  height?: number;
  size?: number;
  textColor?: string;
  showText?: boolean;
  style?: ViewStyle;
}

export const AltCrewLogo: React.FC<AltCrewLogoProps> = ({
  height,
  size = 28,
  textColor = colors.cream,
  showText = true,
  style,
}) => {
  const actualSize = height || size;
  const fontSize = Math.round(actualSize * 0.78);

  return (
    <View style={[styles.container, style]}>
      {/* Authentic AltCrew Pebble Emblem */}
      <Svg width={actualSize} height={actualSize} viewBox="0 0 100 100" fill="none">
        <Path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M 50 12 C 62 12 73 28 81 48 C 89 67 92 82 78 88 C 65 93 54 84 46 84 C 38 84 27 93 14 86 C 1 78 7 60 17 41 C 27 23 38 12 50 12 Z M 56 34 C 64 36 67 47 63 58 C 59 69 50 76 43 74 C 36 72 34 61 38 50 C 42 39 49 32 56 34 Z"
          fill={textColor}
        />
      </Svg>

      {showText && (
        <View style={styles.textRow}>
          <Text style={[styles.brandText, { color: textColor, fontSize }]}>
            altcr
          </Text>
          <Text style={[styles.brandItalicE, { color: textColor, fontSize }]}>
            e
          </Text>
          <Text style={[styles.brandStylizedW, { color: textColor, fontSize }]}>
            w
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandText: {
    fontFamily: fonts.text800,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  brandItalicE: {
    fontFamily: fonts.text800,
    fontWeight: '800',
    fontStyle: 'italic',
    transform: [{ skewX: '-10deg' }],
  },
  brandStylizedW: {
    fontFamily: fonts.text800,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 0.2,
  },
});

