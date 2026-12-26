import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { colors, radius, typography, borders } from '../../theme/headliner';

export interface SegmentedProps {
  options: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  style?: ViewStyle;
}

export const Segmented: React.FC<SegmentedProps> = ({
  options,
  selectedIndex,
  onSelect,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      {options.map((option, index) => {
        const isSelected = index === selectedIndex;
        return (
          <TouchableOpacity
            key={index}
            onPress={() => onSelect(index)}
            activeOpacity={0.8}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            style={[
              styles.segment,
              isSelected ? styles.segmentSelected : styles.segmentUnselected,
            ]}
          >
            <Text
              style={[
                styles.text,
                isSelected ? styles.textSelected : styles.textUnselected,
              ]}
            >
              {option.toUpperCase()}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.cream,
    borderRadius: radius.pill,
    padding: 3,
    borderWidth: borders.standard,
    borderColor: colors.black,
  },
  segment: {
    flex: 1,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentSelected: {
    backgroundColor: colors.orange,
    borderWidth: borders.standard,
    borderColor: colors.black,
  },
  segmentUnselected: {
    backgroundColor: 'transparent',
  },
  text: {
    ...typography.chip,
  },
  textSelected: {
    color: colors.black,
  },
  textUnselected: {
    color: colors.black,
  },
});
