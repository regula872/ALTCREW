import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, radius, rotations, typography, borders } from '../../theme/headliner';

export interface StickerProps {
  text: string;
  color?: string;
  textColor?: string;
  rotation?: string;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Sticker: React.FC<StickerProps> = ({
  text,
  color = colors.orange,
  textColor = colors.black,
  rotation = rotations.sticker,
  style,
  textStyle,
}) => {
  return (
    <View
      style={[
        styles.sticker,
        {
          backgroundColor: color,
          transform: [{ rotate: rotation }],
        },
        style,
      ]}
      pointerEvents="none"
    >
      <Text
        style={[
          styles.text,
          { color: textColor },
          textStyle,
        ]}
      >
        {text}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  sticker: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.card / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: borders.standard,
    borderColor: colors.black,
  },
  text: {
    fontFamily: typography.chip.fontFamily,
    fontSize: 13,
    lineHeight: 15,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.black, // explicit fallback so Android doesn't render white
  },
});
