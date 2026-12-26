import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../auth/AuthOnboardingHeader';
import { shoeLockerStore, promptShoePhotoSource } from './shoeLockerState';

export interface Screen72AddPairProps {
  onBack?: () => void;
  onSavePair?: (data: {
    nickname: string;
    startingKm: number;
    warnAtKm: number;
    usage: 'ROAD' | 'TRAIL' | 'BOTH';
    photoUrl?: string;
  }) => void;
  onNavigateBoard9Screen?: (screenId: string) => void;
}

const CATEGORIES = ['Running', 'Walking', 'Trekking', 'Other'] as const;
const STARTING_CHIPS = [0, 10, 30, 50, 100] as const;

export const Screen72AddPair: React.FC<Screen72AddPairProps> = ({
  onBack,
  onSavePair,
}) => {
  const insets = useSafeAreaInsets();
  const [nickname, setNickname] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Running');
  const [customCategory, setCustomCategory] = useState('');
  const customCategoryRef = useRef<any>(null);
  const [startingKm, setStartingKm] = useState('0');
  const [warnAtKm, setWarnAtKm] = useState('600');
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [savedConfirmed, setSavedConfirmed] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(() =>
    shoeLockerStore.consumePendingPhotoUrl()
  );

  useEffect(() => {
    const pending = shoeLockerStore.consumePendingPhotoUrl();
    if (pending) setPhotoUrl(pending);
  }, []);

  const numericStartingKm = Math.max(0, parseFloat(startingKm) || 0);
  const numericWarnAtKm = Math.max(1, parseInt(warnAtKm, 10) || 600);

  const effectiveCategory =
    category === 'Other' ? customCategory.trim() || 'Other' : category;

  const handleSave = () => {
    const cleanName = nickname.trim() || `${effectiveCategory} pair`;
    const mappedUsage: 'ROAD' | 'TRAIL' | 'BOTH' =
      effectiveCategory === 'Trekking' ? 'TRAIL' : effectiveCategory === 'Running' ? 'ROAD' : 'BOTH';

    shoeLockerStore.addPair({
      nickname: cleanName,
      startingKm: numericStartingKm,
      warnAtKm: numericWarnAtKm,
      usageLabel: `Used for ${effectiveCategory.toLowerCase()}`,
      photoUrl,
    });

    setSavedConfirmed(true);
    setTimeout(() => {
      if (onSavePair) {
        onSavePair({
          nickname: cleanName,
          startingKm: numericStartingKm,
          warnAtKm: numericWarnAtKm,
          usage: mappedUsage,
          photoUrl,
        });
      } else if (onBack) {
        onBack();
      }
    }, 650);
  };

  if (savedConfirmed) {
    return (
      <View style={[styles.root, styles.confirmCenter]}>
        <StatusBar barStyle="light-content" />
        <View style={styles.confirmCircle}>
          <Ionicons name="checkmark" size={32} color="#0A0A0B" />
        </View>
        <Text style={styles.confirmHeading}>In the locker</Text>
        <Text style={styles.confirmSub}>
          {nickname.trim() || `${category} pair`} · {numericStartingKm} km
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <TouchableOpacity style={styles.circleBtn} onPress={onBack} activeOpacity={0.82}>
          <Ionicons name="close" size={19} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Your pair</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 96 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 256px Photo Card */}
        <View style={styles.photoCard}>
          {photoUrl ? (
            <Image
              source={{ uri: photoUrl }}
              style={styles.photoImg}
              resizeMode={fitMode}
            />
          ) : (
            <Ionicons name="footsteps-outline" size={64} color="rgba(10,10,11,0.32)" />
          )}

          {/* Bottom-left Cut out | Full photo toggle */}
          <View style={styles.fitToggleWrap}>
            <TouchableOpacity
              style={[styles.fitBtn, fitMode === 'contain' && styles.fitBtnActive]}
              onPress={() => setFitMode('contain')}
            >
              <Text style={[styles.fitText, fitMode === 'contain' && styles.fitTextActive]}>
                Cut out
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.fitBtn, fitMode === 'cover' && styles.fitBtnActive]}
              onPress={() => setFitMode('cover')}
            >
              <Text style={[styles.fitText, fitMode === 'cover' && styles.fitTextActive]}>
                Full photo
              </Text>
            </TouchableOpacity>
          </View>

          {/* Bottom-right camera button */}
          <TouchableOpacity
            style={styles.cameraCircleBtn}
            onPress={() => promptShoePhotoSource((url) => setPhotoUrl(url))}
            activeOpacity={0.84}
          >
            <Ionicons name="camera-outline" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Large Borderless Name Input */}
        <View style={styles.nameRow}>
          <TextInput
            style={styles.nameInput}
            value={nickname}
            onChangeText={setNickname}
            placeholder="Name this pair"
            placeholderTextColor="#5C606B"
          />
          <Ionicons name="pencil-outline" size={18} color="#8E929B" />
        </View>

        {/* Category Pills */}
        <View style={styles.categoryRow}>
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.catPill, active && styles.catPillActive]}
                onPress={() => {
                  setCategory(cat);
                  if (cat === 'Other') {
                    setTimeout(() => customCategoryRef.current?.focus(), 80);
                  }
                }}
                activeOpacity={0.84}
              >
                <Text style={[styles.catText, active && styles.catTextActive]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {category === 'Other' && (
          <TextInput
            ref={customCategoryRef}
            style={styles.customCategoryInput}
            value={customCategory}
            onChangeText={setCustomCategory}
            placeholder="Type what you use them for"
            placeholderTextColor="#5C606B"
            autoFocus
            returnKeyType="done"
          />
        )}

        {/* Already on them */}
        <View style={styles.sectionBlock}>
          <View style={styles.labelRow}>
            <Text style={styles.sectionLabel}>Already on them</Text>
            <Text style={styles.sectionValue}>{numericStartingKm} km</Text>
          </View>
          <View style={styles.kmTypeBox}>
            <TextInput
              style={styles.kmTypeInput}
              value={startingKm}
              onChangeText={(txt) => setStartingKm(txt.replace(/[^0-9.]/g, ''))}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor="#5C606B"
            />
            <Text style={styles.kmTypeSuffix}>km</Text>
          </View>
          <View style={styles.chipsRow}>
            {STARTING_CHIPS.map((km) => {
              const active = numericStartingKm === km;
              return (
                <TouchableOpacity
                  key={km}
                  style={[styles.kmChip, active && styles.kmChipActive]}
                  onPress={() => setStartingKm(String(km))}
                  activeOpacity={0.82}
                >
                  <Text style={[styles.kmChipText, active && styles.kmChipTextActive]}>
                    {km} km
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Remind me at Stepper + Type Input */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>Remind me at</Text>
          <View style={styles.stepperRow}>
            <TouchableOpacity
              style={styles.stepCircle}
              onPress={() =>
                setWarnAtKm(String(Math.max(100, numericWarnAtKm - 100)))
              }
              activeOpacity={0.82}
            >
              <Ionicons name="remove" size={20} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={styles.stepInputWrap}>
              <TextInput
                style={styles.stepInput}
                value={warnAtKm}
                onChangeText={(txt) => setWarnAtKm(txt.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                placeholder="600"
                placeholderTextColor="#5C606B"
              />
              <Text style={styles.kmTypeSuffix}>km</Text>
            </View>

            <TouchableOpacity
              style={styles.stepCircle}
              onPress={() =>
                setWarnAtKm(String(Math.min(5000, numericWarnAtKm + 100)))
              }
              activeOpacity={0.82}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Bottom White Pill */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, 16) + 8 },
        ]}
      >
        <TouchableOpacity
          style={styles.whiteCtaBtn}
          onPress={handleSave}
          activeOpacity={0.88}
        >
          <Text style={styles.whiteCtaText}>Put them in the locker</Text>
        </TouchableOpacity>
      </View>
    </View>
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
    fontSize: 22,
    color: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  photoCard: {
    height: 256,
    borderRadius: 26,
    backgroundColor: '#DDDCD4',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 22,
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  fitToggleWrap: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    flexDirection: 'row',
    backgroundColor: 'rgba(10,10,11,0.72)',
    borderRadius: 999,
    padding: 3,
  },
  fitBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  fitBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  fitText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  fitTextActive: {
    color: '#0A0A0B',
  },
  cameraCircleBtn: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(10,10,11,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#252832',
    paddingBottom: 10,
    marginBottom: 20,
  },
  nameInput: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 28,
    color: '#FFFFFF',
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  customCategoryInput: {
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#252832',
    borderRadius: 14,
    height: 48,
    paddingHorizontal: 14,
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 14.5,
    color: '#FFFFFF',
    marginBottom: 20,
  },
  catPill: {
    paddingHorizontal: 16,
    height: 42,
    borderRadius: 999,
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#252832',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catPillActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  catText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  catTextActive: {
    color: '#0A0A0B',
    fontFamily: ONBOARDING_FONTS.bold,
  },
  sectionBlock: {
    marginBottom: 22,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#8E929B',
    marginBottom: 10,
  },
  sectionValue: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 20,
    color: '#FFFFFF',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kmTypeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#252832',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 10,
  },
  kmTypeInput: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
  },
  kmTypeSuffix: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13.5,
    color: '#8E929B',
  },
  stepInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 110,
  },
  stepInput: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 26,
    color: '#FFFFFF',
    textAlign: 'center',
    minWidth: 64,
  },
  kmChip: {
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#252832',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  kmChipActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  kmChipText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  kmChipTextActive: {
    color: '#0A0A0B',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#17191F',
    borderWidth: 1,
    borderColor: '#252832',
    borderRadius: 20,
    padding: 10,
  },
  stepCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#252832',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 26,
    color: '#FFFFFF',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: '#0A0A0B',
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
});
