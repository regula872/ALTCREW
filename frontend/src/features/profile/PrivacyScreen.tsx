import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch } from 'react-native';
import { colors, borderRadius } from '../../theme';
import { Header } from '../../components/common/Header';
import { Button } from '../../components/common/Button';
import { DeleteAccountModal } from './DeleteAccountModal';
import { useApp } from '../../store/AppContext';
import { Ionicons } from '@expo/vector-icons';

interface PrivacyScreenProps {
  onBack: () => void;
}

export const PrivacyScreen: React.FC<PrivacyScreenProps> = ({ onBack }) => {
  const { user, updateProfile, deleteAccount } = useApp();
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  const toggleNameVisibility = async (value: boolean) => {
    await updateProfile({ defaultNameVisibility: value });
  };

  return (
    <View style={styles.container}>
      <Header showBack onBack={onBack} title="Privacy & Data" subtitle="Your control over identity & media" />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Name Visibility Preference */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="eye-outline" size={20} color={colors.primary} />
            <Text style={styles.cardTitle}>PacePals & Attendee Name Visibility</Text>
          </View>
          <Text style={styles.cardDesc}>
            When disabled, organizers can still verify your ticket for gate admission, but your name remains hidden from other runners.
          </Text>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>
              {user?.defaultNameVisibility ? 'Visible by default' : 'Hidden by default'}
            </Text>
            <Switch
              value={user?.defaultNameVisibility ?? true}
              onValueChange={toggleNameVisibility}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.textPrimary}
            />
          </View>
        </View>

        {/* Media Privacy */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="images-outline" size={20} color={colors.secondary} />
            <Text style={styles.cardTitle}>Flash Album Media Privacy</Text>
          </View>
          <Text style={styles.cardDesc}>
            All Flash Album media is ephemeral and locked strictly to checked-in attendees. You retain the ability to delete your own photos at any time.
          </Text>
        </View>

        {/* Data Usage & No Vanity Metrics */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="shield-checkmark-outline" size={20} color={colors.accentBlue} />
            <Text style={styles.cardTitle}>AltCrew Data Ethos</Text>
          </View>
          <Text style={styles.cardDesc}>
            AltCrew does not collect weight, fitness scores, or pace rankings. Discovery operates purely closest-first to connect community members.
          </Text>
        </View>

        {/* Delete Account (Accessible within 3 taps per spec) */}
        <View style={[styles.card, styles.dangerCard]}>
          <View style={styles.cardHeader}>
            <Ionicons name="trash-outline" size={20} color={colors.error} />
            <Text style={[styles.cardTitle, { color: colors.error }]}>Account Erasure</Text>
          </View>
          <Text style={styles.cardDesc}>
            Request permanent purging of your athletic profile and local cached credentials.
          </Text>

          <Button
            title="Delete Account"
            onPress={() => setDeleteModalVisible(true)}
            variant="danger"
            size="md"
            style={{ marginTop: 10 }}
          />
        </View>
      </ScrollView>

      <DeleteAccountModal
        visible={deleteModalVisible}
        onClose={() => setDeleteModalVisible(false)}
        onConfirmDelete={deleteAccount}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dangerCard: {
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
});
