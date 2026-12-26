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
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import Svg, { Rect, Circle, Path, Line, G } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import {
  ONBOARDING_FONTS,
} from './AuthOnboardingHeader';
import { useDelayedFocus } from './OnboardingMotion';
import { googleMapsService, PlaceSuggestion } from '../../services/googleMapsService';
import { locationService } from '../../services/locationService';

const MiniPoster1 = require('../../../assets/discover_poster_1.jpg');
const MiniPoster2 = require('../../../assets/discover_poster_2.jpg');
const MiniPoster3 = require('../../../assets/discover_poster_3.jpg');

export interface Screen07LocationProps {
  userAvatarUrl?: string | null;
  eventCount?: number;
  onBack: () => void;
  onNotNow: () => void;
  onComplete: (locationData: {
    city: string;
    area: string;
    latitude: number;
    longitude: number;
    radiusKm?: number;
  }) => void;
}

const POPULAR_AREAS = [
  { name: 'Beach Road', subtitle: 'Visakhapatnam 530003', city: 'Visakhapatnam', lat: 17.7176, lng: 83.3292 },
  { name: 'Koramangala', subtitle: 'Bengaluru 560034', city: 'Bengaluru', lat: 12.9352, lng: 77.6245 },
  { name: 'Indiranagar', subtitle: 'Bengaluru 560038', city: 'Bengaluru', lat: 12.9784, lng: 77.6408 },
  { name: 'Cubbon Park', subtitle: 'Bengaluru 560001', city: 'Bengaluru', lat: 12.9763, lng: 77.5929 },
  { name: 'Banjara Hills', subtitle: 'Hyderabad 500034', city: 'Hyderabad', lat: 17.4156, lng: 78.4347 },
  { name: 'Marina Beach', subtitle: 'Chennai 600005', city: 'Chennai', lat: 13.0500, lng: 80.2824 },
];

const RADIUS_OPTIONS = [5, 10, 25] as const;

