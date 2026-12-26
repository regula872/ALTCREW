import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { ShoeRunLog } from '../../types';
import { colors, borderRadius } from '../../theme';

interface LogRunModalProps {
  visible: boolean;
  onClose: () => void;
  shoeName: string;
  onLogRun: (runData: Omit<ShoeRunLog, 'id'>) => void;
}

export const LogRunModal: React.FC<LogRunModalProps> = ({
  visible,
  onClose,
  shoeName,
  onLogRun,
}) => {
  const [distance, setDistance] = useState('');
  const [unit, setUnit] = useState<'KM' | 'Miles'>('KM');
  const [notes, setNotes] = useState('');
  const today = new Date().toISOString().split('T')[0];

  const handleSubmit = () => {
    const distNum = parseFloat(distance);
    if (isNaN(distNum) || distNum <= 0) return;

    onLogRun({
      date: today,
      distance: distNum,
      unit,
      notes: notes.trim() || undefined,
    });

    setDistance('');
    setNotes('');
    onClose();
  };

  return (
    <Modal visible={visible} onClose={onClose} title={`Log Run • ${shoeName}`}>
      <View style={styles.form}>
        <Input
          label="Distance"
          placeholder="e.g. 10.5"
          keyboardType="numeric"
          value={distance}
          onChangeText={setDistance}
        />

        {/* Unit Selector (KM / Miles) */}
        <Text style={styles.unitLabel}>Unit</Text>
        <View style={styles.unitRow}>
          <TouchableOpacity
            style={[styles.unitBtn, unit === 'KM' && styles.unitBtnActive]}
            onPress={() => setUnit('KM')}
          >
            <Text style={[styles.unitBtnText, unit === 'KM' && styles.unitBtnTextActive]}>
              Kilometers (KM)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.unitBtn, unit === 'Miles' && styles.unitBtnActive]}
            onPress={() => setUnit('Miles')}
          >
            <Text style={[styles.unitBtnText, unit === 'Miles' && styles.unitBtnTextActive]}>
              Miles
            </Text>
          </TouchableOpacity>
        </View>

        <Input
          label="Notes (Optional)"
          placeholder="e.g. Morning intervals, light rain"
          value={notes}
          onChangeText={setNotes}
        />

        <Button
          title="Save Run"
          onPress={handleSubmit}
          variant="primary"
          size="lg"
          disabled={!distance.trim() || isNaN(parseFloat(distance))}
          style={styles.submitBtn}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  form: {
    paddingVertical: 8,
  },
  unitLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  unitRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  unitBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitBtnActive: {
    backgroundColor: 'rgba(0, 229, 153, 0.1)',
    borderColor: colors.primary,
  },
  unitBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  unitBtnTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  submitBtn: {
    marginTop: 10,
  },
});
