import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Animated,
  Easing,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from '../../screens/host/hostDesign';

export interface ModeSwitchConfirmSheetProps {
  visible: boolean;
  targetMode: 'host' | 'guest';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ModeSwitchConfirmSheet: React.FC<ModeSwitchConfirmSheetProps> = ({
  visible,
  targetMode,
  onConfirm,
  onCancel,
}) => {
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(48)).current;
  const sheetScale = useRef(new Animated.Value(0.95)).current;
  const sheetRotateX = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible) return;
    backdropOpacity.setValue(0);
    sheetTranslateY.setValue(48);
    sheetScale.setValue(0.95);
    sheetRotateX.setValue(1);

    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(sheetTranslateY, {
        toValue: 0,
        duration: 280,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
      Animated.spring(sheetScale, {
        toValue: 1,
        friction: 8,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.timing(sheetRotateX, {
        toValue: 0,
        duration: 290,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdropOpacity, sheetRotateX, sheetScale, sheetTranslateY, visible]);

  const isToHost = targetMode === 'host';
  const heading = isToHost ? 'Switch to host mode?' : 'Switch to guest mode?';
  const subtitle = isToHost
    ? 'Manage your crew, publish events, sell tickets, and check guests in. You can switch back anytime from the You tab.'
    : 'See altcrew the way your guests do. Find events, book tickets, and join crews. Switch back anytime from the You tab.';
  const confirmLabel = isToHost ? 'Switch to host' : 'Switch to guest';
  const cancelLabel = isToHost ? 'Stay as guest' : 'Stay in host mode';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onCancel}
    >
      <View style={styles.modalRoot}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheetCard,
            {
              transform: [
                { perspective: 1000 },
                { translateY: sheetTranslateY },
                {
                  rotateX: sheetRotateX.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '12deg'],
                  }),
                },
                { scale: sheetScale },
              ],
            },
          ]}
        >
          <View style={styles.handle} />

          <View style={styles.iconCircle}>
            <Ionicons name="swap-horizontal" size={22} color={HOST_COLORS.black} />
          </View>

          <Text style={styles.heading}>{heading}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>

          <TouchableOpacity
            onPress={onConfirm}
            activeOpacity={0.88}
            style={styles.confirmBtn}
            accessibilityRole="button"
            accessibilityLabel={confirmLabel}
          >
            <Ionicons name="swap-horizontal" size={17} color={HOST_COLORS.black} />
            <Text style={styles.confirmText}>{confirmLabel}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onCancel}
            activeOpacity={0.78}
            style={styles.cancelBtn}
            accessibilityRole="button"
            accessibilityLabel={cancelLabel}
          >
            <Text style={styles.cancelText}>{cancelLabel}</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
  },
  sheetCard: {
    backgroundColor: HOST_COLORS.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 32,
    alignItems: 'center',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    marginBottom: 18,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 26,
    lineHeight: 30,
    color: HOST_COLORS.paper,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: HOST_COLORS.grey,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 22,
    maxWidth: 320,
  },
  confirmBtn: {
    width: '100%',
    height: 56,
    borderRadius: 999,
    backgroundColor: HOST_COLORS.paper,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  confirmText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 15,
    color: HOST_COLORS.black,
  },
  cancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  cancelText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 14,
    color: HOST_COLORS.grey,
  },
});
