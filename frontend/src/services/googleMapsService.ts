import { Linking, Platform, Alert } from 'react-native';

export interface LocationCoordinates {
  latitude: number;
  longitude: number;
}

export interface PlaceSuggestion {
  description: string;
  placeId: string;
  mainText?: string;
  secondaryText?: string;
  coordinates?: LocationCoordinates;
  city?: string;
}

// 6 Core Focus Cities requested by user
export const FOCUS_CITIES = [
  'Vizag',
  'Vijayawada',
  'Hyderabad',
  'Bengaluru',
  'Chennai',
  'Mumbai',
] as const;

export type FocusCity = (typeof FOCUS_CITIES)[number];

export interface CityInfo {
  name: FocusCity;
  state: string;
  tagline: string;
  coordinates: LocationCoordinates;
}

export const CITY_METADATA: Record<FocusCity, CityInfo> = {
  Vizag: {
    name: 'Vizag',
    state: 'Andhra Pradesh',
    tagline: 'Coastal Marine Promenade & Hill Trails',
    coordinates: { latitude: 17.6868, longitude: 83.2185 },
  },
  Vijayawada: {
    name: 'Vijayawada',
    state: 'Andhra Pradesh',
    tagline: 'Krishna Riverbank & Canal Corridors',
    coordinates: { latitude: 16.5062, longitude: 80.6480 },
  },
  Hyderabad: {
    name: 'Hyderabad',
    state: 'Telangana',
    tagline: 'Lakeside Loops & Heritage Trails',
    coordinates: { latitude: 17.3850, longitude: 78.4867 },
  },
  Bengaluru: {
    name: 'Bengaluru',
    state: 'Karnataka',
    tagline: 'Garden Canopy & Track Circuits',
    coordinates: { latitude: 12.9716, longitude: 77.5946 },
  },
  Chennai: {
    name: 'Chennai',
    state: 'Tamil Nadu',
    tagline: 'Bay of Bengal Seashore Promenades',
    coordinates: { latitude: 13.0827, longitude: 80.2707 },
  },
  Mumbai: {
    name: 'Mumbai',
    state: 'Maharashtra',
    tagline: 'Seafront Boulevard & Historic Parks',
    coordinates: { latitude: 19.0760, longitude: 72.8777 },
  },
};

