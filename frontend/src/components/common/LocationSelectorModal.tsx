import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
} from 'react-native';

export function useWebModalBackHandler(visible: boolean, onClose?: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined' || !onCloseRef.current) {
      return;
    }
    const modalKey = `modal_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let closedByPop = false;
    try {
      window.history.pushState({ ...(window.history.state || {}), altcrewModal: modalKey }, '', window.location.href);
    } catch {
      return;
    }

    const onPopState = () => {
      if (window.history.state?.altcrewModal !== modalKey) {
        closedByPop = true;
        onCloseRef.current?.();
      }
    };
    window.addEventListener('popstate', onPopState);

    return () => {
      window.removeEventListener('popstate', onPopState);
      if (!closedByPop && window.history.state?.altcrewModal === modalKey) {
        try {
          window.history.back();
        } catch {}
      }
    };
  }, [visible]);
}
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_FONTS } from '../../features/auth/AuthOnboardingHeader';
import { googleMapsService, PlaceSuggestion } from '../../services/googleMapsService';
import { locationService, POPULAR_LOCATIONS, UserLocation } from '../../services/locationService';

interface LocationSelectorModalProps {
  visible: boolean;
  onClose?: () => void;
  onSelectLocation: (location: UserLocation) => void;
  currentSelected?: UserLocation | null;
  compulsory?: boolean;
}

export const LocationSelectorModal: React.FC<LocationSelectorModalProps> = ({
  visible,
  onClose,
  onSelectLocation,
  currentSelected,
  compulsory = false,
}) => {
  const [isDetectingGPS, setIsDetectingGPS] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isResolvingConfirm, setIsResolvingConfirm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [tempLocation, setTempLocation] = useState<UserLocation | null>(currentSelected || null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRequestIdRef = useRef(0);

  useWebModalBackHandler(visible && !compulsory, onClose);

  useEffect(() => {
    if (visible) {
      setTempLocation(currentSelected || null);
      setSearchQuery('');
      setSuggestions([]);
      setErrorMessage(null);
      setIsSearching(false);
      setIsResolvingConfirm(false);
    }
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [currentSelected, visible]);

  const handleQueryChange = (text: string) => {
    setSearchQuery(text);
    setErrorMessage(null);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = text.trim();

    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const reqId = ++searchRequestIdRef.current;
    debounceRef.current = setTimeout(async () => {
      try {
        const results = await googleMapsService.searchPlaces(
          trimmed,
          undefined,
          currentSelected?.coordinates
        );
        if (reqId === searchRequestIdRef.current) {
          setSuggestions(results.slice(0, 5));
        }
      } catch {
        if (reqId === searchRequestIdRef.current) {
          setSuggestions([]);
        }
      } finally {
        if (reqId === searchRequestIdRef.current) {
          setIsSearching(false);
        }
      }
    }, 260);
  };

  const handleUseCurrentLocation = async () => {
    setIsDetectingGPS(true);
    setErrorMessage(null);
    try {
      const loc = await locationService.getCurrentLocation();
      const hasValidCoords =
        !!loc.coordinates &&
        (Math.abs(loc.coordinates.latitude) > 0.001 ||
          Math.abs(loc.coordinates.longitude) > 0.001);

      if (!loc.isCurrentLocation || loc.address === 'Location unavailable' || !hasValidCoords) {
        setErrorMessage(
          'Could not access device GPS. Allow location permission or pick your area below.'
        );
        return;
      }

      setTempLocation(loc);
      onSelectLocation(loc);
      if (onClose) onClose();
    } catch {
      setErrorMessage('Could not detect your current GPS position. Search your area below.');
    } finally {
      setIsDetectingGPS(false);
    }
  };

  const handleSelectSuggestion = (item: PlaceSuggestion) => {
    const main = (item.mainText || item.description.split(',')[0] || '').trim();
    const resolvedCity = (
      item.city ||
      item.description.split(',').slice(-2, -1)[0] ||
      main
    ).trim();
    const formattedAddress =
      resolvedCity && main.toLowerCase() !== resolvedCity.toLowerCase()
        ? `${main}, ${resolvedCity}`
        : main || item.description;

    const loc: UserLocation = {
      address: formattedAddress,
      city: resolvedCity || main,
      neighborhood: main || resolvedCity,
      coordinates: item.coordinates,
      isCurrentLocation: false,
    };

    if (!loc.coordinates) {
      // Geocode if a Google Places prediction lacked coordinates
      setIsResolvingConfirm(true);
      googleMapsService
        .geocodeAddress(item.description, loc.city)
        .then((geo) => {
          const finalLoc: UserLocation = geo
            ? {
                ...loc,
                address: geo.formattedAddress || loc.address,
                coordinates: { latitude: geo.latitude, longitude: geo.longitude },
              }
            : loc;
          setTempLocation(finalLoc);
          onSelectLocation(finalLoc);
          if (onClose) onClose();
        })
        .finally(() => setIsResolvingConfirm(false));
      return;
    }

    setTempLocation(loc);
    onSelectLocation(loc);
    if (onClose) onClose();
  };

  const handleSelectHub = (locItem: (typeof POPULAR_LOCATIONS)[number]) => {
    const isPanIndia = locItem.city === 'All Cities';
    const area = isPanIndia ? 'Pan-India' : locItem.name.split(',')[0].trim();
    const loc: UserLocation = {
      address: locItem.name,
      city: locItem.city,
      neighborhood: area,
      coordinates: locItem.coordinates,
      isCurrentLocation: false,
    };
    setTempLocation(loc);
    setErrorMessage(null);
    onSelectLocation(loc);
    if (onClose) onClose();
  };

  const handleConfirm = async () => {
    const typed = searchQuery.trim();
    if (typed.length >= 2) {
      setIsResolvingConfirm(true);
      setErrorMessage(null);
      try {
        if (suggestions.length > 0) {
          handleSelectSuggestion(suggestions[0]);
          return;
        }
        const geo = await googleMapsService.geocodeAddress(typed);
        if (geo) {
          const parsedParts = geo.formattedAddress.split(',').map((s) => s.trim()).filter(Boolean);
          const neighborhood = parsedParts[0] || typed;
          const city = parsedParts[1] || parsedParts[0] || typed;
          const loc: UserLocation = {
            address: geo.formattedAddress,
            city,
            neighborhood,
            coordinates: { latitude: geo.latitude, longitude: geo.longitude },
            isCurrentLocation: false,
          };
          setTempLocation(loc);
          onSelectLocation(loc);
          if (onClose) onClose();
          return;
        }
        const fallbackLoc = locationService.fromMentionedLocation(typed);
        onSelectLocation(fallbackLoc);
        if (onClose) onClose();
      } finally {
        setIsResolvingConfirm(false);
      }
      return;
    }

    if (tempLocation) {
      onSelectLocation(tempLocation);
      if (onClose) onClose();
    }
  };

  const activeLabel = searchQuery.trim()
    ? searchQuery.trim()
    : tempLocation?.neighborhood || tempLocation?.city || '';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={compulsory ? undefined : onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
        style={styles.overlay}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View style={styles.sheet}>
            <View style={styles.handle} />

            {/* Header */}
            <View style={styles.headerRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <View style={styles.titleRow}>
                  {compulsory && (
                    <View style={styles.compulsoryBadge}>
                      <Text style={styles.compulsoryBadgeText}>Required</Text>
                    </View>
                  )}
                  <Text style={styles.sheetTitle}>Choose location</Text>
                </View>
                <Text style={styles.subtitle}>
                  Used to calculate event distances and show nearby crews.
                </Text>
              </View>

              {!compulsory && onClose && (
                <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.8}>
                  <Ionicons name="close" size={18} color="#090A0D" />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {/* Current Location Card */}
              <TouchableOpacity
                onPress={handleUseCurrentLocation}
                disabled={isDetectingGPS || isResolvingConfirm}
                style={[
                  styles.gpsCard,
                  tempLocation?.isCurrentLocation && !searchQuery.trim() && styles.gpsCardActive,
                ]}
                activeOpacity={0.85}
              >
                <View style={styles.gpsIconCircle}>
                  {isDetectingGPS ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons name="navigate" size={16} color="#FFFFFF" />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.gpsTitle}>
                    {isDetectingGPS ? 'Detecting location...' : 'Use my current location'}
                  </Text>
                  <Text style={styles.gpsSubtitle} numberOfLines={1}>
                    {tempLocation?.isCurrentLocation
                      ? `Active: ${tempLocation.address}`
                      : 'Uses device GPS for nearby proximity sorting'}
                  </Text>
                </View>
                {tempLocation?.isCurrentLocation ? (
                  <Ionicons name="checkmark-circle" size={20} color="#090A0D" />
                ) : (
                  <Ionicons name="chevron-forward" size={18} color="#9A9994" />
                )}
              </TouchableOpacity>

              {/* Inline GPS / Search feedback if needed */}
              {errorMessage && (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle-outline" size={16} color="#B91C1C" />
                  <Text style={styles.errorBannerText}>{errorMessage}</Text>
                </View>
              )}

              {/* Search Area */}
              <Text style={styles.sectionLabel}>Search area or city</Text>
              <View style={styles.searchPill}>
                <Ionicons name="search" size={16} color="#71717A" style={{ marginLeft: 14 }} />
                <TextInput
                  value={searchQuery}
                  onChangeText={handleQueryChange}
                  returnKeyType="search"
                  onSubmitEditing={handleConfirm}
                  placeholder="Try Gajuwaka, Indiranagar, Bandra..."
                  placeholderTextColor="#9A9994"
                  style={styles.textInput}
                />
                {isSearching ? (
                  <ActivityIndicator size="small" color="#090A0D" style={{ marginRight: 12 }} />
                ) : searchQuery.length > 0 ? (
                  <TouchableOpacity
                    onPress={() => {
                      setSearchQuery('');
                      setSuggestions([]);
                      setErrorMessage(null);
                    }}
                    style={styles.clearSearchBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close-circle" size={18} color="#9A9994" />
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Live Suggestions Dropdown */}
              {searchQuery.trim().length >= 2 && (
                <View style={styles.suggestionsCard}>
                  {isSearching && suggestions.length === 0 ? (
                    <View style={styles.suggestionLoadingRow}>
                      <ActivityIndicator size="small" color="#090A0D" />
                      <Text style={styles.suggestionMutedText}>
                        Finding "{searchQuery.trim()}"...
                      </Text>
                    </View>
                  ) : suggestions.length > 0 ? (
                    suggestions.map((item, idx) => (
                      <React.Fragment key={item.placeId || `${item.description}_${idx}`}>
                        <TouchableOpacity
                          onPress={() => handleSelectSuggestion(item)}
                          activeOpacity={0.78}
                          style={styles.suggestionRow}
                        >
                          <View style={styles.suggestionPinWrap}>
                            <Ionicons name="location-outline" size={16} color="#090A0D" />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.suggestionMain} numberOfLines={1}>
                              {item.mainText || item.description}
                            </Text>
                            {!!item.secondaryText && (
                              <Text style={styles.suggestionSub} numberOfLines={1}>
                                {item.secondaryText}
                              </Text>
                            )}
                          </View>
                          <Ionicons name="chevron-forward" size={16} color="#9A9994" />
                        </TouchableOpacity>
                        {idx < suggestions.length - 1 && <View style={styles.suggestionDivider} />}
                      </React.Fragment>
                    ))
                  ) : (
                    <TouchableOpacity
                      onPress={handleConfirm}
                      activeOpacity={0.78}
                      style={styles.suggestionRow}
                    >
                      <View style={styles.suggestionPinWrap}>
                        <Ionicons name="search-outline" size={15} color="#090A0D" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.suggestionMain} numberOfLines={1}>
                          Search & locate "{searchQuery.trim()}"
                        </Text>
                        <Text style={styles.suggestionSub}>
                          Lookup exact coordinates on map
                        </Text>
                      </View>
                      <Ionicons name="arrow-forward" size={16} color="#090A0D" />
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {/* Popular Hubs */}
              <Text style={styles.sectionLabel}>Popular hubs</Text>
              <View style={styles.pillWrap}>
                {POPULAR_LOCATIONS.map((loc) => {
                  const shortName = loc.name.split(',')[0].trim();
                  const isSelected =
                    !searchQuery.trim() &&
                    !!tempLocation &&
                    !tempLocation.isCurrentLocation &&
                    (tempLocation.address.toLowerCase().includes(shortName.toLowerCase()) ||
                      (loc.city === 'All Cities' && tempLocation.city === 'All Cities'));

                  return (
                    <TouchableOpacity
                      key={loc.name}
                      onPress={() => handleSelectHub(loc)}
                      style={[styles.pill, isSelected && styles.pillSelected]}
                      activeOpacity={0.82}
                    >
                      <Text style={[styles.pillText, isSelected && styles.pillTextSelected]}>
                        {shortName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            {/* Footer CTA */}
            <View style={styles.footer}>
              <TouchableOpacity
                onPress={handleConfirm}
                disabled={(!tempLocation && searchQuery.trim().length < 2) || isResolvingConfirm}
                style={[
                  styles.confirmBtn,
                  !tempLocation && searchQuery.trim().length < 2 && styles.confirmBtnDisabled,
                ]}
                activeOpacity={0.88}
              >
                {isResolvingConfirm ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmBtnText} numberOfLines={1}>
                    {activeLabel ? `Confirm · ${activeLabel}` : 'Select a location'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#F3F2EE',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 10,
    maxHeight: '88%',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#C4C4C9',
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compulsoryBadge: {
    backgroundColor: '#090A0D',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  compulsoryBadgeText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 10,
    color: '#FFFFFF',
  },
  sheetTitle: {
    fontFamily: ONBOARDING_FONTS.heading,
    fontSize: 24,
    color: '#090A0D',
  },
  subtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12.5,
    color: '#6E6D68',
    marginTop: 4,
    lineHeight: 17,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  gpsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    gap: 12,
    marginBottom: 14,
  },
  gpsCardActive: {
    borderColor: '#090A0D',
  },
  gpsIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#090A0D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsTitle: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14,
    color: '#090A0D',
  },
  gpsSubtitle: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#71717A',
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
    marginBottom: 14,
  },
  errorBannerText: {
    flex: 1,
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 12,
    color: '#B91C1C',
    lineHeight: 16,
  },
  sectionLabel: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 13,
    color: '#090A0D',
    marginBottom: 8,
    marginTop: 2,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E2E6',
    height: 46,
    marginBottom: 12,
  },
  textInput: {
    flex: 1,
    paddingHorizontal: 10,
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 14,
    color: '#090A0D',
  },
  clearSearchBtn: {
    paddingRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  suggestionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    overflow: 'hidden',
    marginBottom: 16,
  },
  suggestionLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
  },
  suggestionMutedText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 13,
    color: '#71717A',
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  suggestionPinWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F2EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionMain: {
    fontFamily: ONBOARDING_FONTS.semibold,
    fontSize: 14,
    color: '#090A0D',
  },
  suggestionSub: {
    fontFamily: ONBOARDING_FONTS.regular,
    fontSize: 12,
    color: '#71717A',
    marginTop: 2,
  },
  suggestionDivider: {
    height: 1,
    backgroundColor: '#F0EFEA',
    marginLeft: 58,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E2E6',
  },
  pillSelected: {
    backgroundColor: '#090A0D',
    borderColor: '#090A0D',
  },
  pillText: {
    fontFamily: ONBOARDING_FONTS.medium,
    fontSize: 13,
    color: '#27272A',
  },
  pillTextSelected: {
    fontFamily: ONBOARDING_FONTS.semibold,
    color: '#FFFFFF',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
  },
  confirmBtn: {
    backgroundColor: '#090A0D',
    height: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  confirmBtnDisabled: {
    opacity: 0.4,
  },
  confirmBtnText: {
    fontFamily: ONBOARDING_FONTS.bold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
});
