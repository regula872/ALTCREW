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
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { STONE_BG } from './EventBuilderHeader';
import { googleMapsService } from '../../services/googleMapsService';
import { locationService } from '../../services/locationService';

export interface LocationResultItem {
  id: string;
  title: string;
  subtitle: string;
  hasChevron?: boolean;
  coordinates?: { latitude: number; longitude: number };
  city?: string;
}

export interface HostLocationSearchScreenProps {
  initialQuery?: string;
  cityHint?: string;
  biasCoordinates?: { latitude: number; longitude: number };
  onBack: () => void;
  onSelectLocation: (
    locationName: string,
    coordinates?: { latitude: number; longitude: number },
    resolvedCity?: string
  ) => void;
  onDropPin?: () => void;
  onUseCurrentLocation?: () => void;
}

export const HostLocationSearchScreen: React.FC<HostLocationSearchScreenProps> = ({
  initialQuery = '',
  cityHint = '',
  biasCoordinates,
  onBack,
  onSelectLocation,
  onDropPin,
  onUseCurrentLocation,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<LocationResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    let active = true;

    const performSearch = async () => {
      const q = query.trim();
      if (q.length < 2) {
        if (active) {
          setResults([]);
          setIsSearching(false);
        }
        return;
      }

      setIsSearching(true);
      try {
        const places = await googleMapsService.searchPlaces(q, cityHint, biasCoordinates);
        if (active) {
          const livePlaces = places.map((p, i) => ({
            id: p.placeId || `place_${i}`,
            title: p.mainText || p.description,
            subtitle: (p.secondaryText || p.description || '').replace(/Â·/g, '·'),
            hasChevron: true,
            coordinates: p.coordinates,
            city: p.city,
          }));
          setResults(livePlaces);
        }
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setIsSearching(false);
      }
    };

    const debounce = setTimeout(performSearch, 220);
    return () => {
      active = false;
      clearTimeout(debounce);
    };
  }, [query, cityHint, biasCoordinates]);

  const handleSelect = async (item: LocationResultItem) => {
    const title = item.title?.trim() || query.trim();
    if (!title) return;
    const cityLabel = (item.city || '').trim();
    const formattedName =
      cityLabel && !title.toLowerCase().includes(cityLabel.toLowerCase())
        ? `${title}, ${cityLabel}`
        : title;
    let coords = item.coordinates;
    if (!coords) {
      try {
        const geo = await googleMapsService.geocodeAddress(formattedName, cityLabel);
        if (geo) coords = { latitude: geo.latitude, longitude: geo.longitude };
      } catch {}
    }
    onSelectLocation(formattedName, coords, cityLabel || undefined);
  };

  const handleCustomQuerySelect = () => {
    const clean = query.trim();
    if (clean) {
      onSelectLocation(clean, undefined, cityHint || undefined);
    }
  };

  const handleCurrentLocation = async () => {
    if (onUseCurrentLocation) {
      onUseCurrentLocation();
      return;
    }

    setIsLocating(true);
    try {
      const loc = await locationService.getCurrentLocation();
      if (!loc.isCurrentLocation || !loc.address || loc.address === 'Location unavailable') {
        Alert.alert(
          'Location unavailable',
          'Allow location permission on your device or type the meeting spot above.'
        );
        return;
      }
      const locName = loc.address || [loc.neighborhood, loc.city].filter(Boolean).join(', ');
      if (locName) {
        onSelectLocation(locName, loc.coordinates, loc.city);
      }
    } catch {
      Alert.alert(
        'Location unavailable',
        'Could not detect your current GPS position. Type the meeting spot above.'
      );
    } finally {
      setIsLocating(false);
    }
  };

  const trimmedQuery = query.trim();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        {/* Top Bar matching Host Event Builder */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={onBack}
            style={styles.backBtn}
            activeOpacity={0.82}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={20} color="#111214" />
          </TouchableOpacity>

          <View style={styles.searchPill}>
            <Ionicons name="search" size={18} color="#9A9994" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search meeting spot"
              placeholderTextColor="#9A9994"
              autoFocus={true}
              returnKeyType="search"
              onSubmitEditing={handleCustomQuerySelect}
            />
            {query.length > 0 && (
              <TouchableOpacity
                onPress={() => setQuery('')}
                style={styles.clearBtn}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <Ionicons name="close-circle" size={18} color="#9A9994" />
              </TouchableOpacity>
            )}
            {isSearching && (
              <ActivityIndicator size="small" color="#111214" style={{ marginLeft: 4 }} />
            )}
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.heading}>Meeting spot</Text>

          {/* Current Location Card */}
          <TouchableOpacity
            onPress={handleCurrentLocation}
            style={styles.card}
            activeOpacity={0.85}
          >
            <View style={styles.rowLeft}>
              <View style={styles.circleIcon}>
                {isLocating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="navigate" size={16} color="#FFFFFF" />
                )}
              </View>
              <View style={styles.textCol}>
                <Text style={styles.rowTitle}>
                  {isLocating ? 'Detecting GPS location...' : 'Use my current location'}
                </Text>
                <Text style={styles.rowSubtitle}>
                  {isLocating ? 'Acquiring coordinates' : 'Uses device GPS position'}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#9A9994" />
          </TouchableOpacity>

          {/* Search Results or Clean Helper State */}
          {trimmedQuery.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={styles.fieldLabel}>Matches</Text>
              <View style={styles.groupedCard}>
                <TouchableOpacity
                  onPress={handleCustomQuerySelect}
                  style={[styles.resultRow, results.length > 0 && styles.divider]}
                  activeOpacity={0.82}
                >
                  <View style={styles.rowLeft}>
                    <View style={styles.circleIcon}>
                      <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                    </View>
                    <View style={styles.textCol}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        Use &ldquo;{trimmedQuery}&rdquo;
                      </Text>
                      <Text style={styles.rowSubtitle}>Custom meeting spot name</Text>
                    </View>
                  </View>
                  <Ionicons name="arrow-forward" size={18} color="#111214" />
                </TouchableOpacity>

                {results.map((item, idx) => {
                  const isLast = idx === results.length - 1;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      onPress={() => handleSelect(item)}
                      style={[styles.resultRow, !isLast && styles.divider]}
                      activeOpacity={0.82}
                    >
                      <View style={styles.rowLeft}>
                        <View style={styles.mutedCircleIcon}>
                          <Ionicons name="location-outline" size={17} color="#111214" />
                        </View>
                        <View style={styles.textCol}>
                          <Text style={styles.rowTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          {!!item.subtitle && (
                            <Text style={styles.rowSubtitle} numberOfLines={2}>
                              {item.subtitle}
                            </Text>
                          )}
                        </View>
                      </View>
                      {item.hasChevron !== false && (
                        <Ionicons name="chevron-forward" size={18} color="#9A9994" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : (
            <View style={styles.helperCard}>
              <View style={styles.helperHeaderRow}>
                <View style={styles.mutedCircleIcon}>
                  <Ionicons name="pin-outline" size={17} color="#111214" />
                </View>
                <Text style={styles.rowTitle}>Search or type any spot</Text>
              </View>
              <Text style={styles.helperBody}>
                Enter a park, trailhead, landmark, or street above to find live places or use the exact name you type.
              </Text>
              {onDropPin && (
                <TouchableOpacity
                  onPress={onDropPin}
                  activeOpacity={0.82}
                  style={styles.mapPinBtn}
                >
                  <Ionicons name="map-outline" size={16} color="#111214" />
                  <Text style={styles.mapPinBtnText}>Set exact spot on map</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBE9E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchPill: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBE9E2',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 14.5,
    color: '#111214',
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
    marginRight: 2,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 32,
  },
  heading: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 32,
    lineHeight: 36,
    color: '#111214',
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EBE9E2',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  sectionBlock: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 12.5,
    color: '#6D6C67',
    marginBottom: 8,
  },
  groupedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EBE9E2',
    overflow: 'hidden',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: '#EFECE5',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  circleIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#111214',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  mutedCircleIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F2EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textCol: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#111214',
  },
  rowSubtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: '#7B7A75',
    marginTop: 2,
  },
  helperCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EBE9E2',
    padding: 18,
  },
  helperHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  helperBody: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#6D6C67',
  },
  mapPinBtn: {
    marginTop: 14,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F3F2EE',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  mapPinBtnText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 13,
    color: '#111214',
  },
});

export default HostLocationSearchScreen;
