import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { colors, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface PhotoUploadModalProps {
  visible: boolean;
  onClose: () => void;
  onUpload: (uris: string[]) => void;
}

export const PhotoUploadModal: React.FC<PhotoUploadModalProps> = ({
  visible,
  onClose,
  onUpload,
}) => {
  const [selectedUris, setSelectedUris] = useState<string[]>([]);

  const handlePickPhotos = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission needed', 'Allow photo library access to pick event photos.');
        return;
      }
      const remaining = Math.max(0, 25 - selectedUris.length);
      if (remaining === 0) {
        Alert.alert('Limit reached', 'You can upload up to 25 photos per batch.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.6,
        base64: true,
      });
      if (!result.canceled && result.assets?.length) {
        const nextUris = result.assets
          .map((asset) => (asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri))
          .filter(Boolean);
        setSelectedUris((prev) => Array.from(new Set([...prev, ...nextUris])).slice(0, 25));
      }
    } catch {
      Alert.alert('Photo picker', 'Could not open your photo library right now.');
    }
  };

  const handleSubmit = () => {
    if (selectedUris.length === 0) return;
    onUpload(selectedUris);
    setSelectedUris([]);
    onClose();
  };

  const removePhoto = (uri: string) => {
    setSelectedUris(selectedUris.filter(u => u !== uri));
  };

  return (
    <Modal visible={visible} onClose={onClose} title="Add Flash Photos (Max 25)">
      <View style={styles.container}>
        <View style={styles.limitInfo}>
          <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
          <Text style={styles.limitText}>
            Select up to 25 photos from today's event session: ({selectedUris.length}/25 selected)
          </Text>
        </View>

        {/* Selected photos preview */}
        {selectedUris.length > 0 && (
          <View style={styles.grid}>
            {selectedUris.map((uri, idx) => (
              <View key={idx} style={[styles.tile, styles.tileSelected]}>
                <Image source={{ uri }} style={styles.tileImage} />
                <TouchableOpacity style={styles.removeBtn} onPress={() => removePhoto(uri)}>
                  <Ionicons name="close-circle" size={20} color={colors.error} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Pick from device button */}
        <TouchableOpacity style={styles.pickButton} onPress={handlePickPhotos} activeOpacity={0.8}>
          <Ionicons name="images-outline" size={28} color={colors.primary} />
          <Text style={styles.pickText}>Pick from Camera Roll</Text>
          <Text style={styles.pickSubtext}>Tap to select event photos from your device</Text>
        </TouchableOpacity>

        <Button
          title={
            selectedUris.length === 0
              ? 'Select at least 1 photo'
              : `Upload ${selectedUris.length} Photo${selectedUris.length > 1 ? 's' : ''}`
          }
          onPress={handleSubmit}
          disabled={selectedUris.length === 0}
          variant="primary"
          size="lg"
          style={styles.uploadBtn}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
  },
  limitInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceHighlight,
    padding: 10,
    borderRadius: borderRadius.md,
    marginBottom: 16,
  },
  limitText: {
    fontSize: 12,
    color: colors.textSecondary,
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  tile: {
    width: '30.5%',
    height: 100,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  tileSelected: {
    borderColor: colors.primary,
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  removeBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
  pickButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    marginBottom: 16,
    gap: 6,
  },
  pickText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  pickSubtext: {
    fontSize: 11,
    color: colors.textMuted,
  },
  uploadBtn: {
    marginTop: 6,
  },
});
