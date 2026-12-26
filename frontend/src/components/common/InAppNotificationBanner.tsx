import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../store/AppContext';
import { AppNotification } from '../../types';
import { HOST_COLORS, HOST_FONTS } from '../../screens/host/hostDesign';

/**
 * Determines whether a notification belongs strictly to 'host' or 'guest'.
 */
export function resolveNotificationAudience(n?: Partial<AppNotification> & { audience?: string; metadata?: Record<string, any> }): 'guest' | 'host' {
  if (!n) return 'guest';
  const explicit = n.audience || n.metadata?.audience || n.metadata?.role;
  if (explicit === 'host' || explicit === 'organiser') return 'host';
  if (explicit === 'guest' || explicit === 'attendee') return 'guest';

  const screen = String(n.actionScreen || '').toLowerCase();
  if (screen.startsWith('host_')) return 'host';

  const metaType = String(n.metadata?.type || '').toLowerCase();
  if (
    metaType.startsWith('host_') ||
    metaType.includes('payout') ||
    metaType.includes('kyc') ||
    metaType.includes('cohost') ||
    metaType.includes('removal_request')
  ) {
    return 'host';
  }

  const text = `${n.title || ''} ${n.subtitle || ''}`.toLowerCase();
  if (
    text.includes('photo removal') ||
    text.includes('payout') ||
    text.includes('co-host invite') ||
    text.includes('new ticket booked') ||
    text.includes('kyc')
  ) {
    return 'host';
  }

  return 'guest';
}

export interface InAppNotificationBannerProps {
  onOpen?: (notification: AppNotification) => void;
}

export const InAppNotificationBanner: React.FC<InAppNotificationBannerProps> = ({
  onOpen,
}) => {
  const insets = useSafeAreaInsets();
  const { notifications, role, markNotificationAsRead } = useApp();
  const activeAudience: 'guest' | 'host' = role === 'organiser' ? 'host' : 'guest';

  const [bannerItem, setBannerItem] = useState<AppNotification | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const dismissBanner = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -120,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setBannerItem(null);
    });
  };

  useEffect(() => {
    if (!initializedRef.current) {
      if (Array.isArray(notifications) && notifications.length > 0) {
        notifications.forEach((n) => {
          if (n?.id) seenIdsRef.current.add(n.id);
        });
        initializedRef.current = true;
      }
      return;
    }

    const newest = (notifications || []).find(
      (n) =>
        n?.id &&
        !n.read &&
        !seenIdsRef.current.has(n.id) &&
        resolveNotificationAudience(n) === activeAudience
    );

    // Record all incoming IDs so switching modes won't replay old notifications
    (notifications || []).forEach((n) => {
      if (n?.id) seenIdsRef.current.add(n.id);
    });

    if (!newest) return;

    setBannerItem(newest);
    translateY.setValue(-120);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        friction: 8,
        tension: 110,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(dismissBanner, 4500);
  }, [notifications, activeAudience]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  if (!bannerItem) return null;

  const isHost = activeAudience === 'host';
  const body = bannerItem.message || bannerItem.subtitle || '';

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        {
          top: Math.max(insets.top, 10) + 6,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.92}
        style={styles.card}
        onPress={() => {
          const item = bannerItem;
          dismissBanner();
          if (item?.id) markNotificationAsRead(item.id).catch(() => {});
          if (item && onOpen) onOpen(item);
        }}
      >
        <View style={[styles.iconCircle, isHost && styles.iconCircleHost]}>
          <Ionicons
            name={isHost ? 'briefcase-outline' : 'notifications-outline'}
            size={18}
            color={HOST_COLORS.black}
          />
        </View>
        <View style={styles.copy}>
          <Text style={styles.eyebrow}>{isHost ? 'HOST' : 'ALTCREW'}</Text>
          <Text style={styles.title} numberOfLines={1}>
            {bannerItem.title}
          </Text>
          {Boolean(body) && (
            <Text style={styles.body} numberOfLines={2}>
              {body}
            </Text>
          )}
        </View>
        <TouchableOpacity
          onPress={dismissBanner}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={16} color={HOST_COLORS.grey} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 10000,
    elevation: 20,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: 'rgba(243,244,242,0.18)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: HOST_COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleHost: {
    backgroundColor: '#FDE68A',
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 10,
    letterSpacing: 0.7,
    color: HOST_COLORS.grey,
    marginBottom: 1,
  },
  title: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14,
    color: HOST_COLORS.paper,
  },
  body: {
    fontFamily: HOST_FONTS.regular,
    fontSize: 12.5,
    lineHeight: 16.5,
    color: HOST_COLORS.grey,
    marginTop: 1,
  },
  closeBtn: {
    padding: 4,
  },
});
