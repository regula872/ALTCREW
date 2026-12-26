import React from 'react';
import {
  TouchableOpacity,
  View,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { colors, radius, borders } from '../../theme/headliner';

export interface SwitchProps {
  value: boolean;
  onValueChange: (val: boolean) => void;
  accessibilityLabel?: string;
  style?: ViewStyle;
}

export const Switch: React.FC<SwitchProps> = ({
  value,
  onValueChange,
  accessibilityLabel = 'Toggle switch',
  style,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.track,
        value ? styles.trackActive : styles.trackInactive,
        style,
      ]}
    >
      <View
        style={[
          styles.thumb,
          value ? styles.thumbActive : styles.thumbInactive,
        ]}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  track: {
    width: 52,
    height: 32,
    borderRadius: radius.pill,
    borderWidth: borders.standard,
    borderColor: colors.black,
    padding: 2,
    justifyContent: 'center',
  },
  trackActive: {
    backgroundColor: colors.orange,
  },
  trackInactive: {
    backgroundColor: colors.cream,
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: colors.black,
  },
  thumbActive: {
    alignSelf: 'flex-end',
  },
  thumbInactive: {
    alignSelf: 'flex-start',
  },
});
