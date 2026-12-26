import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { AltEvent } from '../../types';
import { locationService, UserLocation } from '../../services/locationService';
import { useApp } from '../../store/AppContext';

interface Screen03PickActivitiesProps {
  userName?: string;
  initialSelected?: string[];
  initialCity?: string;
  onBack: () => void;
  onComplete: (selected: string[], location?: UserLocation, date?: string) => void;
  onSelectEvent?: (event: AltEvent) => void;
}

const ACTIVITIES_LIST = [
  { id: '01', name: 'RUNNING', icon: 'walk' },
  { id: '02', name: 'CYCLING', icon: 'bicycle' },
  { id: '03', name: 'WALKING', icon: 'footsteps' },
  { id: '04', name: 'TREKKING', icon: 'triangle' },
  { id: '05', name: 'YOGA', icon: 'leaf' },
  { id: '06', name: 'LIFTING', icon: 'barbell' },
  { id: '07', name: 'SWIMMING', icon: 'water' },
  { id: '08', name: 'HIIT', icon: 'flame' },
  { id: '09', name: 'DANCE', icon: 'musical-notes' },
];

interface PopularCity {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const POPULAR_CITIES: PopularCity[] = [
  { id: 'chennai', name: 'Chennai', icon: 'business-outline' },
  { id: 'hyderabad', name: 'Hyderabad', icon: 'trail-sign-outline' },
  { id: 'mumbai', name: 'Mumbai', icon: 'boat-outline' },
  { id: 'bengaluru', name: 'Bengaluru', icon: 'leaf-outline' },
  { id: 'vizag', name: 'Vizag', icon: 'water-outline' },
];

const OTHER_CITIES = [
  'Ahmedabad',
  'Chandigarh',
  'Coimbatore',
  'Delhi NCR',
  'Goa',
  'Indore',
  'Jaipur',
  'Kochi',
  'Kolkata',
  'Lucknow',
  'Mysuru',
  'Nagpur',
  'Pune',
  'Surat',
  'Trivandrum',
  'Vadodara',
  'Vijayawada',
];

const CITY_COORDINATES: Record<string, { latitude: number; longitude: number }> = {
  Chennai: { latitude: 13.0827, longitude: 80.2707 },
  Hyderabad: { latitude: 17.3850, longitude: 78.4867 },
  Mumbai: { latitude: 19.0760, longitude: 72.8777 },
  Bengaluru: { latitude: 12.9716, longitude: 77.5946 },
  Vizag: { latitude: 17.6868, longitude: 83.2185 },
  'Delhi NCR': { latitude: 28.6139, longitude: 77.2090 },
  Ahmedabad: { latitude: 23.0225, longitude: 72.5714 },
  Chandigarh: { latitude: 30.7333, longitude: 76.7794 },
  Coimbatore: { latitude: 11.0168, longitude: 76.9558 },
  Goa: { latitude: 15.2993, longitude: 74.1240 },
  Indore: { latitude: 22.7196, longitude: 75.8577 },
  Jaipur: { latitude: 26.9124, longitude: 75.7873 },
  Kochi: { latitude: 9.9312, longitude: 76.2673 },
  Kolkata: { latitude: 22.5726, longitude: 88.3639 },
  Lucknow: { latitude: 26.8467, longitude: 80.9462 },
  Mysuru: { latitude: 12.2958, longitude: 76.6394 },
  Nagpur: { latitude: 21.1458, longitude: 79.0882 },
  Pune: { latitude: 18.5204, longitude: 73.8567 },
  Surat: { latitude: 21.1702, longitude: 72.8311 },
  Trivandrum: { latitude: 8.5241, longitude: 76.9366 },
  Vadodara: { latitude: 22.3072, longitude: 73.1812 },
  Vijayawada: { latitude: 16.5062, longitude: 80.6480 },
};

export const Screen03PickActivities: React.FC<Screen03PickActivitiesProps> = ({
  userName = 'ATHLETE',
  initialSelected = ['RUNNING'],
  initialCity,
  onBack,
  onComplete,
}) => {
  const { userLocation: globalLocation, setUserLocation: setGlobalLocation, events } = useApp();

  // Location / City State
  const [selectedCity, setSelectedCity] = useState<string | null>(
    initialCity || (globalLocation?.city ? globalLocation.city : null)
  );
  const [location, setLocation] = useState<UserLocation | null>(globalLocation || null);
  const [isCityPickerOpen, setIsCityPickerOpen] = useState(false);
  const [isDetectingGPS, setIsDetectingGPS] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Activity selections
  const [selectedActivities, setSelectedActivities] = useState<string[]>(
    initialSelected.length > 0 ? Array.from(new Set(initialSelected)) : ['RUNNING']
  );

  const displayName = userName.toUpperCase();
  const isCityChosen = Boolean(selectedCity);

  const toggleActivity = (name: string) => {
    if (!isCityChosen) return;
    if (selectedActivities.includes(name)) {
      setSelectedActivities(selectedActivities.filter((item) => item !== name));
    } else {
      setSelectedActivities([...selectedActivities, name]);
    }
  };

  // Helper to select a city and update app state
  const handleSelectCity = async (cityName: string, detectedLoc?: UserLocation) => {
    setSelectedCity(cityName);
    const coords = detectedLoc?.coordinates || CITY_COORDINATES[cityName] || { latitude: 12.9716, longitude: 77.5946 };
    const loc: UserLocation = detectedLoc || {
      address: `${cityName}, India`,
      city: cityName,
      coordinates: coords,
      isCurrentLocation: false,
    };
    setLocation(loc);
    await setGlobalLocation(loc);
    setIsCityPickerOpen(false);
    setSearchQuery('');
  };

  // GPS Location detection handler
  const handleDetectMyLocation = async () => {
    setIsDetectingGPS(true);
    try {
      const loc = await locationService.getCurrentLocation();
      let matchedCity = 'Bengaluru';
      const rawCity = (loc.city || loc.address || '').toLowerCase();
      if (rawCity.includes('hyderabad')) matchedCity = 'Hyderabad';
      else if (rawCity.includes('chennai')) matchedCity = 'Chennai';
      else if (rawCity.includes('mumbai')) matchedCity = 'Mumbai';
      else if (rawCity.includes('vizag') || rawCity.includes('visakhapatnam')) matchedCity = 'Vizag';
      else if (rawCity.includes('bengaluru') || rawCity.includes('bangalore')) matchedCity = 'Bengaluru';
      else if (loc.city && loc.city.trim().length > 0) {
        matchedCity = loc.city.trim();
      }
      await handleSelectCity(matchedCity, loc);
    } catch {
      await handleSelectCity('Bengaluru');
    } finally {
      setIsDetectingGPS(false);
    }
  };

  // Filter cities by search query
  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredPopular = useMemo(() => {
    if (!trimmedQuery) return POPULAR_CITIES;
    return POPULAR_CITIES.filter((c) => c.name.toLowerCase().includes(trimmedQuery));
  }, [trimmedQuery]);

  const filteredOther = useMemo(() => {
    if (!trimmedQuery) return OTHER_CITIES;
    return OTHER_CITIES.filter((c) => c.toLowerCase().includes(trimmedQuery));
  }, [trimmedQuery]);

  const hasSearchResults = filteredPopular.length > 0 || filteredOther.length > 0;

  // CTA button text based on city and selected activities
  const getCtaButtonText = () => {
    if (!isCityChosen) {
      return 'CHOOSE YOUR CITY TO CONTINUE';
    }
    if (selectedActivities.length === 0) {
      return 'SELECT AT LEAST 1 DISCIPLINE →';
    }
    if (selectedActivities.length === 1) {
      return `CONTINUE WITH ${selectedActivities[0]} →`;
    }
    if (selectedActivities.length === 2) {
      return `CONTINUE WITH ${selectedActivities[0]} & ${selectedActivities[1]} →`;
    }
    return `CONTINUE WITH ${selectedActivities.length} DISCIPLINES →`;
  };

  const handleFinish = () => {
    if (!isCityChosen || selectedActivities.length === 0) return;
    const defaultDate = events[0]?.date || new Date().toISOString().split('T')[0];
    onComplete(selectedActivities, location || undefined, defaultDate);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Top bar: Back Button & Step 01 ACTIVITY Pill Only */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={onBack}
            style={styles.backButton}
            activeOpacity={0.7}
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={20} color="#08090C" />
          </TouchableOpacity>

          {/* Progress stepper: Only 01 ACTIVITY pill (active, orange) */}
          <View style={styles.stepCapsuleRow}>
            <View style={[styles.stepPill, styles.stepPillActive]}>
              <Text style={[styles.stepPillText, styles.stepPillTextActive]}>
                01 ACTIVITY
              </Text>
            </View>
          </View>
        </View>

        {/* Headline & Updated Subtitle */}
        <Text style={styles.headline}>
          WHAT MOVES{'\n'}YOU, <Text style={styles.headlineOrange}>{displayName}?</Text>
        </Text>
        <Text style={styles.subtitle}>
          Choose your city, then pick your discipline.
        </Text>

        {/* Location Selector Pill: Full-width rounded pill with orange outline */}
        <TouchableOpacity
          onPress={() => setIsCityPickerOpen(true)}
          activeOpacity={0.85}
          style={[
            styles.citySelectorPill,
            isCityChosen ? styles.citySelectorPillSelected : styles.citySelectorPillDefault,
          ]}
          accessibilityLabel="Select your city"
        >
          <View style={styles.citySelectorLeft}>
            <Ionicons
              name="location"
              size={18}
              color="#FF5500"
              style={{ marginRight: 8 }}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.citySelectorText,
                isCityChosen ? styles.citySelectorTextChosen : styles.citySelectorTextPlaceholder,
              ]}
            >
              {isCityChosen ? `📍 ${selectedCity!.toUpperCase()}` : 'SELECT YOUR CITY'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#FF5500" />
        </TouchableOpacity>

        {/* Helper Line: visible until a city is chosen */}
        {!isCityChosen && (
          <View style={styles.cityHelperRow}>
            <Ionicons name="information-circle-outline" size={13} color="#FF5500" style={{ marginRight: 5 }} />
            <Text style={styles.cityHelperText}>Choose your city to continue</Text>
          </View>
        )}

        {/* 3x3 Activity Cards Grid (Dimmed & not tappable until city is chosen) */}
        <View style={styles.gridContainer}>
          {ACTIVITIES_LIST.map((act) => {
            const isSelected = selectedActivities.includes(act.name);
            return (
              <TouchableOpacity
                key={act.id}
                onPress={() => toggleActivity(act.name)}
                disabled={!isCityChosen}
                activeOpacity={0.82}
                style={[
                  styles.card,
                  isSelected ? styles.cardSelected : styles.cardUnselected,
                  !isCityChosen && styles.cardDisabled,
                ]}
              >
                <View style={styles.cardTopRow}>
                  <Text style={styles.cardId}>{act.id}</Text>
                  {isSelected && isCityChosen ? (
                    <View style={styles.checkCircleSelected}>
                      <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                    </View>
                  ) : (
                    <View style={styles.radioCircleUnselected} />
                  )}
                </View>
                <View style={styles.cardBottomRow}>
                  <Ionicons
                    name={act.icon as any}
                    size={18}
                    color="#08090C"
                    style={{ marginBottom: 3 }}
                  />
                  <Text style={styles.cardName}>{act.name}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Selected Disciplines Tray with ✕ remove button */}
        {selectedActivities.length > 0 && isCityChosen && (
          <View style={styles.selectedTray}>
            <View style={styles.selectedTrayHeader}>
              <View style={styles.selectedTrayTitleRow}>
                <Text style={styles.selectedTrayLabel}>SELECTED DISCIPLINES</Text>
                <View style={styles.selectedCountBadge}>
                  <Text style={styles.selectedCountText}>{selectedActivities.length}</Text>
                </View>
              </View>
              <Text style={styles.selectedTrayHint}>Tap ✕ to remove</Text>
            </View>
            <View style={styles.selectedChipsWrap}>
              {selectedActivities.map((actName, idx) => {
                const actObj = ACTIVITIES_LIST.find((a) => a.name === actName);
                return (
                  <View key={`${actName}-${idx}`} style={styles.selectedChip}>
                    <Ionicons
                      name={(actObj?.icon || 'fitness') as any}
                      size={13}
                      color="#08090C"
                      style={{ marginRight: 5 }}
                    />
                    <Text style={styles.selectedChipText}>{actName}</Text>
                    <TouchableOpacity
                      onPress={() => toggleActivity(actName)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={styles.wrongMarkButton}
                      activeOpacity={0.7}
                      accessibilityLabel={`Remove ${actName}`}
                    >
                      <Ionicons name="close" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Bottom Action CTA Button */}
        <TouchableOpacity
          onPress={handleFinish}
          disabled={!isCityChosen || selectedActivities.length === 0}
          activeOpacity={0.88}
          style={[
            styles.ctaButton,
            (!isCityChosen || selectedActivities.length === 0) && styles.ctaButtonDisabled,
          ]}
        >
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              styles.ctaButtonText,
              (!isCityChosen || selectedActivities.length === 0) && styles.ctaButtonTextDisabled,
            ]}
          >
            {getCtaButtonText()}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ============================================================== */}
      {/* CITY PICKER FULL-SCREEN MODAL (BookMyShow Style) */}
      {/* ============================================================== */}
      <Modal
        visible={isCityPickerOpen}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setIsCityPickerOpen(false)}
      >
        <SafeAreaView style={styles.cityPickerModal} edges={['top', 'bottom', 'left', 'right']}>
          {/* Header */}
          <View style={styles.cityPickerHeader}>
            <TouchableOpacity
              onPress={() => setIsCityPickerOpen(false)}
              style={styles.cityPickerCloseBtn}
              activeOpacity={0.7}
              accessibilityLabel="Close city selector"
            >
              <Ionicons name="close" size={22} color="#FFF2DC" />
            </TouchableOpacity>
            <Text style={styles.cityPickerTitle}>SELECT YOUR CITY</Text>
            <View style={{ width: 38 }} />
          </View>

          {/* Search Bar */}
          <View style={styles.searchBarContainer}>
            <Ionicons name="search" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search for your city"
              placeholderTextColor="#64748B"
              style={styles.searchInput}
              autoCapitalize="words"
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Detect My Location Row */}
          <TouchableOpacity
            onPress={handleDetectMyLocation}
            disabled={isDetectingGPS}
            style={styles.detectLocationRow}
            activeOpacity={0.8}
          >
            <View style={styles.detectLocationLeft}>
              <Ionicons name="locate" size={20} color="#FF5500" style={{ marginRight: 10 }} />
              <View>
                <Text style={styles.detectLocationText}>Detect my location</Text>
                <Text style={styles.detectLocationSubtext}>Using GPS satellite coordinates</Text>
              </View>
            </View>
            {isDetectingGPS ? (
              <ActivityIndicator size="small" color="#FF5500" />
            ) : (
              <Ionicons name="chevron-forward" size={18} color="#FF5500" />
            )}
          </TouchableOpacity>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
            {/* POPULAR CITIES SECTION */}
            {filteredPopular.length > 0 && (
              <View style={styles.popularSection}>
                <Text style={styles.sectionTitle}>POPULAR CITIES</Text>
                <View style={styles.popularGrid}>
                  {filteredPopular.map((city) => {
                    const isSelected = selectedCity?.toLowerCase() === city.name.toLowerCase();
                    return (
                      <TouchableOpacity
                        key={city.id}
                        onPress={() => handleSelectCity(city.name)}
                        activeOpacity={0.8}
                        style={[
                          styles.popularTile,
                          isSelected && styles.popularTileSelected,
                        ]}
                      >
                        {isSelected && (
                          <View style={styles.popularTileBadge}>
                            <Ionicons name="checkmark-circle" size={15} color="#FF5500" />
                          </View>
                        )}
                        <Ionicons
                          name={city.icon}
                          size={24}
                          color={isSelected ? '#FF5500' : '#FFF2DC'}
                          style={{ marginBottom: 6 }}
                        />
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.popularTileName,
                            isSelected && styles.popularTileNameSelected,
                          ]}
                        >
                          {city.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* OTHER CITIES SECTION (Alphabetical scrollable list with dividers) */}
            {filteredOther.length > 0 && (
              <View style={styles.otherCitiesSection}>
                <Text style={styles.sectionTitle}>OTHER CITIES</Text>
                <View style={styles.otherCitiesContainer}>
                  {filteredOther.map((cityName) => {
                    const isSelected = selectedCity?.toLowerCase() === cityName.toLowerCase();
                    return (
                      <TouchableOpacity
                        key={cityName}
                        onPress={() => handleSelectCity(cityName)}
                        activeOpacity={0.7}
                        style={styles.otherCityRow}
                      >
                        <Text
                          style={[
                            styles.otherCityText,
                            isSelected && styles.otherCityTextSelected,
                          ]}
                        >
                          {cityName}
                        </Text>
                        {isSelected ? (
                          <Ionicons name="checkmark-circle" size={18} color="#FF5500" />
                        ) : (
                          <Ionicons name="chevron-forward" size={15} color="#333847" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Empty Search Results */}
            {!hasSearchResults && (
              <View style={styles.emptySearchResults}>
                <Ionicons name="search-outline" size={32} color="#64748B" style={{ marginBottom: 8 }} />
                <Text style={styles.emptySearchText}>No cities found matching "{searchQuery}"</Text>
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#08090C',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF2DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCapsuleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161922',
    borderRadius: borderRadius.full,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#262A37',
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  stepPillActive: {
    backgroundColor: '#FF5500',
  },
  stepPillText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#94A3B8',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  stepPillTextActive: {
    color: '#08090C',
    fontWeight: '900',
  },
  headline: {
    fontSize: 42,
    fontWeight: '900',
    color: '#FFF2DC',
    lineHeight: 40,
    letterSpacing: -0.8,
    fontFamily: 'sans-serif-condensed',
    marginBottom: 6,
  },
  headlineOrange: {
    color: '#FF5500',
  },
  subtitle: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
    lineHeight: 18,
    marginBottom: 16,
  },

  /* Location Selector Pill */
  citySelectorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: borderRadius.full,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderWidth: 2,
    borderColor: '#FF5500',
    marginBottom: 8,
  },
  citySelectorPillDefault: {
    backgroundColor: '#FFF2DC',
  },
  citySelectorPillSelected: {
    backgroundColor: '#FFF2DC',
  },
  citySelectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  citySelectorText: {
    fontSize: 13,
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  citySelectorTextPlaceholder: {
    color: '#08090C',
    fontWeight: '900',
  },
  citySelectorTextChosen: {
    color: '#FF5500',
    fontWeight: '900',
    fontSize: 14,
  },
  cityHelperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    marginLeft: 6,
  },
  cityHelperText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FF5500',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.3,
  },

  /* Discipline Cards */
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginBottom: 20,
  },
  card: {
    width: '31.3%',
    height: 105,
    borderRadius: 16,
    padding: 10,
    justifyContent: 'space-between',
  },
  cardUnselected: {
    backgroundColor: '#FFF2DC',
  },
  cardSelected: {
    backgroundColor: '#FF5500',
  },
  cardDisabled: {
    opacity: 0.35,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardId: {
    fontSize: 13,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
  },
  radioCircleUnselected: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#08090C',
  },
  checkCircleSelected: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#08090C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBottomRow: {
    alignItems: 'flex-start',
  },
  cardName: {
    fontSize: 14,
    fontWeight: '900',
    color: '#08090C',
    letterSpacing: 0.3,
    fontFamily: 'sans-serif-condensed',
  },

  /* Selected Disciplines Tray */
  selectedTray: {
    backgroundColor: '#141720',
    borderRadius: 16,
    padding: 12,
    marginBottom: 22,
    borderWidth: 1.5,
    borderColor: '#262A37',
  },
  selectedTrayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  selectedTrayTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selectedTrayLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFF2DC',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.6,
  },
  selectedCountBadge: {
    backgroundColor: '#FF5500',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
  },
  selectedCountText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
  },
  selectedTrayHint: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
  },
  selectedChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF2DC',
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: '#FF5500',
  },
  selectedChipText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    marginRight: 6,
  },
  wrongMarkButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#08090C',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* CTA Button */
  ctaButton: {
    backgroundColor: '#FFF2DC',
    height: 54,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFF2DC',
    paddingHorizontal: 16,
  },
  ctaButtonDisabled: {
    backgroundColor: '#262A37',
    borderColor: '#262A37',
  },
  ctaButtonText: {
    color: '#08090C',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.6,
    fontFamily: 'sans-serif-condensed',
  },
  ctaButtonTextDisabled: {
    color: '#64748B',
  },

  /* ============================================================== */
  /* CITY PICKER MODAL STYLES (BookMyShow Dark / Cream / Orange) */
  /* ============================================================== */
  cityPickerModal: {
    flex: 1,
    backgroundColor: '#08090C',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  cityPickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  cityPickerCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#161922',
    borderWidth: 1,
    borderColor: '#262A37',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cityPickerTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFF2DC',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.8,
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161922',
    borderWidth: 1.5,
    borderColor: '#262A37',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    color: '#FFF2DC',
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 0,
  },
  detectLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#161922',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 85, 0, 0.4)',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 20,
  },
  detectLocationLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detectLocationText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FF5500',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.4,
  },
  detectLocationSubtext: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94A3B8',
    marginTop: 1,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#94A3B8',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 1,
    marginBottom: 12,
  },
  popularSection: {
    marginBottom: 22,
  },
  popularGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  popularTile: {
    width: '31%',
    height: 84,
    backgroundColor: '#161922',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#262A37',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    position: 'relative',
  },
  popularTileSelected: {
    borderColor: '#FF5500',
    backgroundColor: 'rgba(255, 85, 0, 0.12)',
  },
  popularTileBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  popularTileName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFF2DC',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.3,
  },
  popularTileNameSelected: {
    color: '#FF5500',
  },
  otherCitiesSection: {
    marginBottom: 24,
  },
  otherCitiesContainer: {
    backgroundColor: '#161922',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#262A37',
    paddingHorizontal: 16,
  },
  otherCityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1E2330',
  },
  otherCityText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF2DC',
    letterSpacing: 0.2,
  },
  otherCityTextSelected: {
    color: '#FF5500',
    fontWeight: '900',
  },
  emptySearchResults: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptySearchText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
});
