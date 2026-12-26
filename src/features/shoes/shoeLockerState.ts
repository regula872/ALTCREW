import { Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { shoeService } from '../../services/shoeService';
import { notificationService } from '../../services/notificationService';
import { Shoe } from '../../types';

export interface ShoePairItem {
  id: string;
  name: string;
  usageLabel: string;
  currentKm: number;
  limitKm: number;
  remindAtKm?: number;
  photoUrl?: string;
  todayPhotoUrl?: string;
  isRetired?: boolean;
}

type Listener = () => void;

let shoes: ShoePairItem[] = [];
let selectedShoeId: string = '';
let pendingPhotoUrl: string | undefined;
const listeners = new Set<Listener>();
const pendingSaveIds = new Set<string>();

const emitChange = () => {
  listeners.forEach((fn) => fn());
};

const toPairItem = (s: Shoe, fallbackPhotoUrl?: string): ShoePairItem => ({
  id: s.id,
  name: s.nickname || `${s.brand} ${s.model}`.trim() || 'Running pair',
  usageLabel: s.brand && s.brand !== 'Running Shoe' ? s.brand : 'Active running pair',
  currentKm: Number(s.distanceKm) || 0,
  limitKm: Number(s.wearThresholdKm) || 600,
  remindAtKm: s.remindAtKm ?? Math.max(100, (Number(s.wearThresholdKm) || 600) - 50),
  photoUrl: s.photoUrl || fallbackPhotoUrl,
  todayPhotoUrl: s.todayPhotoUrl,
  isRetired: Boolean(s.isRetired),
});

const toDataUrlFromAsset = async (asset: ImagePicker.ImagePickerAsset): Promise<string | null> => {
  if (asset.base64) {
    return `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`;
  }
  if (!asset.uri) return null;
  if (asset.uri.startsWith('data:')) return asset.uri;

  try {
    const res = await fetch(asset.uri);
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

export const pickShoePhoto = async (source: 'camera' | 'library'): Promise<string | null> => {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      if (source === 'camera') {
        input.setAttribute('capture', 'environment');
      }
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          resolve(typeof reader.result === 'string' ? reader.result : null);
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      };
      input.click();
    });
  }

  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Camera permission needed',
        'Allow camera access so you can take a photo of your running shoes.'
      );
      return null;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.65,
      base64: true,
    });
    if (result.canceled || !result.assets?.[0]) return null;
    return toDataUrlFromAsset(result.assets[0]);
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      'Photo permission needed',
      'Allow photo library access to pick a photo of your running shoes.'
    );
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.65,
    base64: true,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  return toDataUrlFromAsset(result.assets[0]);
};

export const promptShoePhotoSource = (onSelected: (photoUrl: string) => void) => {
  if (Platform.OS === 'web') {
    pickShoePhoto('library').then((dataUrl) => {
      if (dataUrl) onSelected(dataUrl);
    });
    return;
  }

  Alert.alert('Shoe photo', 'Snap a fresh photo or choose one from your gallery.', [
    {
      text: 'Take photo',
      onPress: () => {
        pickShoePhoto('camera').then((dataUrl) => {
          if (dataUrl) onSelected(dataUrl);
        });
      },
    },
    {
      text: 'Choose from gallery',
      onPress: () => {
        pickShoePhoto('library').then((dataUrl) => {
          if (dataUrl) onSelected(dataUrl);
        });
      },
    },
    { text: 'Cancel', style: 'cancel' },
  ]);
};

