import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  AppState,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../store/AppContext';
import { ONBOARDING_COLORS, ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { resolveNotificationAudience } from '../../components/common/InAppNotificationBanner';

interface NotificationsScreenProps {
  onBack: () => void;
  onNavigate?: (screen: any, params?: any) => void;
}

interface UpdateNotificationItem {
  id: string;
  title: string;
  body: string;
  timeDisplay: string;
  read: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  targetScreen?: string;
  params?: Record<string, any>;
}

export const formatNotificationTime = (
  rawTimestamp?: string | number | Date,
  nowMs: number = Date.now(),
  fallback: string = 'Recent'
): string => {
  if (rawTimestamp === undefined || rawTimestamp === null || rawTimestamp === '') {
    return fallback;
  }
  const parsedMs =
    rawTimestamp instanceof Date
      ? rawTimestamp.getTime()
      : typeof rawTimestamp === 'number'
      ? rawTimestamp
      : Date.parse(String(rawTimestamp));

  if (!Number.isFinite(parsedMs)) {
    return fallback;
  }

  const diffMs = Math.max(0, nowMs - parsedMs);
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) {
    return 'Just now';
  }
  if (diffMinutes < 60) {
    return diffMinutes === 1 ? '1 min ago' : `${diffMinutes} mins ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return diffHours === 1 ? '1 hr ago' : `${diffHours} hrs ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return diffDays === 1 ? '1 day ago' : `${diffDays} days ago`;
};

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({
  onBack,
  onNavigate,
}) => {
  const { notifications, role, markNotificationAsRead } = useApp();
  const activeAudience: 'guest' | 'host' = role === 'organiser' ? 'host' : 'guest';
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    setNowMs(Date.now());
  }, [notifications]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setNowMs(Date.now());
    }, 10000);

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        setNowMs(Date.now());
      }
    });

    return () => {
      clearInterval(intervalId);
      subscription.remove();
    };
  }, []);

  const updateItems: UpdateNotificationItem[] = (notifications || [])
    .filter((n: any) => resolveNotificationAudience(n) === activeAudience)
    .map((n: any) => {
    const kind = n.category || n.type;
    return {
      id: n.id,
      title: n.title || 'Update',
      body: n.body || n.message || n.subtitle || '',
      timeDisplay: formatNotificationTime(
        n.timestamp || n.createdAt,
        nowMs,
        n.timeDisplay || 'Recent'
      ),
      read: Boolean(n.read),
      icon:
        kind === 'feedback'
          ? 'heart-outline'
          : kind === 'album'
          ? 'image-outline'
          : kind === 'community' || kind === 'broadcast'
          ? 'volume-medium-outline'
          : kind === 'ticket' || kind === 'checkin'
          ? 'ticket-outline'
          : kind === 'waiver'
          ? 'shield-checkmark-outline'
          : 'notifications-outline',
      targetScreen: n.actionScreen || n.targetScreen,
      params: n.metadata,
    };
  });

  const handleCardPress = (item: UpdateNotificationItem) => {
    if (!item.read) {
      markNotificationAsRead(item.id).catch(() => {});
    }
    if (onNavigate && item.targetScreen) {
      onNavigate(item.targetScreen, item.params);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* Top Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={onBack}
            style={styles.backCircle}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color={ONBOARDING_COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {activeAudience === 'host' ? 'Host updates' : 'Updates'}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.cardGroup}>
            {updateItems.length === 0 ? (
              <View style={[styles.notifRow, { justifyContent: 'center', paddingVertical: 28 }]}>
                <Text style={styles.cardBody}>
                  {activeAudience === 'host'
                    ? 'No host notifications yet.'
                    : 'No guest updates yet.'}
                </Text>
              </View>
            ) : (
              updateItems.map((item, idx) => (
                <React.Fragment key={item.id}>
                  <TouchableOpacity
                    onPress={() => handleCardPress(item)}
                    activeOpacity={0.82}
                    style={styles.notifRow}
                  >
                    <View style={styles.iconCircle}>
                      <Ionicons
                        name={item.icon}
                        size={18}
                        color={ONBOARDING_COLORS.textSecondary}
                      />
                    </View>

                    <View style={styles.cardInfo}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        {!item.read && (
                          <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#5AE082' }} />
                        )}
                        <Text style={styles.cardTitle}>{item.title}</Text>
                      </View>
                      <Text style={styles.cardBody}>{item.body}</Text>
                      <Text style={styles.cardTime}>{item.timeDisplay}</Text>
                    </View>
                  </TouchableOpacity>
                  {idx < updateItems.length - 1 && <View style={styles.rowDivider} />}
                </React.Fragment>
              ))
            )}
          </View>

          <Text style={styles.footerNote}>
            {activeAudience === 'host'
              ? 'Showing only host alerts: ticket bookings, cancellations, photo removals, co-hosts, and payouts.'
              : 'You only hear about albums, check-in, reminders and messages from crews you follow.'}
          </Text>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  container: {
    flex: 1,
    backgroundColor: ONBOARDING_COLORS.bg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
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
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: ONBOARDING_COLORS.textPrimary,
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 110,
  },
  cardGroup: {
    backgroundColor: ONBOARDING_COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ONBOARDING_COLORS.border,
    overflow: 'hidden',
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1B1D23',
    borderWidth: 1,
    borderColor: '#282B34',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: ONBOARDING_COLORS.textPrimary,
    marginBottom: 3,
  },
  cardBody: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    lineHeight: 17,
    color: ONBOARDING_COLORS.textSecondary,
    marginBottom: 4,
  },
  cardTime: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 11.5,
    color: ONBOARDING_COLORS.textMuted,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#22242C',
    marginHorizontal: 14,
  },
  footerNote: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: ONBOARDING_COLORS.textSecondary,
    marginTop: 18,
  },
});
