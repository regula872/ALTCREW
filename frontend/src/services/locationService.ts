import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { PRESET_ATHLETIC_VENUES } from './googleMapsService';

export interface UserLocation {
  address: string;
  city: string;
  neighborhood?: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  isCurrentLocation: boolean;
}

export const POPULAR_LOCATIONS: Array<{
  name: string;
  city: string;
  coordinates: { latitude: number; longitude: number };
}> = [
  {
    name: 'All Cities (Pan-India)',
    city: 'All Cities',
    coordinates: { latitude: 20.5937, longitude: 78.9629 },
  },
  {
    name: 'Jubilee Hills / KBR, Hyderabad',
    city: 'Hyderabad',
    coordinates: { latitude: 17.4243, longitude: 78.4187 },
  },
  {
    name: 'Gachibowli / Financial Dist, Hyderabad',
    city: 'Hyderabad',
    coordinates: { latitude: 17.4401, longitude: 78.3489 },
  },
  {
    name: 'Beach Road Promenade, Vizag',
    city: 'Vizag',
    coordinates: { latitude: 17.7126, longitude: 83.3228 },
  },
  {
    name: 'Gajuwaka, Vizag',
    city: 'Vizag',
    coordinates: { latitude: 17.6905, longitude: 83.2098 },
  },
  {
    name: 'Bhavani Island & Ghats, Vijayawada',
    city: 'Vijayawada',
    coordinates: { latitude: 16.5186, longitude: 80.6015 },
  },
  {
    name: 'Besant Nagar / Marina, Chennai',
    city: 'Chennai',
    coordinates: { latitude: 12.9988, longitude: 80.2705 },
  },
  {
    name: 'Marine Drive / Bandra, Mumbai',
    city: 'Mumbai',
    coordinates: { latitude: 18.9438, longitude: 72.8234 },
  },
  {
    name: 'Cubbon Park / CBD, Bengaluru',
    city: 'Bengaluru',
    coordinates: { latitude: 12.9757, longitude: 77.5929 },
  },
  {
    name: 'Indiranagar / Koramangala, Bengaluru',
    city: 'Bengaluru',
    coordinates: { latitude: 12.9784, longitude: 77.6408 },
  },
  {
    name: 'Connaught Place, New Delhi',
    city: 'New Delhi',
    coordinates: { latitude: 28.6315, longitude: 77.2167 },
  },
];

const isStreetCodeOrNumber = (val?: string | null): boolean => {
  if (!val) return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return /^\d+([-/\s]\d+)*$/.test(trimmed) || trimmed.includes('+');
};

const normalizeCityLabel = (rawCity?: string, contextText?: string): string => {
  const combined = `${rawCity || ''} ${contextText || ''}`.toLowerCase();
  if (
    combined.includes('visakhapatnam') ||
    combined.includes('vizag') ||
    combined.includes('gajuwaka') ||
    combined.includes('mvp colony') ||
    combined.includes('madhurawada')
  ) {
    return 'Vizag';
  }
  if (combined.includes('hyderabad') || combined.includes('serilingampalli')) return 'Hyderabad';
  if (combined.includes('vijayawada')) return 'Vijayawada';
  if (combined.includes('bengaluru') || combined.includes('bangalore')) return 'Bengaluru';
  if (combined.includes('chennai')) return 'Chennai';
  if (combined.includes('mumbai')) return 'Mumbai';
  if (combined.includes('new delhi') || combined.includes('delhi')) return 'New Delhi';
  return (rawCity || '').replace(/\s+district$/i, '').trim();
};

