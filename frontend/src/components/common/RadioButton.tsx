import React, { useEffect, useRef } from 'react';
import { TouchableOpacity, Text, StyleSheet, View, Animated } from 'react-native';
import { colors, borderRadius } from '../../theme';

interface RadioButtonProps {
  selected: boolean;
  onSelect: () => void;
  label?: string | React.ReactNode;
  subtitle?: string;
  disabled?: boolean;
}

export const RadioButton: React.FC<RadioButtonProps> = ({
  selected,
  onSelect,
  label,
  subtitle,
  disabled = false,
}) => {
  const pressScale = useRef(new Animated.Value(1)).current;
  const dotScale = useRef(new Animated.Value(selected ? 1 : 0)).current;

  useEffect(() => {
    if (selected) {
      dotScale.setValue(0.3);
      Animated.spring(dotScale, {
        toValue: 1,
        friction: 6,
        tension: 150,
        useNativeDriver: true,
      }).start();
    } else {
      dotScale.setValue(0);
    }
  }, [dotScale, selected]);

  const handlePressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.97,
      speed: 50,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      speed: 36,
      bounciness: 4,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: pressScale }] }}>
      <TouchableOpacity
        activeOpacity={0.85}
        disabled={disabled}
        onPress={onSelect}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.container,
          selected && styles.containerSelected,
          disabled && styles.disabled,
        ]}
      >
        <View style={[styles.outerCircle, selected && styles.outerCircleSelected]}>
          {selected && <Animated.View style={[styles.innerDot, { transform: [{ scale: dotScale }] }]} />}
        </View>
        <View style={styles.textContainer}>
          {typeof label === 'string' ? (
            <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
          ) : (
            label
          )}
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginVertical: 4,
  },
  containerSelected: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(0, 229, 153, 0.05)',
  },
  outerCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  outerCircleSelected: {
    borderColor: colors.primary,
  },
  innerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  textContainer: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  labelSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  disabled: {
    opacity: 0.5,
  },
});
