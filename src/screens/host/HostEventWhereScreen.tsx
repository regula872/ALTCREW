import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOST_COLORS, HOST_FONTS } from './hostDesign';
import { HostFadeScreen, HostPillButton } from './HostUI';
import { EventBuilderHeader } from './EventBuilderHeader';

export interface EventWhereData {
  locationName: string;
  tips: string;
  hideExactAddress?: boolean;
}

export interface HostEventWhereScreenProps {
  initialLocation?: string;
  initialTips?: string;
  eventName?: string;
  onBack: () => void;
  onExitBuilder?: () => void;
  onDeleteDraft?: () => void;
  onConfirm: (data: EventWhereData) => void;
  onOpenSearch?: () => void;
}

const QUICK_PLACES = [
  { name: 'Cubbon Park Bandstand', area: 'Central Bengaluru' },
  { name: 'KBR Park Main Gate', area: 'Jubilee Hills' },
  { name: 'Marine Drive Promenade', area: 'South Mumbai' },
];

export const HostEventWhereScreen: React.FC<HostEventWhereScreenProps> = ({
  initialLocation = '',
  initialTips = '',
  eventName,
  onBack,
  onExitBuilder,
  onDeleteDraft,
  onConfirm,
  onOpenSearch,
}) => {
  const [locationName, setLocationName] = useState(initialLocation || '');
  const [tips, setTips] = useState(initialTips || '');
  const [hideExactAddress, setHideExactAddress] = useState(false);

  useEffect(() => {
    if (initialLocation) setLocationName(initialLocation);
  }, [initialLocation]);

  useEffect(() => {
    if (initialTips !== undefined) setTips(initialTips);
  }, [initialTips]);

  return (
    <HostFadeScreen style={styles.root}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.flexOne}>
        <EventBuilderHeader
          currentStep={5}
          totalSteps={8}
          onBack={onBack}
          onExitBuilder={onExitBuilder}
          onDeleteDraft={onDeleteDraft}
          eventName={eventName}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading}>Where do we meet?</Text>

          {/* Search Bar */}
          <TouchableOpacity
            onPress={onOpenSearch}
            activeOpacity={onOpenSearch ? 0.85 : 1}
            style={styles.searchBar}
          >
            <Ionicons name="search" size={18} color={HOST_COLORS.grey} />
            {onOpenSearch ? (
              <Text
                style={[styles.searchText, !locationName && { color: HOST_COLORS.greyDim }]}
                numberOfLines={1}
              >
                {locationName || 'Search meeting spot'}
              </Text>
            ) : (
              <TextInput
                style={styles.searchInput}
                value={locationName}
                onChangeText={setLocationName}
                placeholder="Search meeting spot"
                placeholderTextColor={HOST_COLORS.greyDim}
              />
            )}
          </TouchableOpacity>

          {/* Quick place rows */}
          <Text style={styles.sectionLabel}>Quick places</Text>
          <View style={styles.quickCard}>
            {QUICK_PLACES.map((place, idx) => (
              <React.Fragment key={place.name}>
                {idx > 0 && <View style={styles.divider} />}
                <TouchableOpacity
                  style={styles.placeRow}
                  onPress={() => setLocationName(place.name)}
                  activeOpacity={0.82}
                >
                  <Ionicons name="location-outline" size={18} color={HOST_COLORS.paper} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.placeName}>{place.name}</Text>
                    <Text style={styles.placeArea}>{place.area}</Text>
                  </View>
                  {locationName === place.name && (
                    <Ionicons name="checkmark-circle" size={18} color={HOST_COLORS.success} />
                  )}
                </TouchableOpacity>
              </React.Fragment>
            ))}
          </View>

          {/* Finding-it tip */}
          <Text style={styles.sectionLabel}>Tip for finding you (optional)</Text>
          <TextInput
            style={styles.darkInput}
            value={tips}
            onChangeText={setTips}
            placeholder="e.g. Meet by the coffee cart near Gate 2"
            placeholderTextColor={HOST_COLORS.greyDim}
          />

          {/* Hide exact address toggle */}
          <View style={styles.toggleRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.toggleTitle}>Hide exact address until booked</Text>
              <Text style={styles.toggleSub}>Guests only see the general area before paying.</Text>
            </View>
            <Switch
              value={hideExactAddress}
              onValueChange={setHideExactAddress}
              trackColor={{ false: '#2F3136', true: HOST_COLORS.paper }}
              thumbColor={hideExactAddress ? HOST_COLORS.black : HOST_COLORS.grey}
            />
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <HostPillButton
            label="Confirm place"
            variant="paper"
            onPress={() => {
              if (!locationName.trim()) {
                Alert.alert('Meeting spot needed', 'Search or type where guests should meet.');
                return;
              }
              onConfirm({
                locationName: locationName.trim(),
                tips: tips.trim(),
                hideExactAddress,
              });
            }}
          />
        </View>
      </SafeAreaView>
    </HostFadeScreen>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: HOST_COLORS.black },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  heading: {
    fontFamily: HOST_FONTS.heading,
    fontSize: 34,
    lineHeight: 38,
    color: HOST_COLORS.paper,
    marginBottom: 18,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 999,
    height: 52,
    paddingHorizontal: 16,
  },
  searchText: { flex: 1, fontFamily: HOST_FONTS.medium, fontSize: 14.5, color: HOST_COLORS.paper },
  searchInput: { flex: 1, fontFamily: HOST_FONTS.medium, fontSize: 14.5, color: HOST_COLORS.paper },
  sectionLabel: {
    fontFamily: HOST_FONTS.bold,
    fontSize: 13,
    color: HOST_COLORS.grey,
    marginTop: 22,
    marginBottom: 10,
  },
  quickCard: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 20,
    paddingHorizontal: 16,
  },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  placeName: { fontFamily: HOST_FONTS.bold, fontSize: 14, color: HOST_COLORS.paper },
  placeArea: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 1 },
  divider: { height: 1, backgroundColor: HOST_COLORS.dividerOnDark },
  darkInput: {
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 16,
    height: 52,
    paddingHorizontal: 16,
    fontFamily: HOST_FONTS.medium,
    fontSize: 14.5,
    color: HOST_COLORS.paper,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HOST_COLORS.card,
    borderWidth: 1,
    borderColor: HOST_COLORS.cardBorder,
    borderRadius: 18,
    padding: 16,
    marginTop: 16,
  },
  toggleTitle: { fontFamily: HOST_FONTS.bold, fontSize: 14, color: HOST_COLORS.paper },
  toggleSub: { fontFamily: HOST_FONTS.regular, fontSize: 12, color: HOST_COLORS.grey, marginTop: 2 },
  bottomBar: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 22 },
});
