import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { Modal } from '../../components/common/Modal';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { colors, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface DeleteAccountModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirmDelete: () => Promise<void> | void;
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  visible,
  onClose,
  onConfirmDelete,
}) => {
  const [confirmationText, setConfirmationText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (confirmationText.trim().toLowerCase() !== 'delete' || isDeleting) return;
    setIsDeleting(true);
    try {
      await onConfirmDelete();
      onClose();
    } catch (err: any) {
      Alert.alert('Delete Failed', err?.message || 'Unable to delete account right now.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal visible={visible} onClose={onClose} title="Delete Account">
      <View style={styles.container}>
        <View style={styles.warningCircle}>
          <Ionicons name="warning" size={32} color={colors.error} />
        </View>

        <Text style={styles.title}>Irreversible Action</Text>
        <Text style={styles.description}>
          Deleting your AltCrew account permanently purges your athlete profile, ticket history, shoe lockers, and local check-in archives.
        </Text>

        <View style={styles.confirmBox}>
          <Text style={styles.confirmPrompt}>
            Type <Text style={{ color: colors.error, fontWeight: '800' }}>DELETE</Text> to proceed:
          </Text>
          <Input
            placeholder="DELETE"
            value={confirmationText}
            onChangeText={setConfirmationText}
            autoCapitalize="characters"
          />
        </View>

        <View style={styles.actionRow}>
          <Button
            title="Cancel"
            onPress={onClose}
            variant="secondary"
            style={{ flex: 1 }}
          />
          <Button
            title="Purge Account"
            onPress={handleDelete}
            loading={isDeleting}
            disabled={confirmationText.trim().toLowerCase() !== 'delete'}
            variant="danger"
            style={{ flex: 1.2 }}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  warningCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.errorMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  confirmBox: {
    width: '100%',
    marginBottom: 14,
  },
  confirmPrompt: {
    fontSize: 13,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
});
