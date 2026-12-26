import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostTopHeader, HostPillButton, HostErrorLine } from './HostUI';
import { pickShoePhoto } from '../../features/shoes/shoeLockerState';

export interface HostCrewNameScreenProps {
  initialCrewName?: string;
  initialSlug?: string;
  initialLogoUri?: string | null;
  isFromInstagram?: boolean;
  onBack: () => void;
  onNext: (crewName: string, slug: string, logoUri?: string | null) => void;
}

const TAKEN_SLUGS = new Set(['taken', 'altcrew']);

export const HostCrewNameScreen: React.FC<HostCrewNameScreenProps> = ({
  initialCrewName = '',
  initialSlug = '',
  initialLogoUri = null,
  isFromInstagram = false,
  onBack,
  onNext,
}) => {
  const [crewName, setCrewName] = useState(initialCrewName);
  const [slug, setSlug] = useState(initialSlug);
  const [logoUri, setLogoUri] = useState<string | null>(initialLogoUri || null);

  const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9._-]/g, '');
  const isLinkTaken = TAKEN_SLUGS.has(cleanSlug);
  const isComplete = crewName.trim().length > 0 && cleanSlug.length > 0;

  const baseWord = useMemo(() => {
    const words = crewName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(Boolean);
    return words[0] || 'mycrew';
  }, [crewName]);

  const suggestedSlugs = useMemo(
    () => [`${baseWord}.collective`, `${baseWord}.crew`, `${baseWord}.runs`],
    [baseWord]
  );
  const [selectedSuggestion, setSelectedSuggestion] = useState<string>(suggestedSlugs[0]);

  const handleCrewNameChange = (txt: string) => {
    setCrewName(txt);
    if (!slug || slug === crewName.toLowerCase().replace(/[^a-z0-9]/g, '')) {
      setSlug(txt.toLowerCase().replace(/[^a-z0-9._-]/g, ''));
    }
  };

  const handlePrimaryPress = () => {
    if (isLinkTaken) {
      const chosen = selectedSuggestion || suggestedSlugs[0];
      setSlug(chosen);
      onNext(crewName.trim() || 'Your Crew', chosen, logoUri);
      return;
    }
    if (!isComplete) return;
    onNext(crewName.trim(), cleanSlug, logoUri);
  };

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />

      <SafeAreaView style={styles.flexOne}>
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <HostTopHeader currentStep={2} totalSteps={4} onBack={onBack} />

          <ScrollView
            style={styles.flexOne}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <Text style={styles.heading}>What&apos;s your crew called?</Text>
            <Text style={styles.subtitle}>It shows on all your events and tickets.</Text>

            {/* Paper crew card preview */}
            <View style={styles.paperCard}>
              <TouchableOpacity
                style={styles.logoCircle}
                onPress={() => pickShoePhoto('library').then((uri) => uri && setLogoUri(uri))}
                activeOpacity={0.82}
              >
                {logoUri ? (
                  <Image source={{ uri: logoUri }} style={styles.logoImg} resizeMode="cover" />
                ) : (
                  <Ionicons name="image-outline" size={22} color={HOST_COLORS.greyOnPaper} />
                )}
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={styles.paperCrewName} numberOfLines={1}>
                  {crewName.trim() || 'Your crew name'}
                </Text>
                <Text style={styles.paperCrewSlug} numberOfLines={1}>
                  altcrew.in/{cleanSlug || 'your.crew'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.logoBtn}
                onPress={() => pickShoePhoto('camera').then((uri) => uri && setLogoUri(uri))}
                activeOpacity={0.8}
              >
                <Ionicons name="camera-outline" size={16} color={HOST_COLORS.black} />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Crew name</Text>
            <TextInput
              style={styles.darkInput}
              value={crewName}
              onChangeText={handleCrewNameChange}
              placeholder="Enter crew name"
              placeholderTextColor={HOST_COLORS.greyDim}
            />
            {isFromInstagram && <Text style={styles.fromIgNote}>Imported from Instagram</Text>}

            <Text style={[styles.fieldLabel, { marginTop: 18 }]}>Your crew&apos;s link</Text>
            <View style={[styles.linkCard, isLinkTaken && styles.linkCardError]}>
              <Text style={styles.domainPrefix}>altcrew.in/</Text>
              <TextInput
                style={styles.slugInput}
                value={cleanSlug}
                onChangeText={(txt) => setSlug(txt.toLowerCase().replace(/[^a-z0-9._-]/g, ''))}
                placeholder="your.crew"
                placeholderTextColor={HOST_COLORS.greyDim}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {!isLinkTaken && cleanSlug.length > 0 && (
                <View style={styles.freeBadge}>
                  <Ionicons name="checkmark" size={13} color={HOST_COLORS.black} />
                  <Text style={styles.freeBadgeText}>Free</Text>
                </View>
              )}
            </View>

            {isLinkTaken ? (
              <View style={{ marginTop: 8 }}>
                <HostErrorLine message="Another crew already uses this link." />
                <Text style={styles.suggestionsTitle}>Try one of these</Text>
                <View style={{ gap: 8 }}>
                  {suggestedSlugs.map((opt) => {
                    const active = selectedSuggestion === opt;
                    return (
                      <TouchableOpacity
                        key={opt}
                        style={[styles.suggestionCard, active && styles.suggestionCardActive]}
                        onPress={() => setSelectedSuggestion(opt)}
                        activeOpacity={0.85}
                      >
                        <Text
                          style={[
                            styles.suggestionText,
                            active && { color: HOST_COLORS.black },
                          ]}
                        >
                          altcrew.in/{opt}
                        </Text>
                        <Ionicons
                          name={active ? 'checkmark-circle' : 'ellipse-outline'}
                          size={18}
                          color={active ? HOST_COLORS.black : HOST_COLORS.greyDim}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : (
              <Text style={styles.helperNote}>Small letters, no spaces.</Text>
            )}
          </ScrollView>

          <View style={styles.bottomBar}>
            <HostPillButton
              label={isLinkTaken ? 'Use this link' : 'Continue'}
              variant="paper"
              disabled={!isLinkTaken && !isComplete}
              onPress={handlePrimaryPress}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 24 },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 32,
    color: HOST_COLORS.paper,
    lineHeight: 36,
  },
  subtitle: {
    fontSize: 13.5,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.regular,
    marginTop: 4,
    marginBottom: 20,
  },
  paperCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.paper,
    borderRadius: 20,
    padding: 14,
    gap: 12,
    marginBottom: 22,
  },
  logoCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: HOST_COLORS.paperAlt,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: { width: '100%', height: '100%' },
  paperCrewName: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 22,
    color: HOST_COLORS.black,
  },
  paperCrewSlug: {
    fontFamily: HOST_FONTS.medium,
    fontSize: 12,
    color: HOST_COLORS.greyOnPaper,
  },
  logoBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: HOST_COLORS.paperAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: {
    fontSize: 12.5,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.bold,
    marginBottom: 8,
  },
  darkInput: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 16,
    height: 54,
    paddingHorizontal: 16,
    fontSize: 15.5,
    color: HOST_COLORS.paper,
    fontFamily: HOST_FONTS.semibold,
  },
  fromIgNote: {
    fontSize: 12,
    color: HOST_COLORS.greyDim,
    fontFamily: HOST_FONTS.regular,
    marginTop: 6,
  },
  linkCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 16,
    height: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  linkCardError: {
    borderColor: HOST_COLORS.errorOnBlack,
  },
  domainPrefix: {
    fontSize: 14.5,
    color: HOST_COLORS.grey,
    fontFamily: HOST_FONTS.bold,
  },
  slugInput: {
    flex: 1,
    fontSize: 14.5,
    color: HOST_COLORS.paper,
    fontFamily: HOST_FONTS.semibold,
  },
  freeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: HOST_COLORS.success,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  freeBadgeText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 11.5,
    color: HOST_COLORS.black,
  },
  helperNote: {
    fontSize: 12,
    color: HOST_COLORS.greyDim,
    fontFamily: HOST_FONTS.regular,
    marginTop: 8,
  },
  suggestionsTitle: {
    fontSize: 13,
    color: HOST_COLORS.paper,
    fontFamily: HOST_FONTS.bold,
    marginTop: 14,
    marginBottom: 8,
  },
  suggestionCard: {
    backgroundColor: HOST_COLORS.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  suggestionCardActive: {
    backgroundColor: HOST_COLORS.paper,
  },
  suggestionText: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 14,
    color: HOST_COLORS.paper,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingBottom: 22,
  },
});
