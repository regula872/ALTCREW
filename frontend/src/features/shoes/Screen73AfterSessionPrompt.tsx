import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  StatusBar,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { resolveMediaUrl } from '../../services/apiClient';
import { shoeLockerStore, ShoePairItem } from './shoeLockerState';

const DiscoverPoster1 = require('../../../assets/discover_poster_1.jpg');
const PASTEL_TINTS = ['#DCE7ED', '#DDDCD4', '#E0D4CC', '#D6DCE6'];

export interface Screen73AfterSessionPromptProps {
  visible?: boolean;
  eventName?: string;
  checkInTime?: string;
  distanceKm?: number;
  onClose?: () => void;
  onAddKmToShoe?: (shoeId: string) => void;
  onNotToday?: () => void;
  onStopAsking?: () => void;
  isStandaloneScreen?: boolean;
  onNavigateBoard9Screen?: (screenId: string) => void;
}

export const Screen73AfterSessionPrompt: React.FC<Screen73AfterSessionPromptProps> = ({
  visible = true,
  eventName = 'Recent session',
  distanceKm = 5,
  onClose,
  onAddKmToShoe,
  onNotToday,
  isStandaloneScreen = false,
}) => {
  const insets = useSafeAreaInsets();
  const [shoes, setShoes] = useState<ShoePairItem[]>(() => shoeLockerStore.getShoes());
  const [selectedShoeId, setSelectedShoeId] = useState<string>(
    () => shoeLockerStore.getShoes()[0]?.id || ''
  );
  const [kmToAdd, setKmToAdd] = useState<number>(distanceKm > 0 ? distanceKm : 5);
  const [confirmedTotal, setConfirmedTotal] = useState<number | null>(null);

  useEffect(() => {
    const initial = shoeLockerStore.getShoes();
    setShoes(initial);
    if (initial.length > 0 && !initial.some((s) => s.id === selectedShoeId)) {
      setSelectedShoeId(initial[0].id);
    }
    return shoeLockerStore.subscribe(() => {
      const updated = [...shoeLockerStore.getShoes()];
      setShoes(updated);
      setSelectedShoeId((curr) =>
        updated.some((s) => s.id === curr) ? curr : updated[0]?.id || ''
      );
    });
  }, []);

  const selectedIndex = Math.max(
    0,
    shoes.findIndex((s) => s.id === selectedShoeId)
  );
  const selectedShoe = shoes[selectedIndex];
  const activeTint = PASTEL_TINTS[selectedIndex % PASTEL_TINTS.length];
  const activePhotoUri = selectedShoe?.photoUrl
    ? resolveMediaUrl(selectedShoe.photoUrl) || selectedShoe.photoUrl
    : undefined;

  const handleConfirm = () => {
    if (!selectedShoe) {
      onClose?.();
      return;
    }
    const newTotal = Math.round((selectedShoe.currentKm + kmToAdd) * 10) / 10;
    shoeLockerStore.addKm(selectedShoe.id, kmToAdd);
    setConfirmedTotal(newTotal);
    setTimeout(() => {
      setConfirmedTotal(null);
      if (onAddKmToShoe) onAddKmToShoe(selectedShoe.id);
      else onClose?.();
    }, 950);
  };

  const content =
    confirmedTotal !== null ? (
      <View style={[styles.root, styles.confirmCenter]}>
        <StatusBar barStyle="light-content" />
        <View style={styles.confirmCircle}>
          <Ionicons name="checkmark" size={32} color="#0A0A0B" />
        </View>
        <Text style={styles.confirmHeading}>Added</Text>
        <Text style={styles.confirmSub}>
          {confirmedTotal} km on your {selectedShoe?.name || 'pair'}
        </Text>
      </View>
    ) : (
      <View style={styles.root}>
        <StatusBar barStyle="light-content" />

        {/* Header */}
        <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
          <TouchableOpacity style={styles.circleBtn} onPress={onClose} activeOpacity={0.82}>
            <Ionicons name="close" size={19} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Which pair did you wear?</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.body}>
          {/* Event Banner */}
          <View style={styles.eventBanner}>
            <Image source={DiscoverPoster1} style={styles.eventThumb} resizeMode="cover" />
            <View style={{ flex: 1 }}>
              <Text style={styles.eventName} numberOfLines={1}>
                {eventName}
              </Text>
              <Text style={styles.eventSub}>Done this morning</Text>
            </View>
          </View>

          {/* Center Stage */}
          <View style={styles.centerStage}>
            <View style={[styles.shoePreviewCard, { backgroundColor: activeTint }]}>
              {activePhotoUri ? (
                <Image
                  source={{ uri: activePhotoUri }}
                  style={styles.shoePreviewImg}
                  resizeMode="contain"
                />
              ) : (
                <Ionicons name="footsteps-outline" size={64} color="rgba(10,10,11,0.35)" />
              )}
              <Text style={styles.previewPairLabel} numberOfLines={1}>
                {selectedShoe?.name || 'Add a pair in Shoe locker'}
              </Text>
            </View>

            {/* Bold - {km} km + Stepper */}
            <View style={styles.stepperRow}>
              <TouchableOpacity
                style={styles.stepCircle}
                onPress={() => setKmToAdd((v) => Math.max(1, Math.round((v - 1) * 10) / 10))}
                activeOpacity={0.82}
              >
                <Ionicons name="remove" size={22} color="#FFFFFF" />
              </TouchableOpacity>

              <Text style={styles.stepperKmText}>{kmToAdd} km</Text>

              <TouchableOpacity
                style={styles.stepCircle}
                onPress={() => setKmToAdd((v) => Math.round((v + 1) * 10) / 10)}
                activeOpacity={0.82}
              >
                <Ionicons name="add" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Mini Shoe Thumbnail Selector */}
            {shoes.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.thumbRow}
              >
                {shoes.map((shoe, idx) => {
                  const active = shoe.id === selectedShoe?.id;
                  const tint = PASTEL_TINTS[idx % PASTEL_TINTS.length];
                  const uri = shoe.photoUrl ? resolveMediaUrl(shoe.photoUrl) || shoe.photoUrl : undefined;
                  return (
                    <TouchableOpacity
                      key={shoe.id}
                      onPress={() => {
                        setSelectedShoeId(shoe.id);
                        shoeLockerStore.setSelectedShoeId(shoe.id);
                      }}
                      style={[
                        styles.thumbTile,
                        { backgroundColor: tint },
                        active && styles.thumbTileActive,
                      ]}
                    >
                      {uri ? (
                        <Image source={{ uri }} style={styles.thumbImg} resizeMode="contain" />
                      ) : (
                        <Ionicons name="footsteps-outline" size={18} color="#0A0A0B" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* Footer */}
          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <TouchableOpacity
              style={styles.whiteCtaBtn}
              onPress={handleConfirm}
              activeOpacity={0.88}
            >
              <Text style={styles.whiteCtaText}>Add {kmToAdd} km</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onNotToday || onClose}
              style={styles.notTodayBtn}
              activeOpacity={0.78}
            >
              <Text style={styles.notTodayText}>Not today</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );

  if (isStandaloneScreen) {
    return content;
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      {content}
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0A0A0B' },
  confirmCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  confirmCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  confirmHeading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 30,
    color: '#FFFFFF',
  },
  confirmSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    color: '#8E929B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#252832',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 20,
    color: '#FFFFFF',
  },
  body: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  eventBanner: {
    backgroundColor: '#F5F4F0',
    borderRadius: 20,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  eventThumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
  },
  eventName: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 17,
    color: '#0A0A0B',
  },
  eventSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: '#6B6A64',
    marginTop: 1,
  },
  centerStage: {
    alignItems: 'center',
    gap: 22,
  },
  shoePreviewCard: {
    width: '100%',
    height: 220,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  shoePreviewImg: {
    width: '88%',
    height: '78%',
  },
  previewPairLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#0A0A0B',
    marginTop: 6,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 28,
  },
  stepCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#2B2F3A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperKmText: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 42,
    color: '#FFFFFF',
    minWidth: 120,
    textAlign: 'center',
  },
  thumbRow: {
    gap: 10,
    paddingHorizontal: 6,
  },
  thumbTile: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbTileActive: {
    borderColor: '#FFFFFF',
  },
  thumbImg: {
    width: '88%',
    height: '88%',
  },
  footer: {
    gap: 10,
  },
  whiteCtaBtn: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whiteCtaText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#0A0A0B',
  },
  notTodayBtn: {
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  notTodayText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14,
    color: '#8E929B',
  },
});
