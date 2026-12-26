import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, typography, spacing, borders } from '../../theme/headliner';
import { IconButton } from './IconButton';

export interface StepHeaderProps {
  currentStep: number;
  totalSteps?: number;
  onBack: () => void;
  icon?: 'back' | 'close';
  style?: ViewStyle;
}

export const StepHeader: React.FC<StepHeaderProps> = ({
  currentStep,
  totalSteps = 4,
  onBack,
  icon = 'back',
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      {/* Left Back / Close Button */}
      <IconButton
        icon={icon}
        onPress={onBack}
        size={44}
        iconSize={20}
        variant="cream"
        accessibilityLabel={icon === 'close' ? 'Close' : 'Go back'}
      />

      {/* Progress Segments */}
      <View style={styles.segmentsContainer}>
        {Array.from({ length: totalSteps }).map((_, index) => {
          const stepNum = index + 1;
          const isCurrent = stepNum === currentStep;
          const isCompleted = stepNum < currentStep;

          let segmentStyle: ViewStyle;
          if (isCurrent) {
            segmentStyle = styles.segmentCurrent;
          } else if (isCompleted) {
            segmentStyle = styles.segmentCompleted;
          } else {
            segmentStyle = styles.segmentUpcoming;
          }

          return (
            <View
              key={index}
              style={[styles.segmentBase, segmentStyle]}
            />
          );
        })}
      </View>

      {/* Step Counter */}
      <View style={styles.counterContainer}>
        <Text style={styles.counterText}>
          {currentStep}/{totalSteps}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.gutter,
    paddingTop: 12,
    paddingBottom: 24,
    backgroundColor: colors.black,
  },
  segmentsContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    gap: 6,
  },
  segmentBase: {
    flex: 1,
    height: 8,
    borderRadius: radius.pill,
  },
  segmentCurrent: {
    backgroundColor: colors.orange,
  },
  segmentCompleted: {
    backgroundColor: colors.cream,
  },
  segmentUpcoming: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.cream,
  },
  counterContainer: {
    minWidth: 28,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  counterText: {
    ...typography.meta,
    fontFamily: typography.bodyStrong.fontFamily,
    color: '#7DD3FC',
    fontSize: 14,
    fontWeight: '700',
  },
});
