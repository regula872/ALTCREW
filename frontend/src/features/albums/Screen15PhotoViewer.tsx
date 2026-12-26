import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  Alert,
  Share,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { copyTextToClipboard } from '../../services/instagramService';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');

interface Screen15PhotoViewerProps {
  onClose: () => void;
  photoIndex?: number;
  totalPhotos?: number;
  photoUri?: string;
  uploaderName?: string;
  uploadTime?: string;
  onRequestRemove?: () => Promise<void> | void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const Screen15PhotoViewer: React.FC<Screen15PhotoViewerProps> = ({
  onClose,
  photoUri,
  uploaderName = 'COMMUNITY ATHLETE',
  uploadTime = 'Recent',
  onRequestRemove,
}) => {
  const [isRemoved, setIsRemoved] = useState(false);

  const handleShare = async () => {
    if (photoUri) {
      await copyTextToClipboard(photoUri);
    }
    try {
      await Share.share({
        message: photoUri || `Flash album photo by ${uploaderName} on AltCrew`,
        ...(photoUri ? { url: photoUri } : {}),
      });
    } catch {
      Alert.alert('Share Photo', photoUri ? 'Link copied to clipboard.' : 'Ready to share with your crew.');
    }
  };

  const handleDownload = async () => {
    if (photoUri && (photoUri.startsWith('http://') || photoUri.startsWith('https://'))) {
      Linking.openURL(photoUri).catch(() =>
        Share.share({ message: photoUri, url: photoUri }).catch(() => {})
      );
      return;
    }
    try {
      await Share.share({
        message: photoUri || 'AltCrew Flash Album Photo',
        ...(photoUri ? { url: photoUri } : {}),
      });
    } catch {
      Alert.alert('Download', 'Unable to open photo download on this device.');
    }
  };

  const handleRemove = async () => {
    setIsRemoved(true);
    try {
      await onRequestRemove?.();
    } catch (err: any) {
      setIsRemoved(false);
      Alert.alert('Removal Failed', err?.message || 'Could not submit removal request.');
      return;
    }
    Alert.alert(
      'Privacy Request',
      'Removal request sent to the event host.',
      [{ text: 'OK', onPress: onClose }]
    );
  };

  return (
    <View style={styles.container}>
      {/* Full-bleed Photo */}
      <Image
        source={photoUri ? { uri: photoUri } : DiscoverPoster1}
        style={styles.fullPhoto}
        resizeMode="cover"
      />

      {/* Floating Top Header: Close Button + Uploader Info */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={onClose}
          style={styles.closeBtn}
          activeOpacity={0.8}
        >
          <Ionicons name="close" size={20} color="#08090C" />
        </TouchableOpacity>

        <View style={styles.uploaderInfo}>
          <Text style={styles.uploaderName}>{uploaderName.toUpperCase()}</Text>
          <Text style={styles.uploadTime}>{uploadTime}</Text>
        </View>
      </View>

      {/* Floating Bottom Bar: Cream Capsule with Share, Download, and Pink Remove Pill */}
      <View style={styles.bottomBarContainer}>
        <View style={styles.capsuleBar}>
          {/* Share Button */}
          <TouchableOpacity
            onPress={handleShare}
            style={styles.iconCircleBtn}
            activeOpacity={0.75}
          >
            <Ionicons name="share-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Download Button */}
          <TouchableOpacity
            onPress={handleDownload}
            style={styles.iconCircleBtn}
            activeOpacity={0.75}
          >
            <Ionicons name="download-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Pink 'THAT'S ME, REMOVE' Pill Button */}
          <TouchableOpacity
            onPress={handleRemove}
            style={[styles.removePinkPill, isRemoved && styles.removePinkPillDone]}
            activeOpacity={0.85}
          >
            <Text style={styles.removePinkText}>
              {isRemoved ? 'REMOVED' : 'THAT’S ME, REMOVE'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  fullPhoto: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    position: 'absolute',
    top: 0,
    left: 0,
  },
  topBar: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    zIndex: 10,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF2DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploaderInfo: {
    justifyContent: 'center',
  },
  uploaderName: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    fontFamily: 'sans-serif-condensed',
  },
  uploadTime: {
    fontSize: 11,
    color: '#FDBA74',
    fontWeight: '700',
    marginTop: 1,
  },
  bottomBarContainer: {
    position: 'absolute',
    bottom: 18,
    left: 12,
    right: 12,
    zIndex: 10,
  },
  capsuleBar: {
    backgroundColor: '#FFF2DC',
    borderRadius: 30,
    padding: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePinkPill: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F7A3B7',
    borderWidth: 1.5,
    borderColor: '#08090C',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  removePinkPillDone: {
    backgroundColor: '#E5E7EB',
  },
  removePinkText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#08090C',
    letterSpacing: 0.5,
    fontFamily: 'sans-serif-condensed',
  },
});
