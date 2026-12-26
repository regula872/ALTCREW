import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';

const DiscoverPoster2 = require('../../../assets/discover_poster_2.jpg');
const DiscoverPoster3 = require('../../../assets/discover_poster_3.jpg');

export interface FlashAlbumRemovalRequest {
  id: string;
  photoId: string;
  photoUri: string;
  reason: string;
  addedBy: string;
  addedAtLabel: string;
}

export interface HostFlashAlbumRemovalRequestsScreenProps {
  requests: FlashAlbumRemovalRequest[];
  onBack: () => void;
  onRemovePhoto: (request: FlashAlbumRemovalRequest) => void;
  onKeepPhoto: (request: FlashAlbumRemovalRequest) => void;
}

const FALLBACK_THUMBS = [DiscoverPoster2, DiscoverPoster3];

export const HostFlashAlbumRemovalRequestsScreen: React.FC<
  HostFlashAlbumRemovalRequestsScreenProps
> = ({ requests, onBack, onRemovePhoto, onKeepPhoto }) => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        {/* Back Button */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.82}
            style={styles.backCircleBtn}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color="#111214" />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>Removal requests</Text>
          <Text style={styles.subtitle}>
            Guests can&apos;t remove other people&apos;s photos. You can.{'\n'}The person who asked stays anonymous.
          </Text>

          {requests.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No open requests</Text>
              <Text style={styles.emptySub}>
                Any photo removal requests from guests appear here.
              </Text>
            </View>
          ) : (
            requests.map((request, idx) => {
              const imgSource =
                request.photoUri && request.photoUri.startsWith('http')
                  ? { uri: request.photoUri }
                  : FALLBACK_THUMBS[idx % FALLBACK_THUMBS.length];

              return (
                <View key={request.id} style={styles.requestCard}>
                  <View style={styles.cardTopRow}>
                    <Image source={imgSource} style={styles.thumbImg} resizeMode="cover" />
                    <View style={styles.reasonCol}>
                      <Text style={styles.reasonQuote}>&ldquo;{request.reason}&rdquo;</Text>
                      <Text style={styles.metaText}>
                        Added by {request.addedBy}. {request.addedAtLabel}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      onPress={() => onKeepPhoto(request)}
                      activeOpacity={0.85}
                      style={styles.keepPill}
                    >
                      <Text style={styles.keepPillText}>Keep it</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => onRemovePhoto(request)}
                      activeOpacity={0.88}
                      style={styles.removePill}
                    >
                      <Text style={styles.removePillText}>Remove photo</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}

          <Text style={styles.footerCaption}>
            Removed photos leave the album for everyone. The uploader is told. If you keep it, the guest who asked is told.
          </Text>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  container: {
    flex: 1,
    backgroundColor: STONE_BG,
  },
  topHeader: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 6,
  },
  backCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 28,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: '#111214',
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#6D6C67',
    marginTop: 6,
    marginBottom: 18,
  },
  requestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  thumbImg: {
    width: 68,
    height: 68,
    borderRadius: 14,
    backgroundColor: '#111214',
    marginRight: 12,
  },
  reasonCol: {
    flex: 1,
    paddingTop: 2,
  },
  reasonQuote: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    lineHeight: 19,
    color: '#111214',
  },
  metaText: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#7A7974',
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  keepPill: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E3DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keepPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#111214',
  },
  removePill: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#B4281E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#111214',
  },
  emptySub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13,
    color: '#7A7974',
    marginTop: 4,
  },
  footerCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: '#7A7974',
    marginTop: 6,
  },
});
