import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  Animated,
  LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';

export type TabName =
  | 'HOME'
  | 'EVENTS'
  | 'CREW'
  | 'YOU'
  | 'Home'
  | 'Events'
  | 'Crew'
  | 'You';

export interface TabBarProps {
  currentTab: TabName;
  onTabPress: (tab: TabName) => void;
  onPlusPress?: () => void;
  style?: ViewStyle;
}

const HOST_TABS: {
  id: 'HOME' | 'EVENTS' | 'CREW' | 'YOU';
  label: string;
  iconOutline: keyof typeof Ionicons.glyphMap;
  iconFilled: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: 'HOME', label: 'Home', iconOutline: 'home-outline', iconFilled: 'home' },
  { id: 'EVENTS', label: 'Events', iconOutline: 'calendar-outline', iconFilled: 'calendar' },
  { id: 'CREW', label: 'Crew', iconOutline: 'people-outline', iconFilled: 'people' },
  { id: 'YOU', label: 'You', iconOutline: 'person-outline', iconFilled: 'person' },
];

export const TabBar: React.FC<TabBarProps> = ({
  currentTab,
  onTabPress,
  style,
}) => {
  const norm = (currentTab || 'HOME').toUpperCase();
  const activeIndex = Math.max(
    0,
    HOST_TABS.findIndex((t) => t.id === norm)
  );

  const [barWidth, setBarWidth] = useState(0);
  const pillX = useRef(new Animated.Value(0)).current;
  const iconScales = useRef(HOST_TABS.map(() => new Animated.Value(1))).current;
  const iconRotates = useRef(HOST_TABS.map(() => new Animated.Value(0))).current;

  const innerPadding = 6;
  const tabWidth = barWidth > innerPadding * 2 ? (barWidth - innerPadding * 2) / HOST_TABS.length : 0;

  useEffect(() => {
    if (tabWidth <= 0) return;
    Animated.spring(pillX, {
      toValue: activeIndex * tabWidth,
      friction: 8,
      tension: 120,
      useNativeDriver: true,
    }).start();

    const activeScale = iconScales[activeIndex];
    const activeRotate = iconRotates[activeIndex];
    if (activeScale && activeRotate) {
      activeScale.setValue(1.1);
      activeRotate.setValue(1);
      Animated.parallel([
        Animated.spring(activeScale, {
          toValue: 1,
          friction: 5,
          tension: 160,
          useNativeDriver: true,
        }),
        Animated.spring(activeRotate, {
          toValue: 0,
          friction: 6,
          tension: 140,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [activeIndex, iconRotates, iconScales, pillX, tabWidth]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - barWidth) > 1) {
      setBarWidth(w);
      const nextTabW = (w - innerPadding * 2) / HOST_TABS.length;
      pillX.setValue(activeIndex * nextTabW);
    }
  };

  return (
    <View style={[styles.outerWrap, style]} pointerEvents="box-none">
      <View style={styles.pillBar} onLayout={handleLayout}>
        {tabWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.slidingPill,
              {
                width: tabWidth,
                transform: [{ translateX: pillX }],
              },
            ]}
          />
        )}

        {HOST_TABS.map((tab, idx) => {
          const isActive = idx === activeIndex;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => onTabPress(tab.id)}
              activeOpacity={0.85}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`${tab.label} tab`}
              style={styles.tabItem}
            >
              <Animated.View
                style={{
                  transform: [
                    { perspective: 400 },
                    {
                      rotateY: iconRotates[idx].interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', '-22deg'],
                      }),
                    },
                    { scale: iconScales[idx] },
                  ],
                }}
              >
                <Ionicons
                  name={isActive ? tab.iconFilled : tab.iconOutline}
                  size={19}
                  color={isActive ? '#0A0A0B' : '#B9BCBF'}
                />
              </Animated.View>
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 14,
    backgroundColor: 'transparent',
  },
  pillBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1D1D1F',
    borderRadius: 999,
    padding: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    position: 'relative',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 8,
  },
  slidingPill: {
    position: 'absolute',
    left: 6,
    top: 6,
    bottom: 6,
    borderRadius: 999,
    backgroundColor: '#F3F4F2',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 999,
    gap: 2,
    zIndex: 1,
  },
  tabLabel: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 11,
    color: '#B9BCBF',
  },
  tabLabelActive: {
    fontFamily: ONBOARDING_FONTS.bold,
    color: '#0A0A0B',
  },
});
