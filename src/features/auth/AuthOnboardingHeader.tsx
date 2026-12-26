import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fonts } from '../../theme/headliner';
import { EDITORIAL_EASING, useReduceMotion } from './OnboardingMotion';

export const ONBOARDING_COLORS = {
  bg: '#090A0D',
  surface: '#141519',
  surfaceAlt: '#17181C',
  border: '#262830',
  borderFocus: '#525663',
  textPrimary: '#F5F5F7',
  textSecondary: '#8E929B',
  textMuted: '#6B707B',
  pillWhite: '#F2F2F2',
  pillWhiteText: '#090A0D',
  barActive: '#FFFFFF',
  barInactive: '#2A2C34',
  danger: '#EF4444',
} as const;

export const ONBOARDING_FONTS = {
  heading: fonts.display,
  regular: fonts.text400,
  medium: fonts.text500,
  semibold: fonts.text600,
  bold: fonts.text700,
  extrabold: fonts.text800,
} as const;

export interface AuthOnboardingHeaderProps {
  currentStep?: number;
  totalSteps?: number;
  onBack?: () => void;
  rightText?: string;
  onRightPress?: () => void;
}

export const AuthOnboardingHeader: React.FC<AuthOnboardingHeaderProps> = ({
  currentStep,
  totalSteps = 5,
  onBack,
  rightText,
  onRightPress,
}) => {
  const showBars = typeof currentStep === 'number' && totalSteps > 0;
  const reduceMotion = useReduceMotion();
  const activeStepAnim = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (!showBars) return;
    if (reduceMotion) {
      activeStepAnim.setValue(1);
      return;
    }
    activeStepAnim.setValue(0.15);
    const anim = Animated.timing(activeStepAnim, {
      toValue: 1,
      duration: 340,
      easing: EDITORIAL_EASING,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [currentStep, showBars, reduceMotion, activeStepAnim]);

  return (
    <View style={styles.headerRow}>
      {onBack ? (
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.8}
          style={styles.backCircle}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={20} color={ONBOARDING_COLORS.textPrimary} />
        </TouchableOpacity>
      ) : (
        <View style={styles.backPlaceholder} />
      )}

      {showBars ? (
        <View style={styles.progressRow}>
          {Array.from({ length: totalSteps }).map((_, idx) => {
            const stepNum = idx + 1;
            const active = stepNum <= (currentStep || 0);
            const isCurrent = stepNum === (currentStep || 0);
            return (
              <View key={idx} style={[styles.progressSegment, styles.progressInactive]}>
                {active && (
                  <Animated.View
                    style={[
                      styles.progressFill,
                      isCurrent && !reduceMotion && {
                        opacity: activeStepAnim,
                        transform: [{ scaleX: activeStepAnim }],
                      },
                    ]}
                  />
                )}
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.spacer} />
      )}

      {rightText && onRightPress ? (
        <TouchableOpacity
          onPress={onRightPress}
          activeOpacity={0.75}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel={rightText}
        >
          <Text style={styles.rightActionText}>{rightText}</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.rightPlaceholder} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 18,
  },
  backCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ONBOARDING_COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPlaceholder: {
    width: 40,
    height: 40,
  },
  progressRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 18,
    gap: 6,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    width: '100%',
    height: '100%',
    borderRadius: 2,
    backgroundColor: ONBOARDING_COLORS.barActive,
  },
  progressInactive: {
    backgroundColor: ONBOARDING_COLORS.barInactive,
  },
  spacer: {
    flex: 1,
  },
  rightActionText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14,
    color: ONBOARDING_COLORS.textPrimary,
  },
  rightPlaceholder: {
    width: 40,
  },
});