export const shoeLockerStore = {
  getShoes(): ShoePairItem[] {
    return shoes;
  },
  getSelectedShoe(): ShoePairItem | undefined {
    return shoes.find((s) => s.id === selectedShoeId) || shoes[0];
  },
  setSelectedShoeId(id: string) {
    selectedShoeId = id;
    shoeService.setCurrentShoe(id).catch(() => { });
    emitChange();
  },
  setPendingPhotoUrl(url?: string) {
    pendingPhotoUrl = url;
  },
  consumePendingPhotoUrl(): string | undefined {
    const val = pendingPhotoUrl;
    pendingPhotoUrl = undefined;
    return val;
  },
  async hydrate(): Promise<void> {
    try {
      const serverShoes = await shoeService.getShoes();
      if (Array.isArray(serverShoes)) {
        const prevPhotoById = new Map(shoes.map((p) => [p.id, p.photoUrl]));
        shoes = serverShoes.map((s) => toPairItem(s, prevPhotoById.get(s.id)));
        const serverIds = new Set(serverShoes.map((s) => s.id));
        const pendingLocal = shoes.filter(
          (p) => !serverIds.has(p.id) && pendingSaveIds.has(p.id)
        );
        const seenIds = new Set<string>();
        const merged = [
          ...serverShoes.map((s) => toPairItem(s, prevPhotoById.get(s.id))),
          ...pendingLocal,
        ].filter((item) => {
          if (seenIds.has(item.id)) return false;
          seenIds.add(item.id);
          return true;
        });
        shoes = merged;
        if (shoes.length > 0 && !shoes.some((s) => s.id === selectedShoeId)) {
          selectedShoeId = (serverShoes.find((s) => s.isCurrent) || serverShoes[0]).id;
        }
        emitChange();
      }
    } catch {
      // Keep current in-memory list when offline
    }
  },
  addPair(data: {
    nickname: string;
    startingKm: number;
    warnAtKm: number;
    usageLabel: string;
    photoUrl?: string;
  }) {
    const tempId = `temp_shoe_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const cleanName = data.nickname.trim() || 'New running pair';
    const safeLimit = Math.max(1, Number(data.warnAtKm) || 600);
    const safeKm = Math.max(0, Number(data.startingKm) || 0);
    const newPair: ShoePairItem = {
      id: tempId,
      name: cleanName,
      usageLabel: data.usageLabel || 'Active running pair',
      currentKm: safeKm,
      limitKm: safeLimit,
      remindAtKm: Math.max(0, safeLimit - 50),
      photoUrl: data.photoUrl,
    };

    shoes = [...shoes, newPair];
    selectedShoeId = tempId;
    pendingSaveIds.add(tempId);
    emitChange();

    shoeService
      .addShoe({
        brand: data.usageLabel || 'Running Shoe',
        model: cleanName,
        nickname: cleanName,
        distanceKm: safeKm,
        wearThresholdKm: safeLimit,
        photoUrl: data.photoUrl,
      })
      .then((saved) => {
        pendingSaveIds.delete(tempId);
        if (saved?.id) {
          const nextItem = toPairItem(saved, data.photoUrl);
          const seenIds = new Set<string>();
          shoes = shoes
            .map((s) => (s.id === tempId ? nextItem : s))
            .filter((item) => {
              if (seenIds.has(item.id)) return false;
              seenIds.add(item.id);
              return true;
            });
          if (selectedShoeId === tempId) selectedShoeId = saved.id;
          emitChange();
        }
      })
      .catch((err: any) => {
        pendingSaveIds.delete(tempId);
        shoes = shoes.filter((s) => s.id !== tempId);
        if (selectedShoeId === tempId) {
          selectedShoeId = shoes[0]?.id || '';
        }
        emitChange();
        Alert.alert(
          'Could not save pair',
          err?.message || 'Please check your connection and try again.'
        );
      });
  },
  updatePair(
    shoeId: string,
    data: {
      nickname: string;
      currentKm: number;
      warnAtKm: number;
      usageLabel: string;
      photoUrl?: string;
    }
  ) {
    if (!shoeId) return;
    const cleanName = data.nickname.trim() || 'Running pair';
    const nextKm = Math.max(0, Math.round((Number(data.currentKm) || 0) * 10) / 10);
    const nextLimit = Math.max(1, Number(data.warnAtKm) || 600);
    const nextRemind = Math.max(0, nextLimit - 50);

    shoes = shoes.map((s) =>
      s.id === shoeId
        ? {
          ...s,
          name: cleanName,
          usageLabel: data.usageLabel || s.usageLabel,
          currentKm: nextKm,
          limitKm: nextLimit,
          remindAtKm: nextRemind,
          photoUrl: data.photoUrl,
        }
        : s
    );
    emitChange();

    shoeService
      .updateShoe(shoeId, {
        nickname: cleanName,
        model: cleanName,
        brand: data.usageLabel || 'Running Shoe',
        distanceKm: nextKm,
        wearThresholdKm: nextLimit,
        remindAtKm: nextRemind,
        photoUrl: data.photoUrl ?? '',
      })
      .then((updated) => {
        if (updated?.id) {
          shoes = shoes.map((s) =>
            s.id === updated.id ? toPairItem(updated, data.photoUrl) : s
          );
          emitChange();
        }
      })
      .catch(() => { });
  },
  updatePhoto(shoeId: string, photoUrl: string) {
    if (!shoeId || !photoUrl) return;
    shoes = shoes.map((s) => (s.id === shoeId ? { ...s, photoUrl } : s));
    emitChange();
    shoeService
      .updateShoePhoto(shoeId, photoUrl)
      .then((updated) => {
        if (updated?.id) {
          shoes = shoes.map((s) => (s.id === updated.id ? toPairItem(updated, photoUrl) : s));
          emitChange();
        }
      })
      .catch(() => { });
  },
  addKm(shoeId: string, km: number) {
    if (!shoeId) return;
    const safeKm = Math.max(0, km);
    const prevShoe = shoes.find((s) => s.id === shoeId);
    const nextKm = prevShoe ? Math.round((prevShoe.currentKm + safeKm) * 10) / 10 : safeKm;
    shoes = shoes.map((s) =>
      s.id === shoeId ? { ...s, currentKm: nextKm } : s
    );
    emitChange();

    if (prevShoe && safeKm > 0) {
      const warnAt = prevShoe.remindAtKm ?? prevShoe.limitKm;
      if (prevShoe.currentKm < prevShoe.limitKm && nextKm >= prevShoe.limitKm) {
        const title = `Time to replace ${prevShoe.name}`;
        const msg = `Your pair reached ${nextKm} km (limit: ${prevShoe.limitKm} km). Consider switching to a fresh pair.`;
        Alert.alert(title, msg);
        notificationService
          .addNotification({
            title,
            subtitle: 'Shoe locker',
            message: msg,
            category: 'community',
            actionScreen: '74_shoe_health',
          })
          .catch(() => {});
      } else if (prevShoe.currentKm < warnAt && nextKm >= warnAt) {
        const title = `Shoe reminder: ${prevShoe.name}`;
        const msg = `Your pair hit ${nextKm} km (reminder set at ${warnAt} km).`;
        Alert.alert(title, msg);
        notificationService
          .addNotification({
            title,
            subtitle: 'Shoe locker',
            message: msg,
            category: 'community',
            actionScreen: '74_shoe_health',
          })
          .catch(() => {});
      }
    }

    if (safeKm > 0) {
      shoeService
        .logRun(shoeId, {
          date: new Date().toISOString().split('T')[0],
          distance: safeKm,
          unit: 'KM',
          notes: 'Session mileage',
        })
        .catch(() => {
          if (prevShoe) {
            shoes = shoes.map((s) => (s.id === shoeId ? prevShoe : s));
            emitChange();
          }
        });
    }
  },
  setReminder(shoeId: string, km: number) {
    shoes = shoes.map((s) => (s.id === shoeId ? { ...s, remindAtKm: km } : s));
    emitChange();
    shoeService.setReminder(shoeId, km).catch(() => { });
  },
  updateTodayPhoto(shoeId: string, todayPhotoUrl: string) {
    if (!shoeId || !todayPhotoUrl) return;
    shoes = shoes.map((s) => (s.id === shoeId ? { ...s, todayPhotoUrl } : s));
    emitChange();
    shoeService
      .updateShoe(shoeId, { todayPhotoUrl } as any)
      .then((updated) => {
        if (updated?.id) {
          shoes = shoes.map((s) => (s.id === updated.id ? { ...toPairItem(updated, s.photoUrl), todayPhotoUrl: updated.todayPhotoUrl || todayPhotoUrl } : s));
          emitChange();
        }
      })
      .catch(() => {});
  },
  archiveShoe(shoeId: string) {
    if (!shoeId) return;
    shoes = shoes.map((s) => (s.id === shoeId ? { ...s, isRetired: true } : s));
    emitChange();
    shoeService
      .updateShoe(shoeId, { isRetired: true } as any)
      .catch(() => {});
  },
  retireShoe(shoeId: string) {
    shoes = shoes.filter((s) => s.id !== shoeId);
    selectedShoeId = shoes.length > 0 ? shoes[0].id : '';
    emitChange();
    shoeService.deleteShoe(shoeId).catch(() => { });
  },
  reset() {
    shoes = [];
    selectedShoeId = '';
    emitChange();
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