// Curated Athletic Hubs across all 6 focus cities with exact GPS coordinates
export const PRESET_ATHLETIC_VENUES: Array<{
  name: string;
  city: FocusCity;
  address: string;
  coordinates: LocationCoordinates;
  discipline: string;
}> = [
  // --- VIZAG ---
  {
    name: 'Gajuwaka Sports & Park Circle',
    city: 'Vizag',
    address: 'Gajuwaka, Visakhapatnam, Andhra Pradesh 530026',
    coordinates: { latitude: 17.6905, longitude: 83.2098 },
    discipline: 'Urban Run & Community Meetup',
  },
  {
    name: 'MVP Colony Sector Park',
    city: 'Vizag',
    address: 'MVP Colony, Visakhapatnam, Andhra Pradesh 530017',
    coordinates: { latitude: 17.7410, longitude: 83.3347 },
    discipline: 'Morning Track & Strides',
  },
  {
    name: 'RK Beach Road Promenade (Submarine Museum)',
    city: 'Vizag',
    address: 'RK Beach Road, Pandurangapuram, Visakhapatnam, Andhra Pradesh 530003',
    coordinates: { latitude: 17.7142, longitude: 83.3238 },
    discipline: '10K Coastal Running / Cycling',
  },
  {
    name: 'Kailasagiri Hilltop Trailhead',
    city: 'Vizag',
    address: 'Hill Top Road, Kailasagiri, Visakhapatnam, Andhra Pradesh 530043',
    coordinates: { latitude: 17.7501, longitude: 83.3421 },
    discipline: 'Hill Incline Trekking & Ridge Run',
  },
  {
    name: 'Rushikonda Beach Water Sports Base',
    city: 'Vizag',
    address: 'Rushikonda Beach, Bheemili Road, Visakhapatnam, Andhra Pradesh 530045',
    coordinates: { latitude: 17.7824, longitude: 83.3853 },
    discipline: 'Swimming & Open Water Sports',
  },
  {
    name: 'Tenneti Park Coastal Overlook',
    city: 'Vizag',
    address: 'Beach Rd, Jodugullapalem, Visakhapatnam, Andhra Pradesh 530040',
    coordinates: { latitude: 17.7600, longitude: 83.3550 },
    discipline: 'Morning Strides & Sunrise Yoga',
  },
  {
    name: 'YSR ACA-VDCA Cricket Stadium Environs',
    city: 'Vizag',
    address: 'PM Palem, Madhurawada, Visakhapatnam, Andhra Pradesh 530041',
    coordinates: { latitude: 17.7984, longitude: 83.3544 },
    discipline: 'Athletic Track Conditioning',
  },

  // --- VIJAYAWADA ---
  {
    name: 'Bhavani Island Ferry Ghat Promenade',
    city: 'Vijayawada',
    address: 'Bhavani Island Road, Bhavanipuram, Vijayawada, Andhra Pradesh 520012',
    coordinates: { latitude: 16.5186, longitude: 80.5900 },
    discipline: 'Running, Kayaking & Watersports',
  },
  {
    name: 'Prakasam Barrage Waterfront Loop',
    city: 'Vijayawada',
    address: 'Prakasam Barrage, Krishna River, Vijayawada, Andhra Pradesh 520001',
    coordinates: { latitude: 16.5074, longitude: 80.6050 },
    discipline: 'Sunrise Cycling Peloton & Tempo',
  },
  {
    name: 'Indrakeeladri Hill Steps Trailhead',
    city: 'Vijayawada',
    address: 'Indrakeeladri Hill, Mallikarjunapeta, Vijayawada, Andhra Pradesh 520001',
    coordinates: { latitude: 16.5152, longitude: 80.6120 },
    discipline: 'Stair Incline & Hill Ascent',
  },
  {
    name: 'MG Road (Bandar Road) Athletic Corridor',
    city: 'Vijayawada',
    address: 'Mahatma Gandhi Rd, Governor Peta, Vijayawada, Andhra Pradesh 520002',
    coordinates: { latitude: 16.5062, longitude: 80.6480 },
    discipline: 'City Morning Strides',
  },
  {
    name: 'BRTS Road Cycling Corridor',
    city: 'Vijayawada',
    address: 'BRTS Main Corridor, Satyanarayanapuram, Vijayawada, Andhra Pradesh 520011',
    coordinates: { latitude: 16.5200, longitude: 80.6400 },
    discipline: 'Speed Interval Road Cycling',
  },

  // --- HYDERABAD ---
  {
    name: 'KBR National Park Outer Trail (Jubilee Hills)',
    city: 'Hyderabad',
    address: 'KBR Park Ring Road, Road No. 2, Jubilee Hills, Hyderabad, Telangana 500034',
    coordinates: { latitude: 17.4243, longitude: 78.4187 },
    discipline: '5K Loop Running & Social Pace',
  },
  {
    name: 'Necklace Road / Hussain Sagar Lake Promenade',
    city: 'Hyderabad',
    address: 'PV Narasimha Rao Marg, Hussain Sagar, Hyderabad, Telangana 500004',
    coordinates: { latitude: 17.4285, longitude: 78.4735 },
    discipline: 'Peloton Cycling & 10K Tempo Run',
  },
  {
    name: 'Durgam Cheruvu Cable Bridge Promenade',
    city: 'Hyderabad',
    address: 'Inorbit Mall Rd, Mindspace, Madhapur, Hyderabad, Telangana 500081',
    coordinates: { latitude: 17.4332, longitude: 78.3848 },
    discipline: 'Lakeview Strides & Elevation Pace',
  },
  {
    name: 'Pala Pitta Cycling Park (Botanical Garden)',
    city: 'Hyderabad',
    address: 'Near Botanical Garden, Kothaguda, Gachibowli, Hyderabad, Telangana 500084',
    coordinates: { latitude: 17.4578, longitude: 78.3582 },
    discipline: 'Gravel Trail & Cycling Tracks',
  },
  {
    name: 'Gachibowli Stadium Athletic Complex Track',
    city: 'Hyderabad',
    address: 'Old Mumbai Highway, Gachibowli, Hyderabad, Telangana 500032',
    coordinates: { latitude: 17.4418, longitude: 78.3498 },
    discipline: 'Track Intervals & Speedwork',
  },
  {
    name: 'Osman Sagar / Gandipet Lake Trailhead',
    city: 'Hyderabad',
    address: 'Gandipet Reservoir Road, Hyderabad, Telangana 500075',
    coordinates: { latitude: 17.3820, longitude: 78.3050 },
    discipline: 'Weekend Long Run & Trekking',
  },

  // --- BENGALURU ---
  {
    name: 'Cubbon Park Bandstand',
    city: 'Bengaluru',
    address: 'Kasturba Road, Sampangi Rama Nagar, Bengaluru, Karnataka 560001',
    coordinates: { latitude: 12.9757, longitude: 77.5929 },
    discipline: 'Running / Walking',
  },
  {
    name: 'Kanteerava Outdoor Stadium Track',
    city: 'Bengaluru',
    address: 'Kasturba Road, Nunegundlapalli, Bengaluru, Karnataka 560001',
    coordinates: { latitude: 12.9698, longitude: 77.5927 },
    discipline: 'Track Sprint / Intervals',
  },
  {
    name: 'Sankey Tank East Promenade',
    city: 'Bengaluru',
    address: 'Kodandarampura, Malleshwaram, Bengaluru, Karnataka 560003',
    coordinates: { latitude: 13.0076, longitude: 77.5724 },
    discipline: 'Sunrise Yoga & Flow',
  },
  {
    name: 'Hebbal Flyover Service Road / Airport Highway',
    city: 'Bengaluru',
    address: 'Outer Ring Road, Hebbal, Bengaluru, Karnataka 560024',
    coordinates: { latitude: 13.0358, longitude: 77.5970 },
    discipline: 'Cycling Peloton / Road Tempo',
  },
  {
    name: 'Turahalli Forest Gate',
    city: 'Bengaluru',
    address: 'Turahalli Forest Base, Uttarahalli Hobli, Bengaluru, Karnataka 560061',
    coordinates: { latitude: 12.8872, longitude: 77.5312 },
    discipline: 'Trail Running & Mountain Ridge',
  },
  {
    name: 'Savandurga Base Camp Trailhead',
    city: 'Bengaluru',
    address: 'Savandurga State Forest, Magadi Road, Karnataka 562120',
    coordinates: { latitude: 12.9182, longitude: 77.2917 },
    discipline: 'Trekking & Elevation Trail',
  },

  // --- CHENNAI ---
  {
    name: 'Marina Beach Promenade (Gandhi Statue)',
    city: 'Chennai',
    address: 'Kamarajar Salai, Triplicane, Chennai, Tamil Nadu 600005',
    coordinates: { latitude: 13.0450, longitude: 80.2824 },
    discipline: 'Coastal 10K & Sunrise Long Run',
  },
  {
    name: 'Besant Nagar Elliot’s Beach Promenade',
    city: 'Chennai',
    address: '6th Avenue, Besant Nagar, Chennai, Tamil Nadu 600090',
    coordinates: { latitude: 12.9990, longitude: 80.2706 },
    discipline: 'Social Running & Cooldown Walk',
  },
  {
    name: 'Semmozhi Poonga Central Lawn',
    city: 'Chennai',
    address: 'Cathedral Rd, Ellaiamman Colony, Chennai, Tamil Nadu 600086',
    coordinates: { latitude: 13.0514, longitude: 80.2520 },
    discipline: 'Athlete Mobility & Morning Flow',
  },
  {
    name: 'ECR Akkarai Beach Highway Checkpoint',
    city: 'Chennai',
    address: 'East Coast Road, Akkarai, Sholinganallur, Chennai, Tamil Nadu 600119',
    coordinates: { latitude: 12.9020, longitude: 80.2450 },
    discipline: '50K Weekend Cycling Peloton',
  },
  {
    name: 'Jawaharlal Nehru Stadium Athletic Track',
    city: 'Chennai',
    address: 'Sydenhams Rd, Periamet, Chennai, Tamil Nadu 600003',
    coordinates: { latitude: 13.0838, longitude: 80.2760 },
    discipline: 'Sprint Technique & Conditioning',
  },

  // --- MUMBAI ---
  {
    name: 'Marine Drive Promenade (NCPA to Chowpatty)',
    city: 'Mumbai',
    address: 'Netaji Subhash Chandra Bose Rd, Marine Drive, Mumbai, Maharashtra 400020',
    coordinates: { latitude: 18.9438, longitude: 72.8232 },
    discipline: 'Iconic 10K Seafront Strides',
  },
  {
    name: 'Bandra Bandstand Promenade',
    city: 'Mumbai',
    address: 'Bandstand Promenade, Bandra West, Mumbai, Maharashtra 400050',
    coordinates: { latitude: 19.0465, longitude: 72.8205 },
    discipline: 'Coastal Tempo & Hill Steps',
  },
  {
    name: 'Shivaji Park Outer Loop (Dadar)',
    city: 'Mumbai',
    address: 'Shivaji Park, Dadar West, Mumbai, Maharashtra 400028',
    coordinates: { latitude: 19.0270, longitude: 72.8385 },
    discipline: 'Classic Athletic Ground Strides',
  },
  {
    name: 'Carter Road Promenade (Bandra)',
    city: 'Mumbai',
    address: 'Sangeet Samrat Naushad Ali Marg, Bandra West, Mumbai, Maharashtra 400052',
    coordinates: { latitude: 19.0650, longitude: 72.8250 },
    discipline: 'Sunset Strides & Recovery Yoga',
  },
  {
    name: 'Sanjay Gandhi National Park (Borivali Gate)',
    city: 'Mumbai',
    address: 'Western Express Hwy, Borivali East, Mumbai, Maharashtra 400066',
    coordinates: { latitude: 19.2288, longitude: 72.8570 },
    discipline: 'Forest Trail Running & Trekking',
  },
];

