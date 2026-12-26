import { Shoe, ShoeRunLog } from '../types';
import { storage, STORAGE_KEYS } from './storage';
import { ApiClient, resolveMediaUrl } from './apiClient';

const normalizeShoeMedia = (shoe: Shoe): Shoe => ({
  ...shoe,
  photoUrl: resolveMediaUrl(shoe.photoUrl) || shoe.photoUrl,
});

export const shoeService = {
  /**
   * Retrieves all shoes from backend or local storage cache.
   */
  async getShoes(): Promise<Shoe[]> {
    try {
      const token = await ApiClient.getAccessToken();
      if (token) {
        const res = await ApiClient.request<{ shoes: Shoe[] }>('/api/v1/shoes');
        if (Array.isArray(res?.shoes)) {
          const normalized = res.shoes.map(normalizeShoeMedia);
          await storage.setItem(STORAGE_KEYS.SHOES, normalized);
          return normalized;
        }
      }
    } catch {
      // Offline fallback
    }

    const cached = await storage.getItem<Shoe[]>(STORAGE_KEYS.SHOES, []);
    return (cached || []).map(normalizeShoeMedia);
  },

  async getCurrentShoe(): Promise<Shoe | undefined> {
    const shoes = await this.getShoes();
    return shoes.find(s => s.isCurrent) || shoes[0];
  },

  /**
   * Adds new shoe pair to athlete locker.
   */
  async addShoe(data: Omit<Shoe, 'id' | 'isCurrent' | 'runs'> & { isCurrent?: boolean }): Promise<Shoe> {
    try {
      const res = await ApiClient.request<{ shoe: Shoe }>('/api/v1/shoes', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      if (res?.shoe) {
        const savedShoe = normalizeShoeMedia(res.shoe);
        const shoes = await storage.getItem<Shoe[]>(STORAGE_KEYS.SHOES, []);
        const updated = [savedShoe, ...(shoes || []).filter((s) => s.id !== savedShoe.id)];
        await storage.setItem(STORAGE_KEYS.SHOES, updated);
        return savedShoe;
      }
    } catch (e) {
      console.log('[SHOES] Backend shoe creation notice, using local cache:', e);
    }

    // Local fallback
    const shoes = await this.getShoes();
    const shouldBeCurrent = data.isCurrent ?? (shoes.length === 0);
    const newShoe: Shoe = {
      ...data,
      id: `shoe_${Date.now()}`,
      isCurrent: shouldBeCurrent,
      runs: [],
    };

    let updated = [newShoe, ...shoes];
    if (shouldBeCurrent) {
      updated = updated.map(s => (s.id === newShoe.id ? s : { ...s, isCurrent: false }));
    }
    await storage.setItem(STORAGE_KEYS.SHOES, updated);
    return newShoe;
  },

  /**
   * Sets primary running pair.
   */
  async setCurrentShoe(shoeId: string): Promise<void> {
    try {
      await ApiClient.request(`/api/v1/shoes/${shoeId}/current`, { method: 'PUT' });
    } catch (e) {
      console.log('[SHOES] Backend set current shoe notice, using local cache:', e);
    }

    const shoes = await this.getShoes();
    const updated = shoes.map(s => ({
      ...s,
      isCurrent: s.id === shoeId,
    }));
    await storage.setItem(STORAGE_KEYS.SHOES, updated);
  },

  /**
   * Logs mileage on shoe and updates odometer.
   */
  async logRun(shoeId: string, run: Omit<ShoeRunLog, 'id'>): Promise<Shoe | undefined> {
    try {
      const res = await ApiClient.request<{ shoe: Shoe }>(`/api/v1/shoes/${shoeId}/runs`, {
        method: 'POST',
        body: JSON.stringify(run),
      });
      if (res?.shoe) {
        const shoes = await this.getShoes();
        const updated = shoes.map(s => (s.id === shoeId ? res.shoe : s));
        await storage.setItem(STORAGE_KEYS.SHOES, updated);
        return res.shoe;
      }
    } catch (e) {
      console.log('[SHOES] Backend log run notice, using local cache:', e);
    }

    // Local fallback
    const shoes = await this.getShoes();
    const index = shoes.findIndex(s => s.id === shoeId);
    if (index === -1) return undefined;

    const distanceKmToAdd = run.unit === 'Miles' ? run.distance * 1.60934 : run.distance;
    const newRun: ShoeRunLog = {
      ...run,
      id: `run_${Date.now()}`,
    };

    const updatedShoe: Shoe = {
      ...shoes[index],
      distanceKm: Math.round((shoes[index].distanceKm + distanceKmToAdd) * 10) / 10,
      runs: [newRun, ...(shoes[index].runs || [])],
    };

    shoes[index] = updatedShoe;
    await storage.setItem(STORAGE_KEYS.SHOES, shoes);
    return updatedShoe;
  },

  /**
   * Deletes shoe from locker.
   */
  async deleteShoe(shoeId: string): Promise<void> {
    try {
      await ApiClient.request(`/api/v1/shoes/${shoeId}`, { method: 'DELETE' });
    } catch (e) {
      console.log('[SHOES] Backend delete shoe notice, using local cache:', e);
    }

    const shoes = await this.getShoes();
    let updated = shoes.filter(s => s.id !== shoeId);
    if (updated.length > 0 && !updated.some(s => s.isCurrent)) {
      updated[0].isCurrent = true;
    }
    await storage.setItem(STORAGE_KEYS.SHOES, updated);
  },

  async setReminder(shoeId: string, remindAtKm: number): Promise<void> {
    try {
      await ApiClient.request(`/api/v1/shoes/${shoeId}/reminder`, {
        method: 'PATCH',
        body: JSON.stringify({ remindAtKm }),
      });
    } catch (e) {
      console.log('[SHOES] Backend set reminder notice, using local cache:', e);
    }

    const shoes = await this.getShoes();
    const updated = shoes.map((s) => (s.id === shoeId ? { ...s, remindAtKm } : s));
    await storage.setItem(STORAGE_KEYS.SHOES, updated);
  },

  async updateShoe(
    shoeId: string,
    updates: Partial<Pick<Shoe, 'brand' | 'model' | 'nickname' | 'distanceKm' | 'wearThresholdKm' | 'remindAtKm' | 'photoUrl'>>
  ): Promise<Shoe | undefined> {
    try {
      const res = await ApiClient.request<{ shoe: Shoe }>(`/api/v1/shoes/${shoeId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      if (res?.shoe) {
        const updatedShoe = normalizeShoeMedia(res.shoe);
        const shoes = await storage.getItem<Shoe[]>(STORAGE_KEYS.SHOES, []);
        const updated = (shoes || []).map((s) => (s.id === shoeId ? updatedShoe : s));
        await storage.setItem(STORAGE_KEYS.SHOES, updated);
        return updatedShoe;
      }
    } catch (e) {
      console.log('[SHOES] Backend update shoe notice, using local cache:', e);
    }

    const shoes = await this.getShoes();
    const updated = shoes.map((s) => (s.id === shoeId ? { ...s, ...updates } : s));
    await storage.setItem(STORAGE_KEYS.SHOES, updated);
    return updated.find((s) => s.id === shoeId);
  },

  async updateShoePhoto(shoeId: string, photoUrl: string): Promise<Shoe | undefined> {
    try {
      const res = await ApiClient.request<{ shoe: Shoe }>(`/api/v1/shoes/${shoeId}/photo`, {
        method: 'PATCH',
        body: JSON.stringify({ photoUrl }),
      });
      if (res?.shoe) {
        const updatedShoe = normalizeShoeMedia(res.shoe);
        const shoes = await storage.getItem<Shoe[]>(STORAGE_KEYS.SHOES, []);
        const updated = (shoes || []).map((s) => (s.id === shoeId ? updatedShoe : s));
        await storage.setItem(STORAGE_KEYS.SHOES, updated);
        return updatedShoe;
      }
    } catch (e) {
      console.log('[SHOES] Backend update photo notice, using local cache:', e);
    }

    const shoes = await this.getShoes();
    const updated = shoes.map((s) => (s.id === shoeId ? { ...s, photoUrl } : s));
    await storage.setItem(STORAGE_KEYS.SHOES, updated);
    return updated.find((s) => s.id === shoeId);
  },
};
