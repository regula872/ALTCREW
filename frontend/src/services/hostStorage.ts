import { storage } from './storage';
import { ApiClient } from './apiClient';

export interface HostMembershipData {
  name: string;
  price: number;
  perks: string[];
  hasPublished: boolean;
}

export type HostPaymentStatus = 'not_setup' | 'checking' | 'verified' | 'mismatch';

export interface HostBankDetails {
  pan?: string;
  accountNumber?: string;
  ifsc?: string;
  accountHolderName?: string;
  bankName?: string;
}

export interface HostProfileData {
  phone: string;
  name: string;
  photoUri?: string | null;
  instagram?: string;
  crewName: string;
  crewSlug: string;
  activities: string[];
  hasCreatedHostEvent: boolean;
  activeEventId?: string | null;
  hasSetupPayments: boolean;
  paymentStatus?: HostPaymentStatus;
  bankDetails?: HostBankDetails;
  membership?: HostMembershipData;
  isHostOnboarded: boolean;
  updatedAt: string;
}

const CURRENT_HOST_KEY = '@altcrew_current_host_profile';

const getPhoneKey = (phone: string): string => {
  const digits = phone.replace(/\D/g, '').slice(-10);
  return `@altcrew_host_profile_${digits}`;
};

export const hostStorage = {
  /**
   * Saves or merges host profile details into persistent storage.
   */
  async saveHostProfile(phone: string, updates: Partial<HostProfileData>): Promise<HostProfileData> {
    const cleanPhone = phone ? phone.replace(/\D/g, '').slice(-10) : '';
    const existing = await this.getHostProfile(cleanPhone);

    const merged: HostProfileData = {
      phone: cleanPhone || existing?.phone || '',
      name: updates.name !== undefined ? updates.name : (existing?.name || ''),
      photoUri: updates.photoUri !== undefined ? updates.photoUri : (existing?.photoUri || null),
      instagram: updates.instagram !== undefined ? updates.instagram : (existing?.instagram || ''),
      crewName: updates.crewName !== undefined ? updates.crewName : (existing?.crewName || ''),
      crewSlug: updates.crewSlug !== undefined ? updates.crewSlug : (existing?.crewSlug || ''),
      activities: updates.activities !== undefined ? updates.activities : (existing?.activities || []),
      hasCreatedHostEvent: updates.hasCreatedHostEvent !== undefined ? updates.hasCreatedHostEvent : (existing?.hasCreatedHostEvent || false),
      activeEventId: updates.activeEventId !== undefined ? updates.activeEventId : (existing?.activeEventId || null),
      hasSetupPayments: updates.hasSetupPayments !== undefined ? updates.hasSetupPayments : (existing?.hasSetupPayments || false),
      paymentStatus: updates.paymentStatus !== undefined ? updates.paymentStatus : (existing?.paymentStatus || (existing?.hasSetupPayments ? 'verified' : 'not_setup')),
      bankDetails: updates.bankDetails !== undefined ? updates.bankDetails : existing?.bankDetails,
      membership: updates.membership !== undefined ? updates.membership : existing?.membership,
      isHostOnboarded: updates.isHostOnboarded !== undefined
        ? updates.isHostOnboarded
        : Boolean(
            existing?.isHostOnboarded ||
            updates.hasCreatedHostEvent ||
            updates.crewName
          ),
      updatedAt: new Date().toISOString(),
    };

    if (cleanPhone) {
      await storage.setItem(getPhoneKey(cleanPhone), merged);
    }
    await storage.setItem(CURRENT_HOST_KEY, merged);
    return merged;
  },

  /**
   * Retrieves saved host profile for a specific phone number or current host session.
   * When a phone number is provided, NEVER falls back to another user's cached session.
   */
  async getHostProfile(phone?: string): Promise<HostProfileData | null> {
    if (phone) {
      const cleanPhone = phone.replace(/\D/g, '').slice(-10);
      if (!cleanPhone) return null;
      return await storage.getItem<HostProfileData | null>(getPhoneKey(cleanPhone), null);
    }
    return await storage.getItem<HostProfileData | null>(CURRENT_HOST_KEY, null);
  },

  /**
   * Checks if a phone number or current session already has onboarded host details.
   */
  async hasCompletedHostOnboarding(phone?: string): Promise<boolean> {
    const profile = await this.getHostProfile(phone);
    if (!profile) return false;
    return Boolean(
      profile.isHostOnboarded ||
      profile.hasCreatedHostEvent ||
      (profile.name && profile.name.trim().length > 0 && profile.name.toLowerCase() !== 'host') ||
      (profile.crewName && profile.crewName !== 'YOUR CREW')
    );
  },

  /**
   * Clears saved host profile for current session.
   */
  async clearHostProfile(phone?: string): Promise<void> {
    if (phone) {
      const cleanPhone = phone.replace(/\D/g, '').slice(-10);
      if (cleanPhone) {
        await storage.removeItem(getPhoneKey(cleanPhone));
      }
    }
    await storage.removeItem(CURRENT_HOST_KEY);
  },

  async clearCurrentHostSession(): Promise<void> {
    await storage.removeItem(CURRENT_HOST_KEY);
  },

  /**
   * Fetches authoritative host data from backend across devices and caches into persistent host profile.
   */
  async fetchAndCacheHostPortal(phone: string): Promise<{ profile: HostProfileData | null; hostPortal: any }> {
    const cleanPhone = phone ? phone.replace(/\D/g, '').slice(-10) : '';
    if (!cleanPhone) {
      const current = await this.getHostProfile();
      return { profile: current, hostPortal: null };
    }

    try {
      const res = await ApiClient.request<any>(`/api/v1/auth/host-portal/${cleanPhone}`);
      const portal = (res as any)?.data !== undefined ? (res as any).data : res;

      if (portal && (portal.isHost || portal.crew || (portal.events && portal.events.length > 0))) {
        const profile: HostProfileData = {
          phone: cleanPhone,
          name: portal.user?.name || portal.crew?.name || '',
          photoUri: portal.user?.avatar || null,
          instagram: '',
          crewName: portal.crew?.name || '',
          crewSlug: portal.crew?.handle || '',
          activities: portal.crew?.activities || [],
          hasCreatedHostEvent: Boolean(portal.activeEvent || (portal.events && portal.events.length > 0)),
          activeEventId: portal.activeEvent?.id || (portal.events?.[0]?.id || null),
          hasSetupPayments: Boolean(portal.hasSetupPayments),
          paymentStatus: portal.paymentStatus || (portal.hasSetupPayments ? 'verified' : 'not_setup'),
          bankDetails: portal.bankDetails || undefined,
          membership: portal.membership || undefined,
          isHostOnboarded: true,
          updatedAt: new Date().toISOString(),
        };

        const saved = await this.saveHostProfile(cleanPhone, profile);
        return { profile: saved, hostPortal: portal };
      }

      await storage.removeItem(CURRENT_HOST_KEY);
      return { profile: await this.getHostProfile(cleanPhone), hostPortal: portal };
    } catch (e) {
      console.log('[HOST_STORAGE] fetchAndCacheHostPortal notice:', e);
    }

    const localProfile = await this.getHostProfile(cleanPhone);
    return { profile: localProfile, hostPortal: null };
  },
};
