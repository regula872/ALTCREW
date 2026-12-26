import { AlbumPhoto } from '../types';
import { storage, STORAGE_KEYS } from './storage';
import { ApiClient, resolveMediaUrl } from './apiClient';

export const INITIAL_ALBUM_PHOTOS: AlbumPhoto[] = [];

const PHOTO_RETENTION_MS = 24 * 60 * 60 * 1000;

const isPhotoActive = (p: AlbumPhoto, nowMs = Date.now()): boolean => {
  const expMs = p.expiresAt
    ? new Date(p.expiresAt).getTime()
    : p.timestamp
    ? new Date(p.timestamp).getTime() + PHOTO_RETENTION_MS
    : NaN;
  return Number.isNaN(expMs) ? true : expMs > nowMs;
};

export const albumService = {
  /**
   * Retrieves photos and vault countdown status for an event.
   */
  async getPhotos(eventId: string): Promise<AlbumPhoto[]> {
    const nowMs = Date.now();
    try {
      const res = await ApiClient.request<{ data?: { photos: AlbumPhoto[] }; photos?: AlbumPhoto[] }>(
        `/api/v1/albums/${eventId}`
      );
      const fetchedPhotos = res?.data?.photos ?? res?.photos;
      if (Array.isArray(fetchedPhotos)) {
        return fetchedPhotos
          .filter((p) => isPhotoActive(p, nowMs))
          .map((p) => ({
            ...p,
            uri: resolveMediaUrl(p.uri) || p.uri,
            expiresAt:
              p.expiresAt ||
              new Date((p.timestamp ? new Date(p.timestamp).getTime() : nowMs) + PHOTO_RETENTION_MS).toISOString(),
          }));
      }
    } catch {
      // Offline fallback
    }

    const stored = await storage.getItem<AlbumPhoto[]>(STORAGE_KEYS.ALBUM_PHOTOS, []);
    const activeAll = stored.filter((p) => isPhotoActive(p, nowMs));
    if (activeAll.length !== stored.length) {
      await storage.setItem(STORAGE_KEYS.ALBUM_PHOTOS, activeAll);
    }
    return activeAll.filter((p) => p.eventId === eventId);
  },

  /**
   * Uploads photos to the 24-hour Flash Album vault (up to 25 per batch).
   */
  async uploadBatch(
    eventId: string,
    uploaderId: string,
    uploaderName: string,
    uris: string[]
  ): Promise<{ uploaded: AlbumPhoto[]; rejectedCount: number }> {
    const MAX_BATCH = 25;
    const CHUNK_SIZE = 5;
    const allowedUris = uris.slice(0, MAX_BATCH);
    const rejectedCount = Math.max(0, uris.length - MAX_BATCH);

    const uploadedAll: AlbumPhoto[] = [];
    let backendSucceeded = false;

    try {
      for (let i = 0; i < allowedUris.length; i += CHUNK_SIZE) {
        const chunk = allowedUris.slice(i, i + CHUNK_SIZE);
        const res = await ApiClient.request<{ data?: { uploaded: AlbumPhoto[] }; uploaded?: AlbumPhoto[] }>(
          `/api/v1/albums/${eventId}/upload`,
          {
            method: 'POST',
            body: JSON.stringify({
              uris: chunk,
              uploaderId,
              uploaderName,
            }),
          },
          30000
        );

        const uploadedChunk = (res?.data?.uploaded || res?.uploaded)?.map((p) => ({
          ...p,
          uri: resolveMediaUrl(p.uri) || p.uri,
        }));
        if (uploadedChunk && uploadedChunk.length > 0) {
          backendSucceeded = true;
          uploadedAll.push(...uploadedChunk);
        }
      }

      if (backendSucceeded && uploadedAll.length > 0) {
        const all = await storage.getItem<AlbumPhoto[]>(STORAGE_KEYS.ALBUM_PHOTOS, INITIAL_ALBUM_PHOTOS);
        const existingIds = new Set(all.map((p) => p.id));
        const updated = [...uploadedAll.filter((p) => !existingIds.has(p.id)), ...all];
        await storage.setItem(STORAGE_KEYS.ALBUM_PHOTOS, updated);
        return { uploaded: uploadedAll, rejectedCount };
      }
    } catch (e) {
      console.error('[ALBUM] Backend album upload failed:', e);
      throw e;
    }

    // Local fallback
    const nowMs = Date.now();
    const newPhotos: AlbumPhoto[] = allowedUris.map((uri, index) => ({
      id: `photo_${nowMs}_${index}`,
      eventId,
      uploaderId,
      uploaderName,
      uri,
      timestamp: new Date(nowMs).toISOString(),
      expiresAt: new Date(nowMs + PHOTO_RETENTION_MS).toISOString(),
      uploadStatus: 'completed',
    }));

    const all = await storage.getItem<AlbumPhoto[]>(STORAGE_KEYS.ALBUM_PHOTOS, INITIAL_ALBUM_PHOTOS);
    const updated = [...newPhotos, ...all];
    await storage.setItem(STORAGE_KEYS.ALBUM_PHOTOS, updated);

    return { uploaded: newPhotos, rejectedCount };
  },

  /**
   * Deletes photo (uploader or organiser moderation).
   */
  async deletePhoto(photoId: string, eventId: string = ''): Promise<boolean> {
    try {
      await ApiClient.request(`/api/v1/albums/${eventId}/photos/${photoId}`, {
        method: 'DELETE',
      });
    } catch (e) {
      console.log('[ALBUM] Backend photo delete notice, using local cache:', e);
    }

    const all = await storage.getItem<AlbumPhoto[]>(STORAGE_KEYS.ALBUM_PHOTOS, INITIAL_ALBUM_PHOTOS);
    const filtered = all.filter(p => p.id !== photoId);
    await storage.setItem(STORAGE_KEYS.ALBUM_PHOTOS, filtered);
    return true;
  },

  async getRemovalRequests(eventId: string): Promise<Array<{
    id: string;
    photoId: string;
    photoUri: string;
    reason: string;
    addedBy: string;
    addedAtLabel: string;
  }>> {
    try {
      const res = await ApiClient.request<{ requests: any[] }>(`/api/v1/albums/${eventId}/removals`);
      if (Array.isArray(res?.requests)) {
        return res.requests.map((r) => ({
          ...r,
          photoUri: resolveMediaUrl(r.photoUri) || r.photoUri || '',
        }));
      }
    } catch {}
    return [];
  },

  async requestPhotoRemoval(
    eventId: string,
    photoId: string,
    payload: { reason: string; note?: string; addedBy?: string; addedAtLabel?: string; photoUri?: string }
  ): Promise<any> {
    const res = await ApiClient.request<{ request: any }>(
      `/api/v1/albums/${eventId}/photos/${photoId || 'photo_unknown'}/removal-request`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res?.request;
  },

  async resolveRemovalRequest(eventId: string, requestId: string, action: 'remove' | 'keep'): Promise<void> {
    await ApiClient.request(`/api/v1/albums/${eventId}/removals/${requestId}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
  },
};
