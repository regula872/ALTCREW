import { ApiClient, resolveMediaUrl } from './apiClient';
import { storage, STORAGE_KEYS } from './storage';
import { User, ActivityType, UserRole } from '../types';

const PLACEHOLDER_DISPLAY_NAMES = new Set([
  'athlete',
  'altcrew athlete',
  'host captain',
  'host',
  'guest',
  'user',
]);

export const isValidDisplayName = (value?: string | null): value is string => {
  const trimmed = (value || '').trim();
  return Boolean(trimmed) && !PLACEHOLDER_DISPLAY_NAMES.has(trimmed.toLowerCase());
};

const isSameAccountUser = (a?: User | null, b?: User | null): boolean => {
  if (!a || !b) return false;
  if (a.id && b.id && a.id === b.id) return true;
  const phoneA = a.phone ? a.phone.replace(/\D/g, '').slice(-10) : '';
  const phoneB = b.phone ? b.phone.replace(/\D/g, '').slice(-10) : '';
  if (phoneA && phoneB && phoneA === phoneB) return true;
  const emailA = a.email ? a.email.trim().toLowerCase() : '';
  const emailB = b.email ? b.email.trim().toLowerCase() : '';
  return Boolean(emailA && emailB && emailA === emailB);
};

const mergeUserWithLocal = (incoming: User, cached: User | null, overrideName?: string): User => {
  const sameUser = isSameAccountUser(incoming, cached);
  const resolvedName = isValidDisplayName(incoming.name)
    ? incoming.name.trim()
    : sameUser && isValidDisplayName(overrideName)
    ? overrideName.trim()
    : sameUser && cached && isValidDisplayName(cached.name)
    ? cached.name.trim()
    : '';

  return {
    ...incoming,
    name: resolvedName,
    phone: incoming.phone || (sameUser ? cached?.phone : undefined),
    email: incoming.email || (sameUser ? cached?.email : undefined),
    avatarUrl:
      incoming.avatarUrl !== undefined
        ? (resolveMediaUrl(incoming.avatarUrl) || incoming.avatarUrl)
        : (sameUser ? cached?.avatarUrl : undefined),
    activityInterests:
      incoming.activityInterests && incoming.activityInterests.length > 0
        ? incoming.activityInterests
        : sameUser && cached?.activityInterests
        ? cached.activityInterests
        : [],
    joinedCommunityIds:
      incoming.joinedCommunityIds && incoming.joinedCommunityIds.length > 0
        ? incoming.joinedCommunityIds
        : sameUser && cached?.joinedCommunityIds
        ? cached.joinedCommunityIds
        : [],
    savedEventIds: Array.isArray(incoming.savedEventIds)
      ? incoming.savedEventIds
      : sameUser && Array.isArray(cached?.savedEventIds)
      ? cached.savedEventIds
      : [],
  };
};

export interface RequestOtpResponse {
  message: string;
  expiresIn: number;
  devCode?: string;
}

export interface VerifyOtpResponse {
  user: User;
  tokens: {
    accessToken: string;
    refreshToken: string;
    tokenType: 'Bearer';
    expiresIn: string;
  };
  isNewUser: boolean;
}

