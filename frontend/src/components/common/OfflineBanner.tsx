import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useApp } from '../../store/AppContext';
import { colors, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

export const OfflineBanner: React.FC = () => {
  const { isOnline, offlineQueueCount, syncQueue } = useApp();

  if (isOnline && offlineQueueCount === 0) {
    return null;
  }

  return (
    <View style={[styles.container, !isOnline ? styles.offlineBg : styles.syncPendingBg]}>
      <View style={styles.leftRow}>
        <Ionicons
          name={!isOnline ? 'cloud-offline' : 'cloud-upload'}
          size={16}
          color={!isOnline ? colors.warning : colors.primary}
        />
        <View style={styles.textContainer}>
          <Text style={styles.title}>
            {!isOnline ? "You're offline" : 'Unsynced records waiting'}
          </Text>
          <Text style={styles.description}>
            {!isOnline
              ? `${offlineQueueCount} check-in(s) saved locally. Syncs automatically when online.`
              : `${offlineQueueCount} check-in(s) ready to synchronize to server.`}
          </Text>
        </View>
      </View>

      {isOnline && offlineQueueCount > 0 && (
        <TouchableOpacity
          onPress={() => syncQueue()}
          style={styles.syncBtn}
          activeOpacity={0.7}
        >
          <Text style={styles.syncBtnText}>Sync Now</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  offlineBg: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderBottomColor: 'rgba(245, 158, 11, 0.3)',
  },
  syncPendingBg: {
    backgroundColor: 'rgba(0, 229, 153, 0.12)',
    borderBottomColor: 'rgba(0, 229, 153, 0.3)',
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  textContainer: {
    marginLeft: 10,
    flex: 1,
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  description: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  syncBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    marginLeft: 8,
  },
  syncBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textInverse,
  },
});
