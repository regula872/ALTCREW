import {
  Community,
  CommunityClub,
  CommunityMembershipTier,
  CommunityAnnouncement,
  CheckInStaff,
} from '../types';
import { storage, STORAGE_KEYS } from './storage';
import { ApiClient, resolveMediaUrl } from './apiClient';

const DEFAULT_CLUBS: Record<string, CommunityClub[]> = {};
const DEFAULT_MEMBERSHIP_TIERS: Record<string, CommunityMembershipTier[]> = {};
const DEFAULT_STAFF: Record<string, CheckInStaff[]> = {};
const DEFAULT_ANNOUNCEMENTS: Record<string, CommunityAnnouncement[]> = {};

const HOSTED_COMMUNITY_IDS_KEY = '@altcrew_hosted_community_ids';
const getHostedIdsKey = (userId?: string) =>
  userId ? `${HOSTED_COMMUNITY_IDS_KEY}_${userId}` : HOSTED_COMMUNITY_IDS_KEY;

export const communityService = {
  /**
   * Retrieves communities from backend API or local cache.
   * Enriches each community with proper isHost and isJoined flags for the current user.
   */
  async getCommunities(): Promise<Community[]> {
    const user = await storage.getItem<any>(STORAGE_KEYS.USER, null);
    const hostedIds = await storage.getItem<string[]>(getHostedIdsKey(user?.id), []);
    const cleanUserPhone = user?.phone ? String(user.phone).replace(/\D/g, '').slice(-10) : '';

    let fetched: Community[] = [];
    let fetchedFromServer = false;
    try {
      const res = await ApiClient.request<{ communities: Community[] }>('/api/v1/communities');
      if (res?.communities && Array.isArray(res.communities)) {
        fetched = res.communities;
        fetchedFromServer = true;
      }
    } catch {
      // Offline fallback
    }

    const cached = await storage.getItem<Community[]>(STORAGE_KEYS.COMMUNITIES, []);

    // When server responded cleanly, use server list as source of truth so deleted/foreign crews never leak across accounts
    const all: Community[] = fetchedFromServer ? fetched : cached;

    // Compute isHost & isJoined strictly for the active signed-in user
    const joinedIds: string[] = Array.isArray(user?.joinedCommunityIds) ? user.joinedCommunityIds : [];
    const enriched = all.map((c: any) => {
      const cleanCommPhone = c?.hostPhone ? String(c.hostPhone).replace(/\D/g, '').slice(-10) : '';
      const isOwner = Boolean(
        user &&
        (
          (user.id && c.hostOwnerId === user.id) ||
          (cleanUserPhone && cleanCommPhone && cleanUserPhone === cleanCommPhone) ||
          (user.phone && c.hostOwnerId === user.phone) ||
          hostedIds.includes(c.id)
        )
      );
      return {
        ...c,
        logoUrl: resolveMediaUrl(c.logoUrl) || c.logoUrl,
        coverUrl: resolveMediaUrl(c.coverUrl) || c.coverUrl,
        isHost: isOwner,
        isJoined: c.isJoined ?? (isOwner || joinedIds.includes(c.id)),
      };
    });

    await storage.setItem(STORAGE_KEYS.COMMUNITIES, enriched);
    return enriched;
  },

  async getCommunityById(id: string): Promise<Community | undefined> {
    if (!id) return undefined;
    try {
      const res = await ApiClient.request<{ community: Community }>(`/api/v1/communities/${id}`);
      if (res?.community) {
        return {
          ...res.community,
          logoUrl: resolveMediaUrl(res.community.logoUrl) || res.community.logoUrl,
          coverUrl: resolveMediaUrl(res.community.coverUrl) || res.community.coverUrl,
        };
      }
    } catch {
      // Offline / not-found fallback
    }

    const list = await this.getCommunities();
    return list.find(c => c.id === id);
  },

  async getMyHostedCommunities(): Promise<Community[]> {
    const list = await this.getCommunities();
    const user = await storage.getItem<any>(STORAGE_KEYS.USER, null);
    if (!user) return [];
    const hostedIds = await storage.getItem<string[]>(getHostedIdsKey(user?.id), []);
    const cleanUserPhone = user?.phone ? String(user.phone).replace(/\D/g, '').slice(-10) : '';

    return list.filter((c: any) => {
      const cleanCommPhone = c?.hostPhone ? String(c.hostPhone).replace(/\D/g, '').slice(-10) : '';
      return (
        c.isHost === true ||
        (user?.id && c.hostOwnerId === user.id) ||
        (cleanUserPhone && cleanCommPhone && cleanUserPhone === cleanCommPhone) ||
        (cleanUserPhone && c.hostOwnerId === user.phone) ||
        hostedIds.includes(c.id)
      );
    });
  },

  async getActiveHostCommunity(): Promise<Community | undefined> {
    const hosted = await this.getMyHostedCommunities();
    if (hosted.length === 0) return undefined;
    const activeId = await storage.getItem<string>(STORAGE_KEYS.ACTIVE_HOST_COMMUNITY, hosted[0].id);
    const found = hosted.find(c => c.id === activeId);
    return found || hosted[0];
  },

  async setActiveHostCommunity(communityId: string): Promise<Community | undefined> {
    await storage.setItem(STORAGE_KEYS.ACTIVE_HOST_COMMUNITY, communityId);
    const comm = await this.getCommunityById(communityId);
    return comm || (await this.getActiveHostCommunity());
  },

  /**
   * Joins or leaves a community.
   */
  async toggleJoinCommunity(id: string): Promise<Community | undefined> {
    try {
      const res = await ApiClient.request<{ isJoined: boolean; memberCount: number }>(
        `/api/v1/communities/${id}/join`,
        { method: 'POST' }
      );
      if (res) {
        const list = await this.getCommunities();
        const index = list.findIndex(c => c.id === id);
        if (index !== -1) {
          list[index] = {
            ...list[index],
            isJoined: res.isJoined,
            memberCount: res.memberCount,
          };
          await storage.setItem(STORAGE_KEYS.COMMUNITIES, list);
          return list[index];
        }
      }
    } catch (e) {
      console.log('[COMMUNITY] Backend toggle join notice, using local cache:', e);
    }

    // Local fallback
    const list = await this.getCommunities();
    const index = list.findIndex(c => c.id === id);
    if (index === -1) return undefined;

    const current = list[index];
    list[index] = {
      ...current,
      isJoined: !current.isJoined,
      memberCount: current.isJoined ? current.memberCount - 1 : current.memberCount + 1,
    };

    await storage.setItem(STORAGE_KEYS.COMMUNITIES, list);
    return list[index];
  },

  async createCommunity(data: Omit<Community, 'id' | 'memberCount' | 'isJoined' | 'isHost'> & { hostPhone?: string }): Promise<Community> {
    const user = await storage.getItem<any>(STORAGE_KEYS.USER, null);
    const hostedIds = await storage.getItem<string[]>(getHostedIdsKey(user?.id), []);
    let created: Community | null = null;

    try {
      const res = await ApiClient.request<{ community: Community }>('/api/v1/communities', {
        method: 'POST',
        body: JSON.stringify({
          ...data,
          hostPhone: data.hostPhone || user?.phone,
          hostName: user?.name,
        }),
      });
      if (res?.community) {
        created = {
          ...res.community,
          logoUrl: resolveMediaUrl(res.community.logoUrl) || res.community.logoUrl,
          coverUrl: resolveMediaUrl(res.community.coverUrl) || res.community.coverUrl,
          isHost: true,
          isJoined: true,
        };
      }
    } catch (e: any) {
      if (e?.code === 'HANDLE_TAKEN' || e?.statusCode === 409 || e?.statusCode === 400) {
        throw e;
      }
      console.log('[COMMUNITY] Backend create community notice, using local cache:', e);
    }

    if (!created) {
      created = {
        ...data,
        id: `comm_${Date.now()}`,
        memberCount: 1,
        isJoined: true,
        isHost: true,
      };
    }

    // Register this community ID into per-user hosted community IDs
    if (!hostedIds.includes(created.id)) {
      hostedIds.push(created.id);
      await storage.setItem(getHostedIdsKey(user?.id), hostedIds);
    }

    // Update local cache
    const cached = await storage.getItem<Community[]>(STORAGE_KEYS.COMMUNITIES, []);
    const updated = [created, ...cached.filter(c => c.id !== created!.id)];
    await storage.setItem(STORAGE_KEYS.COMMUNITIES, updated);
    await this.setActiveHostCommunity(created.id);
    return created;
  },

  async updateCommunity(
    communityId: string,
    updates: Partial<Pick<Community, 'name' | 'handle' | 'description' | 'logoUrl' | 'coverUrl' | 'locationCity'>>
  ): Promise<Community | undefined> {
    let serverUpdated: Community | undefined;
    try {
      const res = await ApiClient.request<{ community: Community }>(`/api/v1/communities/${communityId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      if (res?.community) {
        serverUpdated = {
          ...res.community,
          logoUrl: resolveMediaUrl(res.community.logoUrl) || res.community.logoUrl,
          coverUrl: resolveMediaUrl(res.community.coverUrl) || res.community.coverUrl,
          isHost: true,
        };
      }
    } catch (e) {
      console.log('[COMMUNITY] Backend update community notice, updating local cache:', e);
    }

    const cached = await storage.getItem<Community[]>(STORAGE_KEYS.COMMUNITIES, []);
    const idx = cached.findIndex(c => c.id === communityId);
    const merged: Community | undefined = serverUpdated
      ? { ...(idx >= 0 ? cached[idx] : {}), ...serverUpdated }
      : idx >= 0
      ? { ...cached[idx], ...updates }
      : undefined;

    if (merged) {
      const updatedList = idx >= 0
        ? cached.map(c => (c.id === communityId ? merged : c))
        : [merged, ...cached];
      await storage.setItem(STORAGE_KEYS.COMMUNITIES, updatedList);
    }
    return merged;
  },

  async deleteCommunity(communityId: string): Promise<boolean> {
    try {
      await ApiClient.request(`/api/v1/communities/${communityId}`, { method: 'DELETE' });
    } catch (e) {
      console.log('[COMMUNITY] Backend delete community notice:', e);
    }

    const user = await storage.getItem<any>(STORAGE_KEYS.USER, null);
    const cached = await storage.getItem<Community[]>(STORAGE_KEYS.COMMUNITIES, []);
    await storage.setItem(STORAGE_KEYS.COMMUNITIES, cached.filter(c => c.id !== communityId));
    const hostedIds = await storage.getItem<string[]>(getHostedIdsKey(user?.id), []);
    await storage.setItem(getHostedIdsKey(user?.id), hostedIds.filter(id => id !== communityId));
    return true;
  },

  async getMembershipTiers(communityId: string): Promise<CommunityMembershipTier[]> {
    const comm = await this.getCommunityById(communityId);
    const stored = await storage.getItem<Record<string, CommunityMembershipTier[]>>(
      STORAGE_KEYS.COMMUNITY_MEMBERSHIPS,
      DEFAULT_MEMBERSHIP_TIERS
    );
    const serverTiers: CommunityMembershipTier[] = Array.isArray((comm as any)?.membershipTiers)
      ? (comm as any).membershipTiers
      : [];
    const localTiers = stored[communityId] || [];
    if (serverTiers.length === 0) return localTiers;
    const byId = new Map<string, CommunityMembershipTier>();
    localTiers.forEach(t => byId.set(t.id, t));
    serverTiers.forEach(t => byId.set(t.id, t));
    return Array.from(byId.values());
  },

  async getCommunityMemberships(communityId: string): Promise<CommunityMembershipTier[]> {
    return this.getMembershipTiers(communityId);
  },

  async saveMembershipTier(communityId: string, tier: CommunityMembershipTier): Promise<CommunityMembershipTier> {
    let savedTier = tier;
    try {
      const res = await ApiClient.request<{ tier: CommunityMembershipTier }>(
        `/api/v1/communities/${communityId}/memberships`,
        {
          method: 'POST',
          body: JSON.stringify(tier),
        }
      );
      if (res?.tier) savedTier = res.tier;
    } catch (e) {
      console.log('[COMMUNITY] Backend membership sync notice, using local cache:', e);
    }

    const stored = await storage.getItem<Record<string, CommunityMembershipTier[]>>(
      STORAGE_KEYS.COMMUNITY_MEMBERSHIPS,
      DEFAULT_MEMBERSHIP_TIERS
    );
    const tiers = stored[communityId] || [];
    const index = tiers.findIndex(t => t.id === savedTier.id);
    if (index >= 0) {
      tiers[index] = savedTier;
    } else {
      tiers.push(savedTier);
    }
    stored[communityId] = tiers;
    await storage.setItem(STORAGE_KEYS.COMMUNITY_MEMBERSHIPS, stored);
    return savedTier;
  },

  async getCommunityAnnouncements(communityId: string): Promise<CommunityAnnouncement[]> {
    const comm = await this.getCommunityById(communityId);
    const stored = await storage.getItem<Record<string, CommunityAnnouncement[]>>(
      STORAGE_KEYS.COMMUNITY_ANNOUNCEMENTS,
      DEFAULT_ANNOUNCEMENTS
    );
    const serverAnn: CommunityAnnouncement[] = Array.isArray((comm as any)?.announcements)
      ? (comm as any).announcements
      : [];
    const localAnn = stored[communityId] || [];
    if (serverAnn.length === 0) return localAnn;
    const byId = new Map<string, CommunityAnnouncement>();
    localAnn.forEach(a => byId.set(a.id, a));
    serverAnn.forEach(a => byId.set(a.id, a));
    return Array.from(byId.values());
  },

  async createAnnouncement(
    communityId: string,
    announcement: Omit<CommunityAnnouncement, 'id' | 'communityId' | 'createdAt'>
  ): Promise<CommunityAnnouncement> {
    try {
      const res = await ApiClient.request<{ announcement: CommunityAnnouncement }>(
        `/api/v1/communities/${communityId}/announcements`,
        {
          method: 'POST',
          body: JSON.stringify(announcement),
        }
      );
      if (res?.announcement) {
        return res.announcement;
      }
    } catch (e) {
      console.log('[COMMUNITY] Backend announcement notice, using local cache:', e);
    }

    // Local fallback
    const stored = await storage.getItem<Record<string, CommunityAnnouncement[]>>(
      STORAGE_KEYS.COMMUNITY_ANNOUNCEMENTS,
      DEFAULT_ANNOUNCEMENTS
    );
    const announcements = stored[communityId] || [];
    const newAnn: CommunityAnnouncement = {
      ...announcement,
      id: `ann_${Date.now()}`,
      communityId,
      createdAt: new Date().toISOString(),
    };
    stored[communityId] = [newAnn, ...announcements];
    await storage.setItem(STORAGE_KEYS.COMMUNITY_ANNOUNCEMENTS, stored);
    return newAnn;
  },

  async getStaffMembers(communityId: string): Promise<CheckInStaff[]> {
    const stored = await storage.getItem<Record<string, CheckInStaff[]>>(
      STORAGE_KEYS.COMMUNITY_STAFF,
      DEFAULT_STAFF
    );
    return stored[communityId] || [];
  },

  /**
   * Adds staff volunteer and hashes scanner PIN on backend.
   */
  async addStaffMember(communityId: string, staff: Omit<CheckInStaff, 'id'>): Promise<CheckInStaff> {
    try {
      const res = await ApiClient.request<{ staff: CheckInStaff }>(
        `/api/v1/communities/${communityId}/staff`,
        {
          method: 'POST',
          body: JSON.stringify(staff),
        }
      );
      if (res?.staff) {
        return res.staff;
      }
    } catch (e) {
      console.log('[COMMUNITY] Backend add staff notice, using local cache:', e);
    }

    // Local fallback
    const stored = await storage.getItem<Record<string, CheckInStaff[]>>(
      STORAGE_KEYS.COMMUNITY_STAFF,
      DEFAULT_STAFF
    );
    const staffList = stored[communityId] || [];
    const newStaff: CheckInStaff = {
      ...staff,
      id: `stf_${Date.now()}`,
    };
    stored[communityId] = [newStaff, ...staffList];
    await storage.setItem(STORAGE_KEYS.COMMUNITY_STAFF, stored);
    return newStaff;
  },

  /**
   * Verifies staff scanner PIN for field scanning without full login.
   */
  async verifyStaffPin(communityId: string, pinCode: string): Promise<boolean> {
    try {
      const res = await ApiClient.request<{ success: boolean }>('/api/v1/communities/verify-pin', {
        method: 'POST',
        body: JSON.stringify({ communityId, pinCode }),
      });
      return res?.success === true;
    } catch {
      // Local check fallback
      const staffList = await this.getStaffMembers(communityId);
      return staffList.some(s => s.pinCode === pinCode && s.active);
    }
  },

  async toggleStaffStatus(communityId: string, staffId: string): Promise<void> {
    const stored = await storage.getItem<Record<string, CheckInStaff[]>>(
      STORAGE_KEYS.COMMUNITY_STAFF,
      DEFAULT_STAFF
    );
    const staffList = stored[communityId] || [];
    const target = staffList.find(s => s.id === staffId);
    if (target) {
      target.active = !target.active;
      await storage.setItem(STORAGE_KEYS.COMMUNITY_STAFF, stored);
    }
  },

  /**
   * Retrieves all clubs/chapters belonging to a community.
   */
  async getCommunityClubs(communityId: string): Promise<CommunityClub[]> {
    const stored = await storage.getItem<Record<string, CommunityClub[]>>(
      STORAGE_KEYS.COMMUNITY_CLUBS,
      DEFAULT_CLUBS
    );
    return stored[communityId] || [];
  },

  /**
   * Creates a new specialized club/chapter under a host community.
   */
  async createCommunityClub(
    communityId: string,
    clubData: Omit<CommunityClub, 'id' | 'communityId' | 'memberCount' | 'createdAt'>
  ): Promise<CommunityClub> {
    const stored = await storage.getItem<Record<string, CommunityClub[]>>(
      STORAGE_KEYS.COMMUNITY_CLUBS,
      DEFAULT_CLUBS
    );
    const clubsList = stored[communityId] || [];
    const newClub: CommunityClub = {
      ...clubData,
      id: `club_${Date.now()}`,
      communityId,
      memberCount: 1,
      createdAt: new Date().toISOString(),
    };
    stored[communityId] = [newClub, ...clubsList];
    await storage.setItem(STORAGE_KEYS.COMMUNITY_CLUBS, stored);
    return newClub;
  },

  /**
   * Deletes a club from a community.
   */
  async deleteCommunityClub(communityId: string, clubId: string): Promise<void> {
    const stored = await storage.getItem<Record<string, CommunityClub[]>>(
      STORAGE_KEYS.COMMUNITY_CLUBS,
      DEFAULT_CLUBS
    );
    const clubsList = stored[communityId] || [];
    stored[communityId] = clubsList.filter(c => c.id !== clubId);
    await storage.setItem(STORAGE_KEYS.COMMUNITY_CLUBS, stored);
  },

  async getMyMembership(communityId: string): Promise<{ active: boolean; status: string; savedAmount: number; ticketsSaved: number } | null> {
    try {
      return await ApiClient.request(`/api/v1/communities/${communityId}/membership/me`);
    } catch {
      return null;
    }
  },

  async subscribeMembership(communityId: string, paymentMethod: string = 'UPI'): Promise<any> {
    return await ApiClient.request(`/api/v1/communities/${communityId}/membership/subscribe`, {
      method: 'POST',
      body: JSON.stringify({ paymentMethod }),
    });
  },

  async cancelMembership(communityId: string, reason?: string): Promise<void> {
    await ApiClient.request(`/api/v1/communities/${communityId}/membership/cancel`, {
      method: 'POST',
      body: JSON.stringify(reason ? { reason } : {}),
    });
  },

  async getMembershipMembers(communityId: string): Promise<{
    membershipName: string;
    monthlyNet: number;
    leftThisMonth: number;
    members: Array<{ id: string; name: string; subtitle: string; avatar?: string }>;
  } | null> {
    try {
      return await ApiClient.request(`/api/v1/communities/${communityId}/membership/members`);
    } catch {
      return null;
    }
  },
};