export const authService = {
  /**
   * Request a 6-digit OTP from backend API.
   */
  async requestOtp(contact: string, type: 'phone' | 'email'): Promise<RequestOtpResponse> {
    return await ApiClient.request<RequestOtpResponse>('/api/v1/auth/request-otp', {
      method: 'POST',
      body: JSON.stringify({ contact, type }),
    }, 5000);
  },

  /**
   * Verify 6-digit OTP and establish secure JWT session.
   */
  async verifyOtp(
    contact: string,
    type: 'phone' | 'email',
    otp: string,
    name?: string,
    role: UserRole = 'attendee',
    interests: ActivityType[] = ['Running']
  ): Promise<VerifyOtpResponse> {
    const response = await ApiClient.request<VerifyOtpResponse>('/api/v1/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({
        contact,
        type,
        otp,
        name,
        role,
        interests,
      }),
    });

    if (!response?.tokens?.accessToken) {
      throw new Error('Authentication failed: Server did not issue a valid session token.');
    }

    const cached = await storage.getItem<User | null>(STORAGE_KEYS.USER, null);

    // Securely persist tokens and merged user profile without clobbering a real name
    await ApiClient.saveTokens(response.tokens.accessToken, response.tokens.refreshToken);
    if (response?.user) {
      const mergedUser = mergeUserWithLocal(response.user, cached, name);
      response.user = mergedUser;
      await storage.setItem(STORAGE_KEYS.USER, mergedUser);
    }

    return response;
  },

  /**
   * Fetch current authenticated user profile from backend.
   */
  async getMe(): Promise<User | null> {
    const cached = await storage.getItem<User | null>(STORAGE_KEYS.USER, null);
    const token = await ApiClient.getAccessToken();
    if (token) {
      try {
        const data = await ApiClient.request<{ user: User }>('/api/v1/auth/me');
        if (data?.user) {
          const resolved = mergeUserWithLocal(data.user, cached);
          await storage.setItem(STORAGE_KEYS.USER, resolved);
          return resolved;
        }
      } catch {
        // Fallback
      }
    }
    return cached;
  },

  /**
   * Update user profile attributes.
   */
  async updateProfile(updates: Partial<User>): Promise<User> {
    const current = (await storage.getItem<User | null>(STORAGE_KEYS.USER, null)) || ({} as User);
    const sanitizedUpdates: Partial<User> = { ...updates };
    if (typeof sanitizedUpdates.name === 'string' && !isValidDisplayName(sanitizedUpdates.name)) {
      delete sanitizedUpdates.name;
    }

    const token = await ApiClient.getAccessToken();
    if (token) {
      try {
        const data = await ApiClient.request<{ user: User }>('/api/v1/auth/profile', {
          method: 'PUT',
          body: JSON.stringify(sanitizedUpdates),
        });
        if (data?.user) {
          const resolved = mergeUserWithLocal(
            data.user,
            { ...current, ...sanitizedUpdates } as User,
            sanitizedUpdates.name
          );
          await storage.setItem(STORAGE_KEYS.USER, resolved);
          return resolved;
        }
      } catch (e: any) {
        console.log('[AUTH] Backend profile update fallback to local store:', e?.message || e);
      }
    }

    const updated = { ...current, ...sanitizedUpdates };
    await storage.setItem(STORAGE_KEYS.USER, updated);
    return updated;
  },

  /**
   * Adds or removes an event ID in the user's PostgreSQL profile saved events list.
   */
  async setSavedEventOnServer(eventId: string, shouldSave: boolean): Promise<string[] | null> {
    const token = await ApiClient.getAccessToken();
    if (!token || !eventId) return null;

    try {
      const res = await ApiClient.request<{ savedEventIds: string[]; isSaved: boolean }>(
        `/api/v1/auth/saved-events/${encodeURIComponent(eventId)}`,
        { method: shouldSave ? 'POST' : 'DELETE' }
      );
      if (Array.isArray(res?.savedEventIds)) {
        const current = await storage.getItem<User | null>(STORAGE_KEYS.USER, null);
        if (current) {
          await storage.setItem(STORAGE_KEYS.USER, {
            ...current,
            savedEventIds: res.savedEventIds,
          });
        }
        return res.savedEventIds;
      }
    } catch (e: any) {
      console.log('[AUTH] Backend saved event sync notice:', e?.message || e);
    }
    return null;
  },

  /**
   * Invalidate session and clear stored tokens.
   */
  async logout(): Promise<void> {
    try {
      await ApiClient.request('/api/v1/auth/logout', { method: 'POST' });
    } catch (e: any) {
      console.log('[AUTH] Backend logout notice (local session cleared):', e?.message || e);
    } finally {
      await ApiClient.clearTokens();
    }
  },

  /**
   * Permanently purge user account and revoke credentials.
   */
  async deleteAccount(): Promise<void> {
    try {
      await ApiClient.request('/api/v1/auth/account', { method: 'DELETE' });
    } catch (e: any) {
      console.log('[AUTH] Backend deleteAccount notice (local session purged):', e?.message || e);
    } finally {
      // Retain signed waiver records under legal hold even after account is deleted
      const waivers = await storage.getItem(STORAGE_KEYS.SIGNED_WAIVERS, []);
      await ApiClient.clearTokens();
      await storage.clear();
      // Restore retained waivers with legal hold retention status
      const retainedWaivers = waivers.map((w: any) => ({
        ...w,
        retentionStatus: 'retained_legal_hold',
        retentionPeriod: 'pending_determination',
      }));
      await storage.setItem(STORAGE_KEYS.SIGNED_WAIVERS, retainedWaivers);
    }
  },

  /**
   * Fetches authoritative host portal data (community, live events, memberships, payments)
   * for any device by contact/phone.
   */
  async getHostPortal(contact: string): Promise<any> {
    try {
      const clean = contact.replace(/\D/g, '').slice(-10);
      const res = await ApiClient.request<any>(`/api/v1/auth/host-portal/${clean}`);
      return (res as any)?.data !== undefined ? (res as any).data : res;
    } catch (e: any) {
      console.log('[AUTH] getHostPortal network fallback:', e?.message || e);
      return null;
    }
  },
};
