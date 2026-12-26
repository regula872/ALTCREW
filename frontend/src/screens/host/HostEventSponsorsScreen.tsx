import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from '../../features/tickets/BookingConfirmationViews';

export interface SponsorItem {
  id: string;
  name: string;
  link: string;
  logoUri?: string | null;
}

export interface HostEventSponsorsScreenProps {
  initialSponsors?: SponsorItem[];
  onBack: () => void;
  onSave: (sponsors: SponsorItem[]) => void;
}

const normalizeSponsorsList = (raw?: any[]): SponsorItem[] =>
  raw && raw.length > 0
    ? raw.map((s: any, idx) => ({
        id: s.id || `sp_${idx}`,
        name: s.name || '',
        link: s.link || s.websiteUrl || '',
        logoUri: s.logoUri || s.logoUrl || null,
      }))
    : [{ id: 'sp-1', name: '', link: '', logoUri: null }];

export const HostEventSponsorsScreen: React.FC<HostEventSponsorsScreenProps> = ({
  initialSponsors,
  onBack,
  onSave,
}) => {
  const [sponsors, setSponsors] = useState<SponsorItem[]>(() =>
    normalizeSponsorsList(initialSponsors)
  );

  const initialKey = JSON.stringify(initialSponsors || []);
  const syncedKeyRef = useRef(initialKey);

  useEffect(() => {
    if (syncedKeyRef.current !== initialKey) {
      syncedKeyRef.current = initialKey;
      setSponsors(normalizeSponsorsList(initialSponsors));
    }
  }, [initialKey, initialSponsors]);

  const handleRemoveSponsor = (id: string) => {
    setSponsors((prev) => {
      const remaining = prev.filter((item) => item.id !== id);
      return remaining.length > 0
        ? remaining
        : [{ id: `sp_${Date.now()}`, name: '', link: '', logoUri: null }];
    });
  };

  const handleSaveSponsors = () => {
    const incomplete = sponsors.find(
      (s) => !s.name.trim() && (Boolean(s.logoUri) || s.link.trim().length > 0)
    );
    if (incomplete) {
      Alert.alert('Sponsor name required', 'Enter a sponsor name for every logo or link you added.');
      return;
    }
    const cleaned = sponsors
      .filter((s) => s.name.trim().length > 0)
      .map((s) => ({
        ...s,
        name: s.name.trim(),
        link: s.link.trim(),
      }));
    onSave(cleaned);
  };

  const handleUpdateSponsor = (
    id: string,
    field: 'name' | 'link' | 'logoUri',
    value: string | null
  ) => {
    setSponsors((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handlePickLogo = async (id: string) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Photo library access is required to choose a logo.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.72,
        base64: true,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        const asset = res.assets[0];
        const resolvedLogo = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        handleUpdateSponsor(id, 'logoUri', resolvedLogo);
      }
    } catch {
      Alert.alert('Upload', 'Could not pick logo.');
    }
  };

  const handleAddSponsor = () => {
    setSponsors((prev) => [
      ...prev,
      {
        id: `sp_${Date.now()}`,
        name: '',
        link: '',
        logoUri: null,
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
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
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.heading}>Sponsors</Text>
          <Text style={styles.subtitle}>
            Their logos show at the bottom of your event page.
          </Text>

          {sponsors.map((sponsor, idx) => (
            <View key={sponsor.id} style={idx > 0 ? styles.sponsorBlockSpaced : styles.sponsorBlock}>
              <View style={styles.topInputRow}>
                <TouchableOpacity
                  onPress={() => handlePickLogo(sponsor.id)}
                  activeOpacity={0.85}
                  style={styles.logoUploadBox}
                >
                  {sponsor.logoUri ? (
                    <Image
                      source={{ uri: sponsor.logoUri }}
                      style={styles.logoImg}
                      resizeMode="contain"
                    />
                  ) : (
                    <>
                      <Ionicons name="share-outline" size={18} color="#111214" />
                      <Text style={styles.logoLabel}>Logo</Text>
                    </>
                  )}
                </TouchableOpacity>

                <View style={styles.nameCol}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={styles.fieldLabel}>Sponsor name</Text>
                    {(sponsors.length > 1 || Boolean(sponsor.name || sponsor.link || sponsor.logoUri)) && (
                      <TouchableOpacity
                        onPress={() => handleRemoveSponsor(sponsor.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityLabel="Remove sponsor"
                      >
                        <Text style={{ fontFamily: ONBOARDING_FONTS.semibold, fontSize: 12, color: '#DC2626', marginBottom: 6 }}>
                          Remove
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <View style={styles.inputCard}>
                    <TextInput
                      style={styles.textInput}
                      value={sponsor.name}
                      onChangeText={(txt) => handleUpdateSponsor(sponsor.id, 'name', txt)}
                      placeholder="Enter sponsor name"
                      placeholderTextColor="#9A9994"
                    />
                  </View>
                </View>
              </View>

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
                Their website or Instagram (optional)
              </Text>
              <View style={styles.inputCard}>
                <TextInput
                  style={styles.textInput}
                  value={sponsor.link}
                  onChangeText={(txt) => handleUpdateSponsor(sponsor.id, 'link', txt)}
                  placeholder="Website or @handle"
                  placeholderTextColor="#9A9994"
                  autoCapitalize="none"
                />
              </View>
            </View>
          ))}

          <TouchableOpacity
            onPress={handleAddSponsor}
            activeOpacity={0.86}
            style={styles.addAnotherBtn}
          >
            <Ionicons name="add" size={18} color="#111214" />
            <Text style={styles.addAnotherText}>Add another sponsor</Text>
          </TouchableOpacity>

          <Text style={styles.footerCaption}>
            Use a PNG with a clear background. Logos show in black and white so the page stays clean.
          </Text>
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={handleSaveSponsors}
            activeOpacity={0.88}
            style={styles.blackPillBtn}
          >
            <Text style={styles.blackPillText}>Save sponsors</Text>
          </TouchableOpacity>
        </View>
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
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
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
    color: '#6D6C67',
    marginTop: 6,
    marginBottom: 18,
  },
  sponsorBlock: {
    marginBottom: 14,
  },
  sponsorBlockSpaced: {
    marginTop: 10,
    marginBottom: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#DCDAD2',
  },
  topInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  logoUploadBox: {
    width: 72,
    height: 74,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#B8B7B2',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    overflow: 'hidden',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  logoLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12,
    color: '#111214',
  },
  nameCol: {
    flex: 1,
  },
  fieldLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#6D6C67',
    marginBottom: 7,
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 50,
    justifyContent: 'center',
  },
  textInput: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 14.5,
    color: '#111214',
    padding: 0,
  },
  addAnotherBtn: {
    height: 48,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  addAnotherText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#111214',
  },
  footerCaption: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
    color: '#7A7974',
    marginTop: 12,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 22,
  },
  blackPillBtn: {
    height: 56,
    borderRadius: 999,
    backgroundColor: '#0F1012',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blackPillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15.5,
    color: '#FFFFFF',
  },
});
