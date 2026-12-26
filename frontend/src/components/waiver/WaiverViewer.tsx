import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { EventWaiver, Ticket } from '../../types';
import { colors, borderRadius } from '../../theme';
import { Checkbox } from '../common/Checkbox';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { Ionicons } from '@expo/vector-icons';

interface WaiverViewerProps {
  waiver: EventWaiver;
  ticket: Ticket;
  userName: string;
  isSigned: boolean;
  signedAt?: string;
  onSign: () => void;
  isSigning?: boolean;
}

export const WaiverViewer: React.FC<WaiverViewerProps> = ({
  waiver,
  ticket,
  userName,
  isSigned,
  signedAt,
  onSign,
  isSigning = false,
}) => {
  const [agreed, setAgreed] = useState(false);

  if (isSigned) {
    const formattedDate = signedAt
      ? new Date(signedAt).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : new Date().toLocaleDateString('en-GB');

    return (
      <View style={styles.signedContainer}>
        <View style={styles.signedBadge}>
          <Ionicons name="shield-checkmark" size={32} color={colors.success} />
        </View>
        <Text style={styles.signedTitle}>✓ Waiver Signed & Verified</Text>
        <Text style={styles.signedSubtext}>
          Record is digitally sealed and immutable.
        </Text>

        <View style={styles.sealedCard}>
          <View style={styles.sealRow}>
            <Text style={styles.sealLabel}>Athlete</Text>
            <Text style={styles.sealValue}>{userName}</Text>
          </View>
          <View style={styles.sealRow}>
            <Text style={styles.sealLabel}>Version</Text>
            <Text style={styles.sealValue}>v{waiver.version}</Text>
          </View>
          <View style={styles.sealRow}>
            <Text style={styles.sealLabel}>Signed At</Text>
            <Text style={styles.sealValue}>{formattedDate}</Text>
          </View>
          <View style={styles.sealRow}>
            <Text style={styles.sealLabel}>Event Ticket</Text>
            <Text style={styles.sealValue}>{ticket.id}</Text>
          </View>
        </View>

        <Badge
          label="IMMUTABLE RECORD"
          variant="success"
          size="sm"
          style={{ alignSelf: 'center', marginTop: 12 }}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.waiverTitle}>{waiver.title}</Text>
          <Badge label={`v${waiver.version}`} variant="outline" size="sm" />
        </View>
        <Text style={styles.eventName}>{ticket.eventTitle}</Text>
      </View>

      <View style={styles.scrollBox}>
        <ScrollView style={styles.scroll} nestedScrollEnabled>
          <Text style={styles.textContent}>{waiver.content}</Text>
        </ScrollView>
      </View>

      <View style={styles.footer}>
        <Checkbox
          checked={agreed}
          onChange={setAgreed}
          label={
            <Text style={styles.checkboxLabel}>
              I have read, understood, and voluntarily agree to the terms in version{' '}
              <Text style={{ fontWeight: '700', color: colors.primary }}>
                {waiver.version}
              </Text>{' '}
              of this Athletic Waiver.
            </Text>
          }
        />

        <Button
          title="Accept & Sign Waiver"
          onPress={onSign}
          disabled={!agreed || isSigning}
          loading={isSigning}
          variant="primary"
          size="lg"
          style={styles.signBtn}
          leftIcon={<Ionicons name="document-lock-outline" size={18} color={colors.textInverse} />}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 16,
    marginVertical: 12,
  },
  header: {
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  waiverTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    flex: 1,
    marginRight: 8,
  },
  eventName: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  scrollBox: {
    height: 180,
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  scroll: {
    flex: 1,
  },
  textContent: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  footer: {
    gap: 12,
  },
  checkboxLabel: {
    fontSize: 13,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  signBtn: {
    marginTop: 6,
  },
  signedContainer: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  signedBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.successMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  signedTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  signedSubtext: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  sealedCard: {
    width: '100%',
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.md,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sealRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sealLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  sealValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
});