export const Screen07Location: React.FC<Screen07LocationProps> = ({
  userAvatarUrl,
  eventCount = 12,
  onBack,
  onNotNow,
  onComplete,
}) => {
  const [mode, setMode] = useState<'prompt' | 'radius' | 'picker'>('prompt');
  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [pickedLocation, setPickedLocation] = useState<{
    city: string;
    area: string;
    latitude: number;
    longitude: number;
  }>({
    city: 'Bengaluru',
    area: 'Indiranagar',
    latitude: 12.9784,
    longitude: 77.6408,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [liveSuggestions, setLiveSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const searchInputRef = useRef<any>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reqIdRef = useRef(0);
  useDelayedFocus(searchInputRef, 220, mode === 'picker');

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = searchQuery.trim();
    if (mode !== 'picker' || trimmed.length < 2) {
      setLiveSuggestions([]);
      setIsSearchingPlaces(false);
      return;
    }
    setIsSearchingPlaces(true);
    const reqId = ++reqIdRef.current;
    debounceRef.current = setTimeout(async () => {
      try {
        const results = await googleMapsService.searchPlaces(trimmed);
        if (reqId === reqIdRef.current) {
          setLiveSuggestions(results.slice(0, 6));
        }
      } catch {
        if (reqId === reqIdRef.current) {
          setLiveSuggestions([]);
        }
      } finally {
        if (reqId === reqIdRef.current) {
          setIsSearchingPlaces(false);
        }
      }
    }, 260);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchQuery, mode]);

  const handleAllowLocation = async () => {
    setIsDetectingGps(true);
    try {
      const loc = await locationService.getCurrentLocation();
      const hasValidCoords =
        !!loc.coordinates &&
        (Math.abs(loc.coordinates.latitude) > 0.001 ||
          Math.abs(loc.coordinates.longitude) > 0.001);

      if (!loc.isCurrentLocation || loc.address === 'Location unavailable' || !hasValidCoords || !loc.coordinates) {
        Alert.alert(
          'Location access unavailable',
          'Please pick your neighborhood below so we can show events near you.'
        );
        setMode('picker');
        return;
      }

      setPickedLocation({
        city: loc.city || 'Nearby',
        area: loc.neighborhood || loc.address || 'Current location',
        latitude: loc.coordinates.latitude,
        longitude: loc.coordinates.longitude,
      });
      setMode('radius');
    } catch {
      Alert.alert('Location error', 'Could not read GPS location. Please choose your area manually.');
      setMode('picker');
    } finally {
      setIsDetectingGps(false);
    }
  };

  const handleSelectSuggestion = async (item: PlaceSuggestion) => {
    const queryText = item.description || item.mainText || '';
    try {
      const geo = await googleMapsService.geocodeAddress(queryText);
      if (geo) {
        setPickedLocation({
          city: item.secondaryText || geo.formattedAddress || item.mainText || 'Selected area',
          area: item.mainText || geo.formattedAddress || 'Selected area',
          latitude: geo.latitude,
          longitude: geo.longitude,
        });
        setMode('radius');
        return;
      }
    } catch {}
    setPickedLocation({
      city: item.secondaryText || item.mainText || 'Selected area',
      area: item.mainText || 'Selected area',
      latitude: 12.9716,
      longitude: 77.5946,
    });
    setMode('radius');
  };

  const ringRadius = radiusKm === 5 ? 64 : radiusKm === 10 ? 96 : 132;

  if (mode === 'picker') {
    const q = searchQuery.trim().toLowerCase();
    const filteredPopular = q
      ? POPULAR_AREAS.filter(
          (a) => a.name.toLowerCase().includes(q) || a.city.toLowerCase().includes(q)
        )
      : POPULAR_AREAS;

    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
        <View style={styles.pickerHeader}>
          <TouchableOpacity onPress={() => setMode('prompt')} style={styles.circleBtn}>
            <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.pickerTitle}>Your area</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color="#8E929B" style={{ marginRight: 8 }} />
          <TextInput
            ref={searchInputRef}
            style={styles.searchInput}
            placeholder="Search neighborhood or city"
            placeholderTextColor="#5F6470"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {isSearchingPlaces && <ActivityIndicator size="small" color="#FFFFFF" />}
        </View>

        <ScrollView contentContainerStyle={styles.pickerList} keyboardShouldPersistTaps="handled">
          {liveSuggestions.map((s) => (
            <TouchableOpacity
              key={s.placeId}
              style={styles.placeRow}
              onPress={() => void handleSelectSuggestion(s)}
              activeOpacity={0.8}
            >
              <Ionicons name="location-outline" size={18} color="#8E929B" />
              <View style={styles.flexOne}>
                <Text style={styles.placeMain}>{s.mainText}</Text>
                {s.secondaryText ? (
                  <Text style={styles.placeSub}>{s.secondaryText}</Text>
                ) : null}
              </View>
            </TouchableOpacity>
          ))}

          {liveSuggestions.length === 0 &&
            filteredPopular.map((area) => (
              <TouchableOpacity
                key={area.name}
                style={styles.placeRow}
                onPress={() => {
                  setPickedLocation({
                    city: area.city,
                    area: area.name,
                    latitude: area.lat,
                    longitude: area.lng,
                  });
                  setMode('radius');
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="location-outline" size={18} color="#8E929B" />
                <View style={styles.flexOne}>
                  <Text style={styles.placeMain}>{area.name}</Text>
                  <Text style={styles.placeSub}>{area.subtitle}</Text>
                </View>
              </TouchableOpacity>
            ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.circleBtn} activeOpacity={0.82}>
          <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <TouchableOpacity onPress={onNotNow} activeOpacity={0.75}>
          <Text style={styles.notNowText}>Not now</Text>
        </TouchableOpacity>
      </View>

      {/* Stylized Dark SVG Map Canvas */}
      <View style={styles.mapCanvas}>
        <Svg width="100%" height="100%" viewBox="0 0 360 320" preserveAspectRatio="xMidYMid slice">
          <Rect x="0" y="0" width="360" height="320" fill="#0E1014" />
          {/* Soft green park patch */}
          <Path d="M 35 60 Q 100 35 128 88 Q 112 135 55 120 Z" fill="#162920" opacity={0.85} />
          {/* Road grid */}
          <G stroke="#1C2029" strokeWidth="2.5">
            <Line x1="0" y1="84" x2="360" y2="112" />
            <Line x1="0" y1="196" x2="360" y2="174" />
            <Line x1="92" y1="0" x2="118" y2="320" />
            <Line x1="252" y1="0" x2="226" y2="320" />
          </G>
          {/* Outer subtle ring */}
          <Circle
            cx="180"
            cy="160"
            r={ringRadius}
            fill="rgba(110, 231, 183, 0.08)"
            stroke="rgba(110, 231, 183, 0.45)"
            strokeWidth="1.5"
          />
          <Circle
            cx="180"
            cy="160"
            r={Math.round(ringRadius * 0.55)}
            fill="none"
            stroke="rgba(255, 255, 255, 0.09)"
            strokeWidth="1"
          />
        </Svg>

        {/* Floating Mini Event Posters */}
        <Image source={MiniPoster1} style={[styles.miniPoster, { top: 48, left: 46 }]} />
        <Image source={MiniPoster2} style={[styles.miniPoster, { top: 58, right: 52 }]} />
        <Image source={MiniPoster3} style={[styles.miniPoster, { bottom: 52, left: 76 }]} />

        {/* Center User Avatar Ring */}
        <View style={styles.centerAvatarRing}>
          {userAvatarUrl ? (
            <Image source={{ uri: userAvatarUrl }} style={styles.centerAvatarImg} />
          ) : (
            <Ionicons name="person" size={20} color="#0A0A0B" />
          )}
        </View>
      </View>

      {/* Bottom Sheet Area */}
      <View style={styles.bottomArea}>
        {mode === 'prompt' ? (
          <>
            <Text style={styles.title}>See what&apos;s on near you</Text>
            <Text style={styles.subtitle}>
              Find runs, workouts, and community sessions happening around your neighborhood.
            </Text>

            <TouchableOpacity
              onPress={handleAllowLocation}
              disabled={isDetectingGps}
              activeOpacity={0.88}
              style={styles.whitePillBtn}
            >
              {isDetectingGps ? (
                <ActivityIndicator color="#0A0A0B" size="small" />
              ) : (
                <Text style={styles.whitePillText}>Use my location</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setMode('picker')}
              activeOpacity={0.85}
              style={styles.darkOutlinedBtn}
            >
              <Text style={styles.darkOutlinedText}>Type my area instead</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.title}>
              {eventCount} events within {radiusKm} km
            </Text>
            <Text style={styles.subtitle}>
              You&apos;re near {pickedLocation.area}. How far would you go?
            </Text>

            <View style={styles.radiusRow}>
              {RADIUS_OPTIONS.map((km) => {
                const active = radiusKm === km;
                return (
                  <TouchableOpacity
                    key={km}
                    onPress={() => setRadiusKm(km)}
                    activeOpacity={0.85}
                    style={[styles.radiusPill, active && styles.radiusPillActive]}
                  >
                    <Text style={[styles.radiusText, active && styles.radiusTextActive]}>
                      {km} km
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              onPress={() =>
                onComplete({
                  ...pickedLocation,
                  radiusKm,
                })
              }
              activeOpacity={0.88}
              style={styles.whitePillBtn}
            >
              <Text style={styles.whitePillText}>Show me events</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  flexOne: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#242730',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notNowText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14,
    color: '#8E929B',
  },
  mapCanvas: {
    flex: 1,
    marginHorizontal: 16,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1F232C',
  },
  miniPoster: {
    position: 'absolute',
    width: 40,
    height: 48,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  centerAvatarRing: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#6EE7B7',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  centerAvatarImg: {
    width: '100%',
    height: '100%',
  },
  bottomArea: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 24,
  },
  title: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 30,
    lineHeight: 34,
    color: '#FFFFFF',
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
    color: '#8E929B',
    marginBottom: 18,
  },
  radiusRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  radiusPill: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#262A34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radiusPillActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  radiusText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  radiusTextActive: {
    color: '#0A0A0B',
  },
  whitePillBtn: {
    width: '100%',
    height: 54,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whitePillText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 15,
    color: '#0A0A0B',
  },
  darkOutlinedBtn: {
    width: '100%',
    height: 52,
    borderRadius: 999,
    backgroundColor: '#13151A',
    borderWidth: 1,
    borderColor: '#262A34',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  darkOutlinedText: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
  },
  pickerTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 22,
    color: '#FFFFFF',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#15171C',
    borderWidth: 1,
    borderColor: '#242730',
    borderRadius: 999,
    height: 46,
    marginHorizontal: 20,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 14.5,
    color: '#FFFFFF',
    padding: 0,
  },
  pickerList: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#181A20',
  },
  placeMain: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  placeSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: '#8E929B',
    marginTop: 2,
  },
});