const reverseGeocodeCoordinates = async (
  latitude: number,
  longitude: number
): Promise<UserLocation | null> => {
  let neighborhood = '';
  let normalizedCity = '';

  if (Platform.OS !== 'web') {
    try {
      const geocode = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (geocode && geocode.length > 0) {
        const first = geocode[0];
        const candidateArea =
          first.district ||
          (!isStreetCodeOrNumber(first.name) ? first.name : '') ||
          first.street ||
          first.subregion ||
          '';
        const rawCity = first.city || first.subregion || first.district || first.region || '';
        neighborhood = (candidateArea || '').trim();
        normalizedCity = normalizeCityLabel(rawCity, `${neighborhood} ${first.subregion || ''}`);
      }
    } catch {}
  }

  // Enrich / fallback via OpenStreetMap Nominatim if native reverse-geocode missed city or area
  if (!neighborhood || !normalizedCity) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const headers: Record<string, string> = {
        Accept: 'application/json',
        'Accept-Language': 'en',
      };
      if (Platform.OS !== 'web') {
        headers['User-Agent'] = 'AltCrewApp/1.0';
      }
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&addressdetails=1`,
        { signal: controller.signal, headers }
      ).finally(() => clearTimeout(timer));
      if (nomRes.ok) {
        const nom = await nomRes.json();
        const addr = nom?.address || {};
        const nomArea =
          addr.suburb ||
          addr.city_district ||
          addr.neighbourhood ||
          addr.town ||
          addr.village ||
          addr.road ||
          '';
        const nomRawCity = addr.city || addr.town || addr.state_district || addr.county || addr.state || '';
        if (!neighborhood && nomArea) neighborhood = String(nomArea).trim();
        if (!normalizedCity) {
          normalizedCity = normalizeCityLabel(nomRawCity, `${neighborhood} ${nom?.display_name || ''}`);
        }
      }
    } catch {}
  }

  if (!neighborhood && !normalizedCity) return null;

  const finalArea = neighborhood || normalizedCity;
  const formattedAddress = normalizedCity
    ? finalArea.toLowerCase() === normalizedCity.toLowerCase()
      ? normalizedCity
      : `${finalArea}, ${normalizedCity}`
    : finalArea;

  return {
    address: formattedAddress,
    city: normalizedCity || finalArea,
    neighborhood: finalArea,
    coordinates: { latitude, longitude },
    isCurrentLocation: true,
  };
};

export const locationService = {
  /**
   * Request permission and fetch user's real current device GPS location.
   * Includes timeout + last-known-position fallback + Nominatim reverse-geocode fallback.
   */
  async getCurrentLocation(): Promise<UserLocation> {
    if (Platform.OS !== 'web') {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          let position: Location.LocationObject | null = null;
          try {
            position = await Promise.race([
              Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
              }),
              new Promise<null>((resolve) => setTimeout(() => resolve(null), 6500)),
            ]);
          } catch {}

          if (!position) {
            try {
              position = await Location.getLastKnownPositionAsync();
            } catch {}
          }

          if (!position) {
            try {
              position = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Low,
              });
            } catch {}
          }

          if (position?.coords) {
            const { latitude, longitude } = position.coords;
            const resolved = await reverseGeocodeCoordinates(latitude, longitude);
            if (resolved) return resolved;

            return {
              address: `Current Location (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`,
              city: 'Nearby',
              neighborhood: 'Current Location',
              coordinates: { latitude, longitude },
              isCurrentLocation: true,
            };
          }
        }
      } catch {
        console.log('[LOCATION] Native GPS notice, checking browser fallback');
      }
    }

    // Web browser fallback (and fallback when native module isn't available)
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      try {
        const browserPos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 7000,
            maximumAge: 15000,
          });
        });
        const { latitude, longitude } = browserPos.coords;
        const resolved = await reverseGeocodeCoordinates(latitude, longitude);
        if (resolved) return resolved;

        return {
          address: `Current Location (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`,
          city: 'Nearby',
          neighborhood: 'Current Location',
          coordinates: { latitude, longitude },
          isCurrentLocation: true,
        };
      } catch (e) {
        console.log('[LOCATION] Web geolocation notice:', e);
      }
    }

    // Unconfigured fallback if device GPS is unavailable or permission denied
    return {
      address: 'Location unavailable',
      city: '',
      neighborhood: '',
      coordinates: { latitude: 0, longitude: 0 },
      isCurrentLocation: false,
    };
  },

  /**
   * Create a UserLocation object from a user-specified text mention or selection
   */
  fromMentionedLocation(mention: string): UserLocation {
    const trimmed = mention.trim();
    const qLower = trimmed.toLowerCase();
    if (qLower.includes('all') || qLower.includes('pan-india')) {
      return {
        address: 'All Cities (Pan-India)',
        city: 'All Cities',
        neighborhood: 'Pan-India',
        coordinates: { latitude: 20.5937, longitude: 78.9629 },
        isCurrentLocation: false,
      };
    }

    const matchedPopular = POPULAR_LOCATIONS.find(
      (p) =>
        p.name.toLowerCase().includes(qLower) ||
        qLower.includes(p.city.toLowerCase()) ||
        p.name.split(',')[0].toLowerCase().includes(qLower)
    );
    if (matchedPopular) {
      const area = matchedPopular.name.split(',')[0].trim();
      return {
        address: matchedPopular.name,
        city: matchedPopular.city,
        neighborhood: area,
        coordinates: matchedPopular.coordinates,
        isCurrentLocation: false,
      };
    }

    const matchedPreset = PRESET_ATHLETIC_VENUES.find(
      (v) =>
        v.name.toLowerCase().includes(qLower) ||
        v.address.toLowerCase().includes(qLower) ||
        v.city.toLowerCase().includes(qLower)
    );
    if (matchedPreset) {
      const area = matchedPreset.name;
      return {
        address: `${matchedPreset.name}, ${matchedPreset.city}`,
        city: matchedPreset.city,
        neighborhood: area,
        coordinates: matchedPreset.coordinates,
        isCurrentLocation: false,
      };
    }

    const parsedNeighborhood = trimmed.split(',')[0]?.trim() || trimmed;
    const rawCityPart = trimmed.split(',')[1]?.trim() || trimmed;
    const inferredCity = normalizeCityLabel(rawCityPart, trimmed);

    return {
      address: inferredCity && inferredCity.toLowerCase() !== parsedNeighborhood.toLowerCase()
        ? `${parsedNeighborhood}, ${inferredCity}`
        : trimmed,
      city: inferredCity || trimmed,
      neighborhood: parsedNeighborhood,
      coordinates: { latitude: 20.5937, longitude: 78.9629 },
      isCurrentLocation: false,
    };
  },
};
