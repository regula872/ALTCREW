import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Shoe } from '../../types';

interface AddShoeModalProps {
  visible: boolean;
  onClose: () => void;
  onAddShoe: (shoeData: Omit<Shoe, 'id' | 'isCurrent' | 'runs'>) => void;
}

export const AddShoeModal: React.FC<AddShoeModalProps> = ({
  visible,
  onClose,
  onAddShoe,
}) => {
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [nickname, setNickname] = useState('');
  const [distance, setDistance] = useState('0');
  const [wearThreshold, setWearThreshold] = useState('500');

  const handleSubmit = () => {
    if (!brand.trim() || !model.trim()) return;

    onAddShoe({
      brand: brand.trim(),
      model: model.trim(),
      nickname: nickname.trim() || `${brand} ${model}`,
      distanceKm: parseFloat(distance) || 0,
      wearThresholdKm: parseFloat(wearThreshold) || 500,
    });

    // Reset
    setBrand('');
    setModel('');
    setNickname('');
    setDistance('0');
    setWearThreshold('500');
    onClose();
  };

  return (
    <Modal visible={visible} onClose={onClose} title="Add Shoe to Locker">
      <View style={styles.form}>
        <Input
          label="Brand"
          placeholder="e.g. Nike, Hoka, Asics, Saucony"
          value={brand}
          onChangeText={setBrand}
        />

        <Input
          label="Model"
          placeholder="e.g. ZoomX Vaporfly 3, Clifton 9"
          value={model}
          onChangeText={setModel}
        />

        <Input
          label="Nickname (Optional)"
          placeholder="e.g. Race Day Mint, Daily Cruiser"
          value={nickname}
          onChangeText={setNickname}
        />

        <Input
          label="Starting Distance (KM)"
          placeholder="0"
          keyboardType="numeric"
          value={distance}
          onChangeText={setDistance}
        />

        <Input
          label="Wear Threshold (KM)"
          placeholder="500"
          keyboardType="numeric"
          value={wearThreshold}
          onChangeText={setWearThreshold}
          helper="Typically 400 - 800 KM depending on foam density"
        />

        <Button
          title="Save Shoe"
          onPress={handleSubmit}
          variant="primary"
          size="lg"
          disabled={!brand.trim() || !model.trim()}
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
  submitBtn: {
    marginTop: 10,
  },
});
