import AsyncStorage from '@react-native-async-storage/async-storage';

export const storage = {
  async getItem<T>(key: string, defaultValue: T): Promise<T> {
    try {
      const data = await AsyncStorage.getItem(key);
      return data ? (JSON.parse(data) as T) : defaultValue;
    } catch {
      return defaultValue;
    }
  },

  async setItem<T>(key: string, value: T): Promise<void> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.log('[STORAGE] Storage setItem failed:', e);
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (e) {
      console.log('[STORAGE] Storage removeItem failed:', e);
    }
  },

  async clear(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (e) {
      console.log('[STORAGE] Storage clear failed:', e);
    }
  },
};

export const STORAGE_KEYS = {
  USER: '@altcrew_user',
  TICKETS: '@altcrew_tickets',
  CHECKIN_QUEUE: '@altcrew_checkin_offline_queue',
  SIGNED_WAIVERS: '@altcrew_signed_waivers',
  SHOES: '@altcrew_shoes',
  COMMUNITIES: '@altcrew_communities',
  CUSTOM_EVENTS: '@altcrew_custom_events',
  ALBUM_PHOTOS: '@altcrew_album_photos',
  SAVED_EVENTS: '@altcrew_saved_events',
  ROLE: '@altcrew_active_role',
  LOCATION: '@altcrew_user_location',
  ACTIVE_HOST_COMMUNITY: '@altcrew_active_host_community',
  COMMUNITY_MEMBERSHIPS: '@altcrew_community_memberships',
  COMMUNITY_STAFF: '@altcrew_community_staff',
  COMMUNITY_ANNOUNCEMENTS: '@altcrew_community_announcements',
  COMMUNITY_CLUBS: '@altcrew_community_clubs',
};
