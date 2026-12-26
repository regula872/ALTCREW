import { AltEvent, DiscoveryFilterState } from '../types';
import { storage, STORAGE_KEYS } from './storage';
import { ApiClient, ApiError, resolveMediaUrl } from './apiClient';

export interface EventChatMessage {
  id: string;
  sender: string;
  text: string;
  isSelf: boolean;
  time: string;
}

export const eventService = {
  /**
   * Fetches events with closest-first spatial sorting from backend or local cache.
   */
  async getEvents(filters?: DiscoveryFilterState): Promise<AltEvent[]> {
    let backendEvents: AltEvent[] = [];
    let backendAvailable = false;
    try {
      const queryParams = new URLSearchParams();
      if (filters?.activity && filters.activity.toLowerCase() !== 'all') queryParams.append('activity', filters.activity);
      if (
        filters?.city &&
        filters.city.toLowerCase() !== 'all' &&
        filters.city.toLowerCase() !== 'all cities' &&
        filters.city.toLowerCase() !== 'pan-india'
      ) {
        queryParams.append('city', filters.city);
      }
      if (filters?.maxDistanceKm && filters.maxDistanceKm < 999) queryParams.append('maxDistanceKm', String(filters.maxDistanceKm));
      if (filters?.level && filters.level.toLowerCase() !== 'all') queryParams.append('level', filters.level);
      if (filters?.dateFilter) queryParams.append('dateFilter', filters.dateFilter);

      const res = await ApiClient.request<{ events: AltEvent[] }>(
        `/api/v1/events?${queryParams.toString()}`
      );
      backendAvailable = true;
      backendEvents = (res?.events || []).map((e) => ({
        ...e,
        coverImage: resolveMediaUrl(e.coverImage) || e.coverImage,
        hostAvatar: resolveMediaUrl(e.hostAvatar) || e.hostAvatar,
      }));
    } catch {
      // Backend not running, fall back gracefully to local storage
    }
    const customEvents = await storage.getItem<AltEvent[]>(STORAGE_KEYS.CUSTOM_EVENTS, []);
    const backendById = new Map(backendEvents.map((be) => [be.id, be]));

    let sorted: AltEvent[];
    if (backendAvailable) {
      // Keep cached customEvents synced with authoritative server fields (attendeeCount, status, edits)
      const syncedCustom = customEvents
        .map((ce) => backendById.get(ce.id))
        .filter((e): e is AltEvent => Boolean(e));
      await storage.setItem(STORAGE_KEYS.CUSTOM_EVENTS, syncedCustom);

      sorted = backendEvents
        .map((e, idx) => ({
          ...e,
          distanceKm:
            typeof e.distanceKm === 'number' && !isNaN(e.distanceKm) && e.distanceKm > 0.1
              ? e.distanceKm
              : 0.5 + idx * 0.1,
        }))
        .sort((a, b) => (a.distanceKm ?? 0.5) - (b.distanceKm ?? 0.5));
    } else {
      // Offline fallback from local storage
      sorted = customEvents.map((e, idx) => ({
        ...e,
        distanceKm: 0.05 + idx * 0.02,
      }));
    }

    if (!filters) {
      return sorted;
    }

    if (
      filters.city &&
      filters.city.trim().toLowerCase() !== 'all' &&
      filters.city.trim().toLowerCase() !== 'all cities' &&
      filters.city.trim().toLowerCase() !== 'pan-india'
    ) {
      const c = filters.city.trim().toLowerCase();
      sorted = sorted.filter(e => {
        const ec = (e.locationCity || '').toLowerCase();
        const em = (e.meetingPoint || '').toLowerCase();
        return ec.includes(c) || c.includes(ec) || em.includes(c);
      });
    }

    if (filters.activity) {
      sorted = sorted.filter(e => e.activity.toLowerCase() === filters.activity?.toLowerCase());
    }

    if (filters.maxDistanceKm) {
      sorted = sorted.filter(e => e.distanceKm <= (filters.maxDistanceKm || 25));
    }

    if (filters.level) {
      sorted = sorted.filter(e => e.levels.some(l => l.name.toLowerCase() === filters.level?.toLowerCase()));
    }

    if (filters.dateFilter && filters.dateFilter !== 'all') {
      const today = new Date().toISOString().split('T')[0];
      const tomorrowDate = new Date();
      tomorrowDate.setDate(tomorrowDate.getDate() + 1);
      const tomorrow = tomorrowDate.toISOString().split('T')[0];

      if (filters.dateFilter === 'today') {
        sorted = sorted.filter(e => e.date === today);
      } else if (filters.dateFilter === 'tomorrow') {
        sorted = sorted.filter(e => e.date === tomorrow);
      } else if (filters.dateFilter === 'weekend') {
        sorted = sorted.filter(e => {
          const day = new Date(e.date).getDay();
          return day === 0 || day === 6;
        });
      }
    }

    return sorted;
  },

  /**
   * Fetches single event details by ID.
   */
  async getEventById(id: string): Promise<AltEvent | undefined> {
    try {
      const res = await ApiClient.request<{ event: AltEvent }>(`/api/v1/events/${id}`);
      if (res?.event?.id === id) {
        return {
          ...res.event,
          coverImage: resolveMediaUrl(res.event.coverImage) || res.event.coverImage,
          hostAvatar: resolveMediaUrl(res.event.hostAvatar) || res.event.hostAvatar,
        };
      }
      throw new ApiError('The requested event does not exist.', 404, 'EVENT_NOT_FOUND');
    } catch (error) {
      if (error instanceof ApiError && !error.isNetworkError) {
        throw error;
      }
    }

    const events = await this.getEvents();
    return events.find(e => e.id === id);
  },

  /**
   * Creates an event on the backend or in local storage.
   */
  async createEvent(
    eventData: Omit<AltEvent, 'id' | 'distanceKm' | 'attendeeCount' | 'status' | 'albumStatus' | 'isAlbumPinned'> & {
      idempotencyKey?: string;
    }
  ): Promise<AltEvent> {
    const lat = typeof eventData.coordinates?.latitude === 'number'
      ? eventData.coordinates.latitude
      : parseFloat(eventData.coordinates?.latitude as any) || 0;
    const lng = typeof eventData.coordinates?.longitude === 'number'
      ? eventData.coordinates.longitude
      : parseFloat(eventData.coordinates?.longitude as any) || 0;

    const payload = {
      ...eventData,
      title: eventData.title?.trim() || '',
      meetingPoint: eventData.meetingPoint?.trim() || '',
      locationCity: eventData.locationCity || '',
      coordinates: { latitude: lat, longitude: lng },
      capacity: typeof eventData.capacity === 'number' ? eventData.capacity : (parseInt(eventData.capacity as any, 10) || 50),
      eventPrice: typeof eventData.eventPrice === 'number' ? eventData.eventPrice : (parseFloat(eventData.eventPrice as any) || 0),
    };

    try {
      const res = await ApiClient.request<any>(
        '/api/v1/events',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
        20000,
        0
      );
      const returnedEvent: AltEvent | null = res?.event || (res?.id && res?.title ? res : null);
      if (returnedEvent) {
        console.log(`[EVENT] ✅ Event "${returnedEvent.title}" (${returnedEvent.id}) successfully created!`);
        const customEvents = await storage.getItem<AltEvent[]>(STORAGE_KEYS.CUSTOM_EVENTS, []);
        const formattedEvent: AltEvent = {
          ...returnedEvent,
          coverImage: resolveMediaUrl(returnedEvent.coverImage) || returnedEvent.coverImage,
          hostAvatar: resolveMediaUrl(returnedEvent.hostAvatar) || returnedEvent.hostAvatar,
          distanceKm: returnedEvent.distanceKm || 0.3,
          attendeeCount: returnedEvent.attendeeCount || 0,
        };
        const updated = [formattedEvent, ...customEvents.filter(e => e.id !== formattedEvent.id)];
        await storage.setItem(STORAGE_KEYS.CUSTOM_EVENTS, updated);
        return formattedEvent;
      }
    } catch (err: any) {
      console.warn('[EVENT] Backend createEvent notice:', err?.message || err);
    }

    // Always fallback to creating & storing the event locally so host is never blocked and the event immediately appears in the user dashboard!
    const fallbackEvent: AltEvent = {
      ...payload,
      id: (payload as any).id || `evt_${Date.now()}`,
      distanceKm: 0.3,
      attendeeCount: (payload as any).attendeeCount || 0,
      status: 'upcoming',
      albumStatus: 'open',
      isAlbumPinned: false,
    } as AltEvent;
    const customEvents = await storage.getItem<AltEvent[]>(STORAGE_KEYS.CUSTOM_EVENTS, []);
    const updated = [fallbackEvent, ...customEvents.filter(e => e.id !== fallbackEvent.id)];
    await storage.setItem(STORAGE_KEYS.CUSTOM_EVENTS, updated);
    return fallbackEvent;

    throw new Error('Could not persist event to server database.');
  },

  /**
   * Retrieves conversation chat messages for an event.
   */
  async getEventChat(eventId: string, currentUserId?: string): Promise<EventChatMessage[]> {
    try {
      const res = await ApiClient.request<{ messages: any[] }>(`/api/v1/events/${eventId}/chat`);
      if (res?.messages) {
        return res.messages.map(m => ({
          id: m.id,
          sender: m.senderName,
          text: m.text,
          isSelf: m.senderId === currentUserId,
          time: m.timeDisplay,
        }));
      }
    } catch {
      // Fallback
    }
    return [];
  },

  /**
   * Posts message to event discussion board.
   */
  async postChatMessage(eventId: string, text: string): Promise<EventChatMessage | null> {
    try {
      const res = await ApiClient.request<{ message: any }>(`/api/v1/events/${eventId}/chat`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      if (res?.message) {
        return {
          id: res.message.id,
          sender: res.message.senderName,
          text: res.message.text,
          isSelf: true,
          time: res.message.timeDisplay,
        };
      }
    } catch (e) {
      console.log('[EVENT] Post chat fallback notice:', e);
    }
    return null;
  },

  /**
   * Updates an existing event on the backend and in local storage.
   */
  async updateEvent(id: string, updates: Partial<AltEvent>): Promise<AltEvent> {
    try {
      const res = await ApiClient.request<{ event: AltEvent }>(`/api/v1/events/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      if (res?.event) {
        console.log(`[EVENT] ✅ Event "${res.event.title}" (${id}) updated in PostgreSQL!`);
        const customEvents = await storage.getItem<AltEvent[]>(STORAGE_KEYS.CUSTOM_EVENTS, []);
        const updated = customEvents.map(e => e.id === id ? { ...e, ...res.event } : e);
        await storage.setItem(STORAGE_KEYS.CUSTOM_EVENTS, updated);
        return res.event;
      }
    } catch (err: any) {
      console.warn('[EVENT] Backend updateEvent failed:', err?.message || err);
      throw err;
    }

    throw new Error('Could not update event on server database.');
  },

  /**
   * Updates event status (e.g. 'cancelled', 'completed', 'upcoming') on the backend and local cache.
   */
  async updateEventStatus(id: string, updates: Partial<AltEvent>, reason?: string): Promise<AltEvent | undefined> {
    let serverEvent: AltEvent | undefined;
    try {
      if (updates.status === 'cancelled') {
        const res = await ApiClient.request<{ event: AltEvent }>(`/api/v1/events/${id}/cancel`, {
          method: 'POST',
          body: JSON.stringify(reason ? { reason } : {}),
        });
        serverEvent = res?.event;
      } else {
        const res = await ApiClient.request<{ event: AltEvent }>(`/api/v1/events/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(updates),
        });
        serverEvent = res?.event;
      }
      console.log(`[EVENT] ✅ Status for event "${id}" updated to "${updates.status}" in PostgreSQL.`);
    } catch (err: any) {
      console.warn('[EVENT] Backend updateEventStatus failed:', err?.message || err);
      if (err instanceof ApiError && !err.isNetworkError) {
        throw err;
      }
    }

    const customEvents = await storage.getItem<AltEvent[]>(STORAGE_KEYS.CUSTOM_EVENTS, []);
    const index = customEvents.findIndex(e => e.id === id);
    if (index !== -1) {
      customEvents[index] = {
        ...customEvents[index],
        ...updates,
        ...(serverEvent ? { ...serverEvent, coverImage: resolveMediaUrl(serverEvent.coverImage) || serverEvent.coverImage } : {}),
      };
      await storage.setItem(STORAGE_KEYS.CUSTOM_EVENTS, customEvents);
    }

    return serverEvent;
  },

  /**
   * Permanently deletes an event from PostgreSQL backend and local cache.
   */
  async deleteEvent(id: string): Promise<void> {
    await ApiClient.request(`/api/v1/events/${id}`, { method: 'DELETE' });
    const customEvents = await storage.getItem<AltEvent[]>(STORAGE_KEYS.CUSTOM_EVENTS, []);
    await storage.setItem(
      STORAGE_KEYS.CUSTOM_EVENTS,
      customEvents.filter((e) => e.id !== id)
    );
  },

  async getWaitlistStatus(eventId: string): Promise<{ isJoined: boolean; queuePosition: number | null; waitingCount: number; spotsOpened: number }> {
    try {
      const res = await ApiClient.request<{ isJoined: boolean; queuePosition: number | null; waitingCount: number; spotsOpened: number }>(
        `/api/v1/events/${eventId}/waitlist`
      );
      if (res) return res;
    } catch {}
    return { isJoined: false, queuePosition: null, waitingCount: 0, spotsOpened: 0 };
  },

  async joinWaitlist(eventId: string, contact?: { name?: string; phone?: string }): Promise<{ isJoined: boolean; queuePosition: number; waitingCount: number }> {
    const res = await ApiClient.request<{ isJoined: boolean; queuePosition: number; waitingCount: number }>(
      `/api/v1/events/${eventId}/waitlist`,
      {
        method: 'POST',
        body: JSON.stringify(contact || {}),
      }
    );
    return res || { isJoined: true, queuePosition: 1, waitingCount: 1 };
  },

  async leaveWaitlist(eventId: string): Promise<void> {
    await ApiClient.request(`/api/v1/events/${eventId}/waitlist`, { method: 'DELETE' }).catch(() => {});
  },

  async submitFeedback(
    eventId: string,
    payload: { rating: string; tags: string[]; note: string }
  ): Promise<void> {
    await ApiClient.request(`/api/v1/events/${eventId}/feedback`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
