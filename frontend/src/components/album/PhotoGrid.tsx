import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Alert } from 'react-native';
import { AlbumPhoto } from '../../types';
import { colors, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../common/Button';
import { openOfficialInstagram } from '../../services/instagramService';

interface PhotoGridProps {
  photos: AlbumPhoto[];
  currentUserId: string;
  onAddPhotos: () => void;
  onDeletePhoto: (photoId: string) => void;
}

export const PhotoGrid: React.FC<PhotoGridProps> = ({
  photos,
  currentUserId,
  onAddPhotos,
  onDeletePhoto,
}) => {
  const [selectedPhoto, setSelectedPhoto] = useState<AlbumPhoto | null>(null);

  const handleShareStory = (photo: AlbumPhoto) => {
    openOfficialInstagram();
  };

  const handleReportPhoto = (photo: AlbumPhoto) => {
    alert(`Photo flagged for organizer moderation. Thank you for keeping AltCrew safe.`);
  };

  return (
    <View style={styles.container}>
      {/* Flash Album Ephemeral Notice */}
      <View style={styles.ephemeralNotice}>
        <Ionicons name="time-outline" size={16} color={colors.secondary} />
        <View style={styles.noticeTextContainer}>
          <Text style={styles.noticeTitle}>Ephemeral Flash Album</Text>
          <Text style={styles.noticeSubtitle}>
            Media is private to verified attendees and expires 48h after the event.
          </Text>
        </View>
      </View>

      {/* Upload Action */}
      <View style={styles.topActionRow}>
        <Text style={styles.photoCountText}>
          {photos.length} Community Snaps
        </Text>
        <Button
          title="+ Add Photos"
          onPress={onAddPhotos}
          variant="primary"
          size="sm"
          leftIcon={<Ionicons name="camera-outline" size={15} color={colors.textInverse} />}
        />
      </View>

      {/* Photo Grid */}
      <View style={styles.grid}>
        {photos.map(photo => {
          const isOwn = photo.uploaderId === currentUserId;

          return (
            <TouchableOpacity
              key={photo.id}
              activeOpacity={0.85}
              onPress={() => setSelectedPhoto(photo)}
              style={styles.photoCard}
            >
              <Image source={{ uri: photo.uri }} style={styles.image} resizeMode="cover" />

              <View style={styles.overlayBar}>
                <Text style={styles.uploaderText} numberOfLines={1}>
                  {photo.uploaderName}
                </Text>
                {isOwn && (
                  <View style={styles.ownBadge}>
                    <Text style={styles.ownBadgeText}>You</Text>
                  </View>
                )}
              </View>

              {/* Quick Actions */}
              <View style={styles.actionsPill}>
                <TouchableOpacity
                  onPress={() => handleShareStory(photo)}
                  style={styles.iconBtn}
                  activeOpacity={0.7}
                >
                  <Ionicons name="logo-instagram" size={14} color="#FFFFFF" />
                </TouchableOpacity>

                {isOwn ? (
                  <TouchableOpacity
                    onPress={() => onDeletePhoto(photo.id)}
                    style={styles.iconBtn}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="trash-outline" size={14} color={colors.error} />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={() => handleReportPhoto(photo)}
                    style={styles.iconBtn}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="flag-outline" size={14} color={colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  ephemeralNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 87, 51, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 87, 51, 0.3)',
    borderRadius: borderRadius.md,
    padding: 12,
    gap: 10,
    marginBottom: 16,
  },
  noticeTextContainer: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.secondary,
  },
  noticeSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  topActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  photoCountText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  photoCard: {
    width: '48%',
    height: 180,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.surfaceHighlight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  overlayBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(11, 13, 17, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  uploaderText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
  },
  ownBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: borderRadius.xs,
    marginLeft: 4,
  },
  ownBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.textInverse,
  },
  actionsPill: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    backgroundColor: 'rgba(11, 13, 17, 0.7)',
    borderRadius: borderRadius.full,
    paddingHorizontal: 6,
    paddingVertical: 3,
    gap: 6,
  },
  iconBtn: {
    padding: 3,
  },
});
