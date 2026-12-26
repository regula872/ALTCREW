import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { AnimatedPop } from '../../components/common/Motion';

export interface HostCrewItem {
  id: string;
  name: string;
  subtitle: string;
  role: 'owner' | 'co_host';
  eventsCount?: number;
  type: 'checker' | 'green_t';
}

export interface HostCrewsSheetProps {
  visible: boolean;
  activeCrewId?: string;
  crews?: HostCrewItem[];
  onClose: () => void;
  onSelectCrew: (crewId: string) => void;
  onEditCrew?: (crewId: string) => void;
  onCreateAnotherCrew: () => void;
  onViewAllCrews?: () => void;
  onSwitchToGuest?: () => void;
}

const getInitials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'AC';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

const formatCrewName = (raw: string): string => {
  const cleaned = raw.trim();
  if (cleaned === cleaned.toUpperCase()) {
    return cleaned
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }
  return cleaned;
};

export const HostCrewsSheet: React.FC<HostCrewsSheetProps> = ({
  visible,
  activeCrewId,
  crews = [],
  onClose,
  onSelectCrew,
  onEditCrew,
  onCreateAnotherCrew,
  onViewAllCrews,
  onSwitchToGuest,
}) => {
  const list = crews || [];
  const resolvedActiveId = activeCrewId || list[0]?.id;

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

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdropFill, { opacity: backdropOpacity }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={[
            styles.sheetContainer,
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
          <View style={styles.handleBar} />

          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Your crews</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtnCircle}
              activeOpacity={0.82}
              accessibilityRole="button"
              accessibilityLabel="Close your crews sheet"
            >
              <Ionicons name="close" size={19} color={HOST_COLORS.paper} />
            </TouchableOpacity>
          </View>

          {onViewAllCrews && list.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                onClose();
                onViewAllCrews();
              }}
              activeOpacity={0.86}
              style={styles.allCrewsRow}
            >
              <View style={styles.allCrewsIcon}>
                <Ionicons name="layers-outline" size={18} color={HOST_COLORS.paper} />
              </View>
              <View style={styles.crewCopy}>
                <Text style={styles.allCrewsTitle}>All crews together</Text>
                <Text style={styles.allCrewsSub}>Events and money from all your crews</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={HOST_COLORS.grey} />
            </TouchableOpacity>
          )}

          <View style={styles.crewsList}>
            {list.map((crew) => {
              const isSelected = crew.id === resolvedActiveId;
              const initials = getInitials(crew.name);
              const subText =
                crew.role === 'owner'
                  ? `Owner · ${crew.eventsCount ?? 0} ${crew.eventsCount === 1 ? 'event' : 'events'} live`
                  : 'Co-host · Check-in & roster';

              return (
                <TouchableOpacity
                  key={crew.id}
                  onPress={() => onSelectCrew(crew.id)}
                  activeOpacity={0.86}
                  style={[styles.crewCard, isSelected && styles.crewCardActive]}
                >
                  <View style={[styles.badgeCircle, isSelected && styles.badgeCircleActive]}>
                    <Text style={[styles.badgeText, isSelected && styles.badgeTextActive]}>
                      {initials}
                    </Text>
                  </View>

                  <View style={styles.crewCopy}>
                    <Text style={[styles.crewName, isSelected && { color: HOST_COLORS.black }]}>
                      {formatCrewName(crew.name)}
                    </Text>
                    <Text
                      style={[
                        styles.crewSub,
                        isSelected && { color: HOST_COLORS.greyOnPaper },
                      ]}
                    >
                      {subText}
                    </Text>
                  </View>

                  {crew.role === 'owner' && onEditCrew && (
                    <TouchableOpacity
                      onPress={(e) => {
                        e?.stopPropagation?.();
                        onClose();
                        onEditCrew(crew.id);
                      }}
                      activeOpacity={0.8}
                      style={[
                        styles.editCrewPill,
                        isSelected && { backgroundColor: 'rgba(10,10,11,0.10)' },
                      ]}
                      accessibilityLabel={`Edit ${crew.name}`}
                    >
                      <Ionicons
                        name="pencil-outline"
                        size={14}
                        color={isSelected ? HOST_COLORS.black : HOST_COLORS.paper}
                      />
                    </TouchableOpacity>
                  )}

                  {isSelected ? (
                    <AnimatedPop triggerKey={crew.id} style={styles.checkCircle}>
                      <Ionicons name="checkmark" size={13} color={HOST_COLORS.paper} />
                    </AnimatedPop>
                  ) : (
                    <View style={styles.radioOuter} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            onPress={onCreateAnotherCrew}
            activeOpacity={0.86}
            style={styles.addCrewBtn}
          >
            <Ionicons name="add" size={18} color={HOST_COLORS.paper} />
            <Text style={styles.addCrewText}>Add another crew or club</Text>
          </TouchableOpacity>

          {onSwitchToGuest ? (
            <TouchableOpacity
              onPress={() => {
                onClose();
                onSwitchToGuest();
              }}
              activeOpacity={0.8}
              style={styles.switchGuestBtn}
            >
              <Ionicons name="swap-horizontal-outline" size={16} color={HOST_COLORS.grey} />
              <Text style={styles.switchGuestText}>Switch to guest</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.footerNote}>
              As a co-host you only see the tools the owner gave you.
            </Text>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropFill: {
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  sheetContainer: {
    backgroundColor: HOST_COLORS.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3A3B40',
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitle: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 26,
    color: HOST_COLORS.paper,
  },
  closeBtnCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#262629',
    alignItems: 'center',
    justifyContent: 'center',
  },
  allCrewsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#262629',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 12,
  },
  allCrewsIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#323236',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  allCrewsTitle: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14.5,
    color: HOST_COLORS.paper,
  },
  allCrewsSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12,
    color: HOST_COLORS.grey,
    marginTop: 2,
  },
  crewsList: {
    gap: 10,
    marginBottom: 12,
  },
  crewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#262629',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  crewCardActive: {
    backgroundColor: HOST_COLORS.paper,
    borderColor: HOST_COLORS.paper,
  },
  badgeCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#323236',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  badgeCircleActive: {
    backgroundColor: HOST_COLORS.black,
  },
  badgeText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 12.5,
    color: HOST_COLORS.paper,
  },
  badgeTextActive: {
    color: HOST_COLORS.paper,
  },
  crewCopy: {
    flex: 1,
    paddingRight: 8,
  },
  crewName: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14.5,
    color: HOST_COLORS.paper,
  },
  crewSub: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12,
    color: HOST_COLORS.grey,
    marginTop: 2,
  },
  editCrewPill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#323236',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: HOST_COLORS.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: HOST_COLORS.greyDim,
  },
  addCrewBtn: {
    height: 54,
    borderRadius: 999,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.20)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  addCrewText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14.5,
    color: HOST_COLORS.paper,
  },
  switchGuestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
  },
  switchGuestText: {
    fontFamily: HOST_FONTS.semibold,
    fontSize: 13.5,
    color: HOST_COLORS.grey,
  },
  footerNote: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12,
    color: HOST_COLORS.greyDim,
    textAlign: 'center',
  },
});
