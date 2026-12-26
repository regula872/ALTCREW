import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, typography } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { SmoothBackButton } from './SmoothBackButton';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightAction?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  onBack,
  rightAction,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.leftContainer}>
          {showBack && onBack ? (
            <SmoothBackButton
              onPress={onBack}
              size={20}
              iconName="arrow-back"
              variant="dark"
            />
          ) : (
            <View style={styles.logoRow}>
              <View style={styles.logoBadge}>
                <Ionicons name="flash" size={14} color={colors.textInverse} />
              </View>
              <Text style={styles.brandTitle}>ALT<Text style={{ color: colors.primary }}>CREW</Text></Text>
            </View>
          )}
        </View>

        <View style={styles.rightContainer}>
          {rightAction || null}
        </View>
      </View>

      {title && (
        <View style={styles.titleSection}>
          <Text style={styles.title}>{title}</Text>
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  leftContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoBadge: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1.2,
    color: colors.textPrimary,
  },
  backButton: {
    padding: 6,
    marginRight: 6,
    borderRadius: 8,
    backgroundColor: colors.surfaceHighlight,
  },
  rightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleSection: {
    marginTop: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
