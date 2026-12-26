import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable,
  SafeAreaView,
  StatusBar,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { SHEET_STONE_BG, StoneProgressHeader } from '../../features/tickets/BookingConfirmationViews';

export interface HostPhotoSheetProps {
  visible?: boolean;
  title?: string;
  subtitle?: string;
  userName?: string;
  onClose: () => void;
  onPhotoSelected?: (photoUri: string) => void;
  isStandaloneScreen?: boolean;
  onBack?: () => void;
  fadedHeaderTitle?: string;
}

export const HostPhotoSheet: React.FC<HostPhotoSheetProps> = ({
  visible = true,
  userName = '',
  onClose,
  onPhotoSelected,
  isStandaloneScreen = false,
  onBack,
}) => {
  const handleTakePhoto = async () => {
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Camera access required',
            'Enable camera permission in your device Settings to take a photo.'
          );
          return;
        }
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.72,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        onPhotoSelected?.(uri);
        onClose();
      }
    } catch {
      Alert.alert('Camera error', 'Could not open camera. Please try choosing from your gallery.');
    }
  };

  const handleChooseFromGallery = async () => {
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Photo access required',
            'Enable photo library permission in Settings to pick a photo.'
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.72,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        onPhotoSelected?.(uri);
        onClose();
      }
    } catch {
      Alert.alert('Gallery error', 'Could not open photo library.');
    }
  };

  const sheetBody = (
    <View style={styles.sheetContainer}>
      <View style={styles.dragHandle} />

      <View style={styles.sheetHeader}>
        <Text style={styles.sheetTitle}>Add a photo</Text>
        <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose} activeOpacity={0.8}>
          <Ionicons name="close" size={18} color="#111214" />
        </TouchableOpacity>
      </View>

      <View style={styles.sheetCard}>
        <TouchableOpacity style={styles.sheetRow} onPress={handleTakePhoto} activeOpacity={0.78}>
          <Ionicons name="camera-outline" size={20} color="#111214" />
          <Text style={styles.sheetRowText}>Take a photo</Text>
          <Ionicons name="chevron-forward" size={16} color="#8E8E89" />
        </TouchableOpacity>

        <View style={styles.sheetDivider} />

        <TouchableOpacity
          style={styles.sheetRow}
          onPress={handleChooseFromGallery}
          activeOpacity={0.78}
        >
          <Ionicons name="images-outline" size={20} color="#111214" />
          <Text style={styles.sheetRowText}>Choose from gallery</Text>
          <Ionicons name="chevron-forward" size={16} color="#8E8E89" />
        </TouchableOpacity>
      </View>

      <Text style={styles.sheetFootnote}>
        Said no to camera access before? We'll show you how to turn it on in Settings.
      </Text>

      <TouchableOpacity style={styles.notNowWrap} onPress={onClose} activeOpacity={0.75}>
        <Text style={styles.notNowText}>Not now</Text>
      </TouchableOpacity>
    </View>
  );

  if (isStandaloneScreen) {
    return (
      <SafeAreaView style={styles.standaloneRoot}>
        <StatusBar barStyle="dark-content" />

        {/* Dimmed H04 Name Backdrop matching Screen H04b */}
        <View style={styles.dimmedHostNameWrap}>
          <StoneProgressHeader step={3} totalSteps={4} onBack={onBack || onClose} />
          <View style={styles.dimmedContent}>
            <Text style={styles.dimmedHeading}>What's your name?</Text>
            <Text style={styles.dimmedSub}>People see it on your events.</Text>
            <View style={styles.dimmedInputCard}>
              <Text style={styles.dimmedInputText}>{userName || 'Host'}</Text>
            </View>
          </View>
          <View style={styles.dimmedScrim} />
        </View>

        {sheetBody}
      </SafeAreaView>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        {sheetBody}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  standaloneRoot: {
    flex: 1,
    backgroundColor: '#5B5B58',
    justifyContent: 'space-between',
  },
  dimmedHostNameWrap: {
    flex: 1,
    position: 'relative',
  },
  dimmedContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  dimmedHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#2B2B28',
  },
  dimmedSub: {
    fontSize: 13.5,
    color: '#464642',
    marginTop: 4,
    marginBottom: 18,
  },
  dimmedInputCard: {
    backgroundColor: 'rgba(255,255,255,0.45)',
    borderRadius: 14,
    height: 52,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  dimmedInputText: {
    fontSize: 15,
    color: '#2B2B28',
    fontFamily: ONBOARDING_FONTS.medium,
  },
  dimmedScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17,18,20,0.48)',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: SHEET_STONE_BG,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 26,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#B8B8B3',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
    color: '#111214',
  },
  sheetCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    overflow: 'hidden',
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 12,
  },
  sheetRowText: {
    flex: 1,
    fontSize: 14.5,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  sheetDivider: {
    height: 1,
    backgroundColor: '#EFEFEA',
    marginLeft: 48,
  },
  sheetFootnote: {
    fontSize: 12,
    lineHeight: 17,
    color: '#7A7A76',
    fontFamily: ONBOARDING_FONTS.regular,
    marginTop: 14,
  },
  notNowWrap: {
    marginTop: 18,
    alignSelf: 'center',
  },
  notNowText: {
    fontSize: 14,
    color: '#111214',
    fontFamily: ONBOARDING_FONTS.bold,
    textDecorationLine: 'underline',
  },
});