// Configuration object where Host/User can plug in their Google Maps API Key
export const GOOGLE_MAPS_CONFIG = {
  apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '',
  setApiKey(key: string) {
    this.apiKey = key.trim();
  },
  getApiKey(): string {
    return this.apiKey;
  },
};

const fetchJsonWithTimeout = async (url: string, timeoutMs = 3500): Promise<any> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Accept-Language': 'en',
    };
    if (Platform.OS !== 'web') {
      headers['User-Agent'] = 'AltCrewApp/1.0';
    }
    const res = await fetch(url, {
      signal: controller.signal,
      headers,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const normalizeResolvedCity = (rawCity?: string, contextText?: string): string => {
  const combined = `${rawCity || ''} ${contextText || ''}`.toLowerCase();
  if (combined.includes('visakhapatnam') || combined.includes('vizag')) return 'Vizag';
  if (combined.includes('hyderabad')) return 'Hyderabad';
  if (combined.includes('vijayawada')) return 'Vijayawada';
  if (combined.includes('bengaluru') || combined.includes('bangalore')) return 'Bengaluru';
  if (combined.includes('chennai')) return 'Chennai';
  if (combined.includes('mumbai')) return 'Mumbai';
  if (combined.includes('new delhi') || combined.includes('delhi')) return 'New Delhi';
  return (rawCity || '').replace(/\s+district$/i, '').trim();
};

export const googleMapsService = {
  /**
   * Set or update Google Maps API Key at runtime
   */
  setApiKey(key: string) {
    GOOGLE_MAPS_CONFIG.setApiKey(key);
  },

  /**
   * Retrieve active Google Maps API Key
   */
  getApiKey(): string {
    return GOOGLE_MAPS_CONFIG.getApiKey();
  },

  /**
   * Get default coordinates for a specific city
   */
  getCityCoordinates(city: string): LocationCoordinates {
    const normalized = (city || '').trim().toLowerCase();
    if (normalized === 'visakhapatnam' || normalized === 'vizag') {
      return CITY_METADATA.Vizag.coordinates;
    }
    const matchedKey = FOCUS_CITIES.find((c) => c.toLowerCase() === normalized);
    if (matchedKey) return CITY_METADATA[matchedKey].coordinates;
    return { latitude: 20.5937, longitude: 78.9629 };
  },

  /**
   * Get presets for a specific city
   */
  getPresetsForCity(city: string) {
    return PRESET_ATHLETIC_VENUES.filter(
      (v) => v.city.toLowerCase() === city.toLowerCase()
    );
  },

  /**
   * Constructs universal Google Maps search URL with pin
   */
  buildGoogleMapsUrl(location: string, coordinates?: LocationCoordinates): string {
    if (coordinates && coordinates.latitude && coordinates.longitude) {
      return `https://www.google.com/maps/search/?api=1&query=${coordinates.latitude},${coordinates.longitude}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
  },

  /**
   * Constructs Google Maps turn-by-turn directions URL
   */
  buildDirectionsUrl(destination: string, coordinates?: LocationCoordinates): string {
    if (coordinates && coordinates.latitude && coordinates.longitude) {
      return `https://www.google.com/maps/dir/?api=1&destination=${coordinates.latitude},${coordinates.longitude}`;
    }
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
  },

  /**
   * Opens Google Maps natively on Android/iOS, or in the web browser
   */
  async openGoogleMaps(location: string, coordinates?: LocationCoordinates): Promise<boolean> {
    const query = encodeURIComponent(location);
    const webUrl = coordinates
      ? `https://www.google.com/maps/search/?api=1&query=${coordinates.latitude},${coordinates.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${query}`;

    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.open(webUrl, '_blank');
        return true;
      }

      if (Platform.OS === 'android') {
        const geoUrl = coordinates
          ? `geo:${coordinates.latitude},${coordinates.longitude}?q=${query}`
          : `geo:0,0?q=${query}`;
        const canOpenGeo = await Linking.canOpenURL(geoUrl);
        if (canOpenGeo) {
          await Linking.openURL(geoUrl);
          return true;
        }
      } else if (Platform.OS === 'ios') {
        const googleMapsAppUrl = coordinates
          ? `comgooglemaps://?center=${coordinates.latitude},${coordinates.longitude}&q=${query}`
          : `comgooglemaps://?q=${query}`;
        const canOpenGoogle = await Linking.canOpenURL(googleMapsAppUrl);
        if (canOpenGoogle) {
          await Linking.openURL(googleMapsAppUrl);
          return true;
        }

        const appleMapsUrl = coordinates
          ? `maps://?ll=${coordinates.latitude},${coordinates.longitude}&q=${query}`
          : `maps://?q=${query}`;
        const canOpenApple = await Linking.canOpenURL(appleMapsUrl);
        if (canOpenApple) {
          await Linking.openURL(appleMapsUrl);
          return true;
        }
      }

      // Universal Web Fallback (opens Google Maps on any device)
      await Linking.openURL(webUrl);
      return true;
    } catch (err) {
      console.log('[GoogleMaps] Error opening maps:', err);
      try {
        await Linking.openURL(webUrl);
        return true;
      } catch {
        Alert.alert(
          'Location 📍',
          `${location}\n\nCoordinates: ${coordinates?.latitude?.toFixed(4) || 'N/A'}, ${coordinates?.longitude?.toFixed(4) || 'N/A'}`
        );
        return false;
      }
    }
  },

  /**
   * Autocomplete places search: dynamically queries real maps (Google / Photon / Nominatim) + curated landmarks
   */
  async searchPlaces(
    query: string,
    city?: string,
    biasCoordinates?: LocationCoordinates
  ): Promise<PlaceSuggestion[]> {
    const trimmed = query.trim();
    const targetCity = (city || '').trim();
    const cityCoords = biasCoordinates || (targetCity ? this.getCityCoordinates(targetCity) : null);
    const apiKey = GOOGLE_MAPS_CONFIG.getApiKey();

    // If query is empty and a city is provided, return top curated venues for that city
    if (!trimmed) {
      const cityVenues = targetCity ? this.getPresetsForCity(targetCity) : PRESET_ATHLETIC_VENUES.slice(0, 6);
      return cityVenues.map((m, idx) => ({
        description: `${m.name}, ${m.city}`,
        placeId: `preset_${m.city}_${idx}`,
        mainText: m.name,
        secondaryText: `${m.discipline} · ${m.city}`,
        coordinates: m.coordinates,
        city: m.city,
      }));
    }

    const suggestions: PlaceSuggestion[] = [];
    const seenKeys = new Set<string>();
    const addUnique = (item: PlaceSuggestion) => {
      const key = `${(item.mainText || item.description).toLowerCase()}::${(item.city || '').toLowerCase()}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        suggestions.push(item);
      }
    };

    // 1. Check curated athletic landmarks matching the typed text
    const qLower = trimmed.toLowerCase();
    const matchedPresets = PRESET_ATHLETIC_VENUES.filter(
      (v) =>
        v.name.toLowerCase().includes(qLower) ||
        v.address.toLowerCase().includes(qLower) ||
        v.city.toLowerCase().includes(qLower)
    );
    for (const p of matchedPresets) {
      addUnique({
        description: `${p.name}, ${p.city}`,
        placeId: `preset_${p.name.replace(/\s+/g, '_')}`,
        mainText: p.name,
        secondaryText: `${p.discipline} · ${p.city}`,
        coordinates: p.coordinates,
        city: p.city,
      });
    }

    // 2. Query Google Places API if configured (without forcing an unrelated city)
    if (apiKey && trimmed.length >= 2) {
      try {
        const locationBias = cityCoords
          ? `&location=${cityCoords.latitude},${cityCoords.longitude}&radius=40000`
          : '';
        const endpoint = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
          trimmed
        )}&key=${apiKey}&components=country:in${locationBias}`;

        const response = await fetch(endpoint);
        const data = await response.json();

        if (data.status === 'OK' && data.predictions) {
          for (const p of data.predictions) {
            addUnique({
              description: p.description,
              placeId: p.place_id,
              mainText: p.structured_formatting?.main_text || p.description,
              secondaryText: p.structured_formatting?.secondary_text || '',
              city: p.terms?.[p.terms.length - 3]?.value || targetCity || undefined,
            });
          }
        }
      } catch (err) {
        console.log('[GoogleMaps] Autocomplete API error:', err);
      }
    }

    // 3. Real-time Map Place Search (OpenStreetMap Nominatim India-wide, fast timeout)
    if (trimmed.length >= 2) {
      const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=6&q=${encodeURIComponent(
        trimmed
      )}`;
      const nomData = await fetchJsonWithTimeout(nomUrl, 3500);
      if (Array.isArray(nomData)) {
        for (const item of nomData) {
          const addr = item.address || {};
          const mainText =
            item.name ||
            addr.suburb ||
            addr.neighbourhood ||
            addr.town ||
            addr.city ||
            String(item.display_name || '').split(',')[0] ||
            trimmed;
          const rawDistrictOrCity = addr.city || addr.town || addr.state_district || addr.county || '';
          const resolvedCity = normalizeResolvedCity(rawDistrictOrCity, item.display_name);
          const secondary = [addr.suburb || addr.neighbourhood, addr.city || addr.state_district, addr.state]
            .filter(Boolean)
            .join(', ');
          const lat = parseFloat(item.lat);
          const lon = parseFloat(item.lon);
          addUnique({
            description: item.display_name || `${mainText}, ${secondary}`,
            placeId: `nom_${item.place_id}`,
            mainText,
            secondaryText: secondary || item.display_name || 'India',
            coordinates: !Number.isNaN(lat) && !Number.isNaN(lon) ? { latitude: lat, longitude: lon } : undefined,
            city: resolvedCity || undefined,
          });
        }
      }
    }

    // 4. Fallback to Photon / OpenStreetMap if Nominatim returned no matches
    if (suggestions.length === 0 && trimmed.length >= 2) {
      const biasParams = cityCoords
        ? `&lat=${cityCoords.latitude}&lon=${cityCoords.longitude}`
        : '';
      const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}${biasParams}&limit=8`;
      const data = await fetchJsonWithTimeout(photonUrl, 3000);

      if (data && Array.isArray(data.features)) {
        for (const f of data.features) {
          const props = f.properties || {};
          const cc = String(props.countrycode || '').toUpperCase();
          if (cc && cc !== 'IN') continue;
          const coords = f.geometry?.coordinates;
          const placeName = props.name || props.street || props.district || trimmed;
          const locality = [props.street, props.district, props.city || props.state_district, props.state]
            .filter(Boolean)
            .join(', ');
          const resolvedCity = normalizeResolvedCity(props.city || props.county || props.state_district, locality);

          addUnique({
            description: locality ? `${placeName}, ${locality}` : placeName,
            placeId: `map_${props.osm_id || `${coords?.[1]}_${coords?.[0]}`}`,
            mainText: placeName,
            secondaryText: locality || props.country || 'India',
            coordinates: coords && coords.length >= 2 ? { latitude: coords[1], longitude: coords[0] } : undefined,
            city: resolvedCity || undefined,
          });
        }
      }
    }

    return suggestions;
  },

  /**
   * Geocodes an address or place ID to exact latitude and longitude
   */
  async geocodeAddress(
    address: string,
    city?: string
  ): Promise<{ latitude: number; longitude: number; formattedAddress: string } | null> {
    const trimmed = address.trim();
    const targetCity = (city || '').trim();
    const defaultCoords = targetCity ? this.getCityCoordinates(targetCity) : { latitude: 20.5937, longitude: 78.9629 };
    const apiKey = GOOGLE_MAPS_CONFIG.getApiKey();

    if (!trimmed) {
      return {
        latitude: defaultCoords.latitude,
        longitude: defaultCoords.longitude,
        formattedAddress: targetCity ? `${targetCity} City Center` : 'India',
      };
    }

    // 1. Check exact preset matches first
    const matchedPreset = PRESET_ATHLETIC_VENUES.find(
      (v) =>
        v.name.toLowerCase().includes(trimmed.toLowerCase()) ||
        trimmed.toLowerCase().includes(v.name.toLowerCase())
    );
    if (matchedPreset) {
      return {
        latitude: matchedPreset.coordinates.latitude,
        longitude: matchedPreset.coordinates.longitude,
        formattedAddress: `${matchedPreset.name}, ${matchedPreset.city}`,
      };
    }

    // 2. Query Google Geocoding API if key configured
    if (apiKey) {
      try {
        const fullQuery = targetCity && !trimmed.toLowerCase().includes(targetCity.toLowerCase())
          ? `${trimmed}, ${targetCity}, India`
          : `${trimmed}, India`;
        const endpoint = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
          fullQuery
        )}&key=${apiKey}`;
        const response = await fetch(endpoint);
        const data = await response.json();

        if (data.status === 'OK' && data.results && data.results.length > 0) {
          const first = data.results[0];
          return {
            latitude: first.geometry.location.lat,
            longitude: first.geometry.location.lng,
            formattedAddress: first.formatted_address,
          };
        }
      } catch (err) {
        console.log('[GoogleMaps] Geocoding API error:', err);
      }
    }

    // 3. Real-time Nominatim geocode lookup (India-wide if no city filter)
    const q = targetCity ? `${trimmed} ${targetCity}` : trimmed;
    const nomData = await fetchJsonWithTimeout(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=1&q=${encodeURIComponent(q)}`,
      3500
    );
    if (Array.isArray(nomData) && nomData.length > 0) {
      const first = nomData[0];
      const lat = parseFloat(first.lat);
      const lon = parseFloat(first.lon);
      const addr = first.address || {};
      const resolvedCity = normalizeResolvedCity(
        addr.city || addr.town || addr.state_district || targetCity,
        first.display_name
      );
      const matchedPlace =
        first.name ||
        addr.suburb ||
        addr.neighbourhood ||
        addr.town ||
        addr.city ||
        trimmed;
      const formattedAddress = resolvedCity
        ? matchedPlace.toLowerCase() === resolvedCity.toLowerCase()
          ? resolvedCity
          : `${matchedPlace}, ${resolvedCity}`
        : first.display_name || matchedPlace;
      if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
        return {
          latitude: lat,
          longitude: lon,
          formattedAddress,
        };
      }
    }

    // 4. Fallback to Photon geocode lookup
    const biasParams = targetCity ? `&lat=${defaultCoords.latitude}&lon=${defaultCoords.longitude}` : '';
    const data = await fetchJsonWithTimeout(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}${biasParams}&limit=3`,
      3000
    );
    if (data && data.features && data.features.length > 0) {
      const f = data.features.find((feat: any) => !feat.properties?.countrycode || feat.properties.countrycode === 'IN') || data.features[0];
      const coords = f.geometry?.coordinates;
      const resolvedCity = normalizeResolvedCity(f.properties?.city || f.properties?.state_district || targetCity);
      if (coords && coords.length >= 2) {
        return {
          latitude: coords[1],
          longitude: coords[0],
          formattedAddress: resolvedCity ? `${trimmed}, ${resolvedCity}` : trimmed,
        };
      }
    }

    // 4. Fallback to target city coordinates if available
    return {
      latitude: defaultCoords.latitude,
      longitude: defaultCoords.longitude,
      formattedAddress: targetCity ? `${trimmed}, ${targetCity}` : trimmed,
    };
  },
};
