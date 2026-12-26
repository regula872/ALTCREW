import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';

export interface AppTextProps extends TextProps {
  /**
   * Maximum font scaling multiplier for system accessibility font sizing.
   * Defaults to 1.35 to cap extreme 200% scaling and prevent layout clipping.
   */
  maxFontSizeMultiplier?: number;
}

/**
 * Accessible Text component that respects system accessibility font scaling
 * while applying a safe maximum cap (1.35x) to avoid text blowout and layout overlap.
 * Automatically applies tail ellipsizing on single-line text.
 */
export const AppText: React.FC<AppTextProps> = ({
  children,
  style,
  numberOfLines,
  ellipsizeMode = 'tail',
  maxFontSizeMultiplier = 1.35,
  allowFontScaling = true,
  ...rest
}) => {
  return (
    <Text
      style={style}
      numberOfLines={numberOfLines}
      ellipsizeMode={ellipsizeMode}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      allowFontScaling={allowFontScaling}
      {...rest}
    >
      {children}
    </Text>
  );
};
