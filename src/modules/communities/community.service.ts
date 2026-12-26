import { CryptoUtil } from '../../utils/crypto.util';
import { UserRecord } from '../auth/auth.types';
import { DatabaseService } from '../../database/db.service';
import { MediaStorageService } from '../albums/media-storage.service';
import {
  AddStaffDto,
  CheckInStaffRecord,
  CommunityAnnouncementRecord,
  CommunityMembershipMemberItem,
  CommunityMembershipTierRecord,
  CommunityRecord,
  CreateAnnouncementDto,
  CreateCommunityDto,
  MembershipSubscriptionRecord,
  UpdateCommunityDto,
  UpsertMembershipTierDto,
  VerifyStaffPinDto,
} from './community.types';

export class CommunityService {
  private static communities = new Map<string, CommunityRecord>();
  private static userMemberships = new Map<string, Set<string>>(); // userId -> Set of communityIds
  private static paidSubscriptions = new Map<string, MembershipSubscriptionRecord>(); // `${communityId}:${userId}` -> subscription
  private static initPromise: Promise<void> | null = null;

  private static async resolveMediaUrls(comm: CommunityRecord): Promise<CommunityRecord> {
    const logoUrl = comm.logoUrl ? await MediaStorageService.resolveUrl(comm.logoUrl) : '';
    const coverUrl = comm.coverUrl ? await MediaStorageService.resolveUrl(comm.coverUrl) : '';
    return { ...comm, logoUrl, coverUrl };
  }

  private static async saveMediaIfDataUri(raw: string | undefined, prefix: string): Promise<string | undefined> {
    if (raw === undefined) return undefined;
    if (raw.startsWith('data:image/') || raw.length > 500) {
      try {
        const stored = await MediaStorageService.savePhoto(raw, `${prefix}_${Date.now()}.jpg`);
        return stored.url;
      } catch (e) {
        console.warn('[COMMUNITIES] Media save warning:', (e as any)?.message || e);
      }
    }
    return raw;
  }

  private static hydrateMemberships(c: CommunityRecord): void {
    if (Array.isArray(c.memberIds)) {
      for (const uid of c.memberIds) {
        const set = this.userMemberships.get(uid) || new Set<string>();
        set.add(c.id);
        this.userMemberships.set(uid, set);
      }
    }
  }

  static async init(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = this.initialize();
    return this.initPromise;
  }

  private static async initialize(): Promise<void> {
    try {
      if (DatabaseService.isConnected()) {
        const pgList = await DatabaseService.loadCommunitiesFromPg();
        let memberRows: Array<{ community_id: string; user_id: string }> = [];
        try {
          const mRes = await DatabaseService.query('SELECT community_id, user_id FROM public.community_members;');
          memberRows = mRes.rows || [];
        } catch {}
        const membersByComm = new Map<string, string[]>();
        for (const r of memberRows) {
          const arr = membersByComm.get(r.community_id) || [];
          arr.push(r.user_id);
          membersByComm.set(r.community_id, arr);
        }
        for (const c of pgList) {
          const pgMembers = membersByComm.get(c.id);
          if (pgMembers && pgMembers.length > 0) {
            c.memberIds = Array.from(new Set([...(c.memberIds || []), ...pgMembers]));
            c.memberCount = Math.max(c.memberCount || 1, c.memberIds.length);
          }
          this.communities.set(c.id, c);
          this.hydrateMemberships(c);
        }
      }
      if (!DatabaseService.isConnected() || this.communities.size === 0) {
        const persisted = await DatabaseService.getCollection<CommunityRecord>('communities', []);
        for (const c of persisted) {
          if (!this.communities.has(c.id)) {
            this.communities.set(c.id, c);
            this.hydrateMemberships(c);
            if (DatabaseService.isConnected()) {
              await DatabaseService.saveCommunityToPg(c);
            }
          }
        }
      }
      if (this.communities.size > 0) {
        console.log(`[COMMUNITIES] Loaded ${this.communities.size} community/communities from storage.`);
      }
    } catch (err) {
      console.warn('[COMMUNITIES] Failed to initialize communities:', err);
    }
  }

  private static async persist(comm?: CommunityRecord): Promise<void> {
    try {
      if (comm) {
        await DatabaseService.saveCommunityToPg(comm);
      }
      await DatabaseService.saveCollection('communities', Array.from(this.communities.values()));
    } catch (err) {
      console.warn('[COMMUNITIES] Failed to persist communities:', err);
    }
  }

  static async getCommunities(userId?: string): Promise<Array<CommunityRecord & { isJoined?: boolean; isHost?: boolean }>> {
    if (this.communities.size === 0) {
      await this.init();
    }
    const list = await Promise.all(
      Array.from(this.communities.values()).map((c) => this.resolveMediaUrls(c))
    );
    if (!userId) return list;
    const userSet = this.userMemberships.get(userId);
    return list.map((c) => ({
      ...c,
      isHost: c.hostOwnerId === userId,
      isJoined: Boolean(c.memberIds?.includes(userId) || userSet?.has(c.id) || c.hostOwnerId === userId),
    }));
  }

  private static async findRawCommunity(id: string): Promise<CommunityRecord> {
    let comm = this.communities.get(id);
    if (!comm) {
      await this.init();
      comm = this.communities.get(id);
    }
    if (!comm) {
      throw {
        statusCode: 404,
        code: 'COMMUNITY_NOT_FOUND',
        message: `Community '${id}' does not exist.`,
      };
    }
    return comm;
  }

  static async getCommunityById(id: string, userId?: string): Promise<CommunityRecord & { isJoined?: boolean; isHost?: boolean }> {
    const comm = await this.findRawCommunity(id);
    const resolved = await this.resolveMediaUrls(comm);
    if (!userId) return resolved;
    const userSet = this.userMemberships.get(userId);
    return {
      ...resolved,
      isHost: resolved.hostOwnerId === userId,
      isJoined: Boolean(resolved.memberIds?.includes(userId) || userSet?.has(id) || resolved.hostOwnerId === userId),
    };
  }

  /**
   * Retrieves communities owned/hosted by a specific user.
   */
  static async getHostedCommunities(ownerId: string): Promise<CommunityRecord[]> {
    const list: CommunityRecord[] = [];
    for (const c of this.communities.values()) {
      if (c.hostOwnerId === ownerId) {
        list.push(c);
      }
    }
    return await Promise.all(list.map((c) => this.resolveMediaUrls(c)));
  }

  /**
   * Creates a new community.
   */
  static async createCommunity(dto: CreateCommunityDto, owner: UserRecord): Promise<CommunityRecord> {
    // Check handle collision
    for (const c of this.communities.values()) {
      if (c.handle === dto.handle) {
        if (c.hostOwnerId === owner.id || (owner.phone && c.hostOwnerId === owner.phone)) {
          return await this.resolveMediaUrls(c);
        }
        throw {
          statusCode: 409,
          code: 'HANDLE_TAKEN',
          message: `The community handle '@${dto.handle}' is already taken.`,
        };
      }
    }

    const id = `comm_${Date.now()}`;
    const savedLogo = await this.saveMediaIfDataUri(dto.logoUrl, `crew_logo_${id}`);
    const savedCover = await this.saveMediaIfDataUri(dto.coverUrl, `crew_cover_${id}`);
    const newComm: CommunityRecord = {
      id,
      name: dto.name,
      handle: dto.handle,
      description: dto.description,
      logoUrl: savedLogo || '',
      coverUrl: savedCover || '',
      memberCount: 1,
      memberIds: [owner.id],
      hostOwnerId: owner.id,
      hostPhone: dto.hostPhone || owner.phone,
      locationCity: dto.locationCity || 'Bengaluru',
      instagramHandle: dto.instagramHandle,
      pageColor: dto.pageColor,
      isHidden: dto.isHidden ?? false,
      sharedSettings: dto.sharedSettings,
      membershipTiers: [],
      announcements: [],
      staffMembers: [],
      createdAt: new Date().toISOString(),
    };

    this.communities.set(id, newComm);
    await this.persist(newComm);
    if (DatabaseService.isConnected()) {
      const pgUserId = await this.ensureProfileInPg(owner);
      if (pgUserId) {
        await DatabaseService.query(
          `INSERT INTO public.community_members (id, community_id, user_id, role)
           VALUES ($1, $2, $3, 'owner')
           ON CONFLICT (community_id, user_id) DO NOTHING;`,
          [`cm_${id}_${pgUserId}`, id, pgUserId]
        ).catch(() => {});
      }
    }

    // Auto-join creator
    const userSet = this.userMemberships.get(owner.id) || new Set<string>();
    userSet.add(id);
    this.userMemberships.set(owner.id, userSet);

    return await this.resolveMediaUrls(newComm);
  }

  private static normalizePhone(raw?: string): string {
    if (!raw) return '';
    const digits = String(raw).replace(/\D/g, '');
    return digits.length > 10 ? digits.slice(-10) : digits;
  }

  private static assertCommunityOwner(comm: CommunityRecord, user?: UserRecord, actionLabel: string = 'manage'): void {
    if (!user) {
      throw {
        statusCode: 401,
        code: 'UNAUTHORIZED',
        message: 'Authentication is required.',
      };
    }
    const isOwnerId = Boolean(comm.hostOwnerId && comm.hostOwnerId === user.id);
    const userPhone = this.normalizePhone(user.phone);
    const commPhone = this.normalizePhone(comm.hostPhone);
    const isOwnerPhone = Boolean(userPhone && commPhone && userPhone === commPhone);
    if (!isOwnerId && !isOwnerPhone) {
      throw {
        statusCode: 403,
        code: 'FORBIDDEN',
        message: `Only the crew owner can ${actionLabel} this community.`,
      };
    }
  }

  /**
   * Updates community details (name, handle, bio, cover, logo, city).
   */
  static async updateCommunity(
    communityId: string,
    dto: UpdateCommunityDto,
    user?: UserRecord
  ): Promise<CommunityRecord> {
    const comm = await this.findRawCommunity(communityId);
    this.assertCommunityOwner(comm, user, 'update');

    if (dto.handle && dto.handle !== comm.handle) {
      for (const c of this.communities.values()) {
        if (c.id !== communityId && c.handle === dto.handle) {
          throw {
            statusCode: 409,
            code: 'HANDLE_TAKEN',
            message: `The community handle '@${dto.handle}' is already taken.`,
          };
        }
      }
    }

    const nextLogo = await this.saveMediaIfDataUri(dto.logoUrl, `crew_logo_${communityId}`);
    const nextCover = await this.saveMediaIfDataUri(dto.coverUrl, `crew_cover_${communityId}`);

    const updated: CommunityRecord = {
      ...comm,
      name: dto.name !== undefined ? dto.name : comm.name,
      handle: dto.handle !== undefined ? dto.handle : comm.handle,
      description: dto.description !== undefined ? dto.description : comm.description,
      locationCity: dto.locationCity !== undefined ? dto.locationCity : comm.locationCity,
      instagramHandle: dto.instagramHandle !== undefined ? dto.instagramHandle : comm.instagramHandle,
      pageColor: dto.pageColor !== undefined ? dto.pageColor : comm.pageColor,
      isHidden: dto.isHidden !== undefined ? dto.isHidden : comm.isHidden,
      sharedSettings: dto.sharedSettings !== undefined ? dto.sharedSettings : comm.sharedSettings,
      logoUrl: nextLogo !== undefined ? nextLogo : comm.logoUrl,
      coverUrl: nextCover !== undefined ? nextCover : comm.coverUrl,
    };

    this.communities.set(communityId, updated);
    await this.persist(updated);
    return await this.resolveMediaUrls(updated);
  }

  /**
   * Deletes a community from memory, PostgreSQL, and collection cache.
   */
  static async deleteCommunity(communityId: string, user?: UserRecord): Promise<void> {
    const comm = await this.findRawCommunity(communityId);
    this.assertCommunityOwner(comm, user, 'delete');

    this.communities.delete(communityId);
    if (DatabaseService.isConnected()) {
      await DatabaseService.query('DELETE FROM communities WHERE id = $1;', [communityId]).catch(() => {});
    }
    await DatabaseService.saveCollection('communities', Array.from(this.communities.values()));
  }

  /**
   * Creates or updates a membership tier on a community.
   */
  static async upsertMembershipTier(
    communityId: string,
    dto: UpsertMembershipTierDto,
    user?: UserRecord
  ): Promise<CommunityMembershipTierRecord> {
    const comm = await this.findRawCommunity(communityId);
    this.assertCommunityOwner(comm, user, 'configure memberships for');
    const tierId = dto.id || `tier_${communityId}_${Date.now()}`;
    const existingIdx = comm.membershipTiers.findIndex((t) => t.id === tierId);

    const record: CommunityMembershipTierRecord = {
      id: tierId,
      communityId,
      name: dto.name.trim(),
      priceMonthly: Math.max(0, Number(dto.priceMonthly) || 0),
      priceAnnual: Math.max(0, Number(dto.priceAnnual ?? (Number(dto.priceMonthly) || 0) * 10)),
      perks: Array.isArray(dto.perks) ? dto.perks : [],
      activeMembersCount: existingIdx >= 0 ? comm.membershipTiers[existingIdx].activeMembersCount : 0,
      isFeatured: dto.isFeatured ?? true,
    };

    if (existingIdx >= 0) {
      comm.membershipTiers[existingIdx] = record;
    } else {
      comm.membershipTiers.unshift(record);
    }

    this.communities.set(communityId, comm);
    await this.persist(comm);
    return record;
  }

  /**
   * Joins or leaves a community.
   */
  static async toggleJoin(communityId: string, user: UserRecord): Promise<{ isJoined: boolean; memberCount: number }> {
    const comm = await this.findRawCommunity(communityId);
    const userSet = this.userMemberships.get(user.id) || new Set<string>();
    const memberIds = new Set<string>(comm.memberIds || []);
    const isCurrentlyJoined = userSet.has(communityId) || memberIds.has(user.id);

    if (isCurrentlyJoined) {
      userSet.delete(communityId);
      memberIds.delete(user.id);
      comm.memberCount = Math.max(1, comm.memberCount - 1);
    } else {
      userSet.add(communityId);
      memberIds.add(user.id);
      comm.memberCount += 1;
    }

    comm.memberIds = Array.from(memberIds);
    this.userMemberships.set(user.id, userSet);
    this.communities.set(communityId, comm);
    await this.persist(comm);

    if (DatabaseService.isConnected()) {
      const pgUserId = await this.ensureProfileInPg(user).catch(() => null);
      if (pgUserId) {
        if (isCurrentlyJoined) {
          await DatabaseService.query(
            `DELETE FROM public.community_members WHERE community_id = $1 AND (user_id = $2 OR user_id = $3);`,
            [communityId, user.id, pgUserId]
          ).catch(() => {});
        } else {
          await DatabaseService.query(
            `INSERT INTO public.community_members (id, community_id, user_id, role)
             VALUES ($1, $2, $3, 'member')
             ON CONFLICT (community_id, user_id) DO NOTHING;`,
            [`cm_${communityId}_${pgUserId}`, communityId, pgUserId]
          ).catch(() => {});
        }
      }
    }

    return {
      isJoined: !isCurrentlyJoined,
      memberCount: comm.memberCount,
    };
  }

  /**
   * Adds staff volunteer and securely hashes their scanner PIN.
   */
  static async addStaffMember(
    communityId: string,
    dto: AddStaffDto,
    owner: UserRecord
  ): Promise<CheckInStaffRecord> {
    const comm = await this.findRawCommunity(communityId);
    this.assertCommunityOwner(comm, owner, 'assign staff for');

    const salt = CryptoUtil.generateSecureToken(16);
    const hashedPinCode = CryptoUtil.hashSha256(dto.pinCode, salt);

    const staffRecord: CheckInStaffRecord = {
      id: `stf_${Date.now()}`,
      communityId,
      name: dto.name,
      email: dto.email,
      hashedPinCode,
      pinSalt: salt,
      role: dto.role,
      assignedEventIds: dto.assignedEventIds || [],
      active: true,
      createdAt: new Date().toISOString(),
    };

    comm.staffMembers.push(staffRecord);
    this.communities.set(communityId, comm);
    await this.persist(comm);

    return staffRecord;
  }

  /**
   * Verifies volunteer scanner PIN for field check-in gates.
   */
  static async verifyStaffPin(dto: VerifyStaffPinDto): Promise<{ success: boolean; staff: Omit<CheckInStaffRecord, 'hashedPinCode' | 'pinSalt'> }> {
    const comm = await this.findRawCommunity(dto.communityId);
    let matchedStaff: CheckInStaffRecord | undefined;

    for (const staff of comm.staffMembers) {
      if (!staff.active) continue;
      const computedHash = CryptoUtil.hashSha256(dto.pinCode, staff.pinSalt);
      if (CryptoUtil.timingSafeEqual(computedHash, staff.hashedPinCode)) {
        matchedStaff = staff;
        break;
      }
    }

    if (!matchedStaff) {
      throw {
        statusCode: 401,
        code: 'INVALID_STAFF_PIN',
        message: 'Invalid staff scanner PIN code for this community.',
      };
    }

    const { hashedPinCode, pinSalt, ...safeStaff } = matchedStaff;
    return {
      success: true,
      staff: safeStaff,
    };
  }

  /**
   * Publishes announcement.
   */
  static async createAnnouncement(
    communityId: string,
    dto: CreateAnnouncementDto,
    author: UserRecord
  ): Promise<CommunityAnnouncementRecord> {
    const comm = await this.findRawCommunity(communityId);
    this.assertCommunityOwner(comm, author, 'post announcements in');

    const announcement: CommunityAnnouncementRecord = {
      id: `ann_${Date.now()}`,
      communityId,
      title: dto.title,
      content: dto.content,
      createdAt: new Date().toISOString(),
      targetGroup: dto.targetGroup || 'all',
      authorName: author.name,
    };

    comm.announcements.unshift(announcement);
    this.communities.set(communityId, comm);
    await this.persist(comm);

    return announcement;
  }

  private static seedDefaultCommunity(): void {
    // Zero hardcoded seed communities. Communities are created dynamically.
  }

  private static normalizeProfileId(rawId?: string): string {
    if (!rawId) return '';
    return rawId.replace(/^usr_guest_/, '').replace(/^usr_/, '');
  }

  private static async ensureProfileInPg(user: UserRecord): Promise<string | null> {
    if (!DatabaseService.isConnected()) return null;
    const norm = this.normalizeProfileId(user.id);
    const existing = await DatabaseService.query(
      `SELECT id FROM public.profiles WHERE id = $1 OR id = $2 LIMIT 1;`,
      [user.id, norm]
    );
    if (existing.rows[0]?.id) return existing.rows[0].id;
    await DatabaseService.saveUserToPg(user);
    const after = await DatabaseService.query(
      `SELECT id FROM public.profiles WHERE id = $1 OR id = $2 LIMIT 1;`,
      [user.id, norm]
    );
    return after.rows[0]?.id || null;
  }

  private static async ensurePlanInPg(communityId: string, comm: CommunityRecord): Promise<string> {
    const commRow = await DatabaseService.query(
      `SELECT 1 FROM public.communities WHERE id = $1 LIMIT 1;`,
      [communityId]
    );
    if (commRow.rows.length === 0) {
      await DatabaseService.saveCommunityToPg(comm);
    }
    const existing = await DatabaseService.query(
      `SELECT id FROM public.membership_plans WHERE community_id = $1 ORDER BY created_at DESC LIMIT 1;`,
      [communityId]
    );
    if (existing.rows[0]?.id) return existing.rows[0].id;
    const tier = comm.membershipTiers?.[0];
    const planName = tier?.name || `${comm.name} Membership`;
    const pricePaise = Math.max(0, Math.round((tier?.priceMonthly || 0) * 100));
    const inserted = await DatabaseService.query(
      `INSERT INTO public.membership_plans
        (community_id, name, kind, price_paise, currency, sessions_included, validity_days, is_active)
       VALUES ($1, $2, 'recurring_monthly', $3, 'INR', NULL, 30, true)
       RETURNING id;`,
      [communityId, planName, pricePaise]
    );
    return inserted.rows[0].id;
  }

  static async getMyMembership(
    communityId: string,
    userId?: string
  ): Promise<{ active: boolean; status: string; savedAmount: number; ticketsSaved: number; subscription?: MembershipSubscriptionRecord }> {
    if (!userId) return { active: false, status: 'none', savedAmount: 0, ticketsSaved: 0 };
    const memKey = `${communityId}:${userId}`;
    const cached = this.paidSubscriptions.get(memKey);

    if (DatabaseService.isConnected()) {
      const norm = this.normalizeProfileId(userId);
      const res = await DatabaseService.query(
        `SELECT m.id, m.plan_id as "planId", m.community_id as "communityId", m.user_id as "userId",
                m.status, m.current_period_start as "currentPeriodStart",
                m.current_period_end as "currentPeriodEnd", m.cancelled_at as "cancelledAt",
                COALESCE(p.price_paise, 0) as "pricePaise"
         FROM public.memberships m
         LEFT JOIN public.membership_plans p ON p.id = m.plan_id
         WHERE m.community_id = $1 AND (m.user_id = $2 OR m.user_id = $3)
         ORDER BY m.created_at DESC
         LIMIT 1;`,
        [communityId, userId, norm]
      );
      if (res.rows[0]) {
        const row = res.rows[0];
        const active = row.status === 'active';
        return {
          active,
          status: row.status,
          savedAmount: 0,
          ticketsSaved: 0,
          subscription: {
            id: row.id,
            communityId: row.communityId,
            planId: row.planId,
            userId: row.userId || userId,
            userName: 'Athlete',
            status: active ? 'active' : 'cancelled',
            monthlyPrice: Math.round((Number(row.pricePaise) || 0) / 100),
            currentPeriodStart: row.currentPeriodStart || new Date().toISOString(),
            currentPeriodEnd: row.currentPeriodEnd || new Date().toISOString(),
            cancelledAt: row.cancelledAt || undefined,
          },
        };
      }
    }

    if (cached) {
      return {
        active: cached.status === 'active',
        status: cached.status,
        savedAmount: 0,
        ticketsSaved: 0,
        subscription: cached,
      };
    }

    return { active: false, status: 'none', savedAmount: 0, ticketsSaved: 0 };
  }

  static async subscribeMembership(
    communityId: string,
    user: UserRecord,
    paymentMethod: string = 'UPI'
  ): Promise<MembershipSubscriptionRecord> {
    const comm = await this.findRawCommunity(communityId);
    const tier = comm.membershipTiers?.[0];
    const monthlyPrice = Number(tier?.priceMonthly) || 0;
    const now = new Date();
    const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    let subId = `mem_${Date.now()}`;
    let planId = tier?.id || `plan_${communityId}`;

    if (DatabaseService.isConnected()) {
      const profileId = await this.ensureProfileInPg(user);
      planId = await this.ensurePlanInPg(communityId, comm);

      const existing = profileId
        ? await DatabaseService.query(
            `SELECT id FROM public.memberships WHERE community_id = $1 AND user_id = $2 ORDER BY created_at DESC LIMIT 1;`,
            [communityId, profileId]
          )
        : { rows: [] as any[] };

      if (existing.rows[0]?.id) {
        subId = existing.rows[0].id;
        await DatabaseService.query(
          `UPDATE public.memberships
           SET status = 'active', cancelled_at = NULL, cancel_reason = NULL,
               current_period_start = NOW(), current_period_end = NOW() + INTERVAL '30 days', updated_at = NOW()
           WHERE id = $1;`,
          [subId]
        );
      } else {
        const ins = await DatabaseService.query(
          `INSERT INTO public.memberships
            (plan_id, community_id, user_id, status, current_period_start, current_period_end)
           VALUES ($1, $2, $3, 'active', NOW(), NOW() + INTERVAL '30 days')
           RETURNING id;`,
          [planId, communityId, profileId]
        );
        subId = ins.rows[0].id;
      }
    }

    // Ensure user is also joined in the community roster
    const userSet = this.userMemberships.get(user.id) || new Set<string>();
    const memberIds = new Set<string>(comm.memberIds || []);
    if (!memberIds.has(user.id)) {
      memberIds.add(user.id);
      comm.memberIds = Array.from(memberIds);
      comm.memberCount += 1;
    }
    userSet.add(communityId);
    this.userMemberships.set(user.id, userSet);
    if (comm.membershipTiers?.[0]) {
      comm.membershipTiers[0].activeMembersCount = Math.max(1, (comm.membershipTiers[0].activeMembersCount || 0) + 1);
    }
    this.communities.set(communityId, comm);
    await this.persist(comm);

    const record: MembershipSubscriptionRecord = {
      id: subId,
      communityId,
      planId,
      userId: user.id,
      userName: user.name || 'Athlete',
      status: 'active',
      paymentMethod,
      monthlyPrice,
      currentPeriodStart: now.toISOString(),
      currentPeriodEnd: nextMonth.toISOString(),
    };
    this.paidSubscriptions.set(`${communityId}:${user.id}`, record);
    return record;
  }

  static async cancelMembership(communityId: string, userId: string, reason?: string): Promise<void> {
    if (DatabaseService.isConnected() && userId) {
      const norm = this.normalizeProfileId(userId);
      await DatabaseService.query(
        `UPDATE public.memberships
         SET status = 'cancelled', cancelled_at = NOW(), cancel_reason = $3, updated_at = NOW()
         WHERE community_id = $1 AND (user_id = $2 OR user_id = $4) AND status = 'active';`,
        [communityId, userId, reason || 'Member cancelled in app', norm]
      );
    }
    const memKey = `${communityId}:${userId}`;
    const existing = this.paidSubscriptions.get(memKey);
    if (existing) {
      this.paidSubscriptions.set(memKey, {
        ...existing,
        status: 'cancelled',
        cancelledAt: new Date().toISOString(),
      });
    }
    const comm = this.communities.get(communityId);
    if (comm?.membershipTiers?.[0]) {
      comm.membershipTiers[0].activeMembersCount = Math.max(0, (comm.membershipTiers[0].activeMembersCount || 1) - 1);
      await this.persist(comm);
    }
  }

  static async getMembershipMembers(communityId: string, user?: UserRecord): Promise<{
    membershipName: string;
    monthlyNet: number;
    leftThisMonth: number;
    members: CommunityMembershipMemberItem[];
  }> {
    const comm = await this.findRawCommunity(communityId);
    this.assertCommunityOwner(comm, user, 'view membership members for');
    const tier = comm.membershipTiers?.[0];
    const membershipName = tier?.name || `${comm.name} Membership`;
    const tierPrice = Number(tier?.priceMonthly) || 0;

    if (DatabaseService.isConnected()) {
      const res = await DatabaseService.query(
        `SELECT m.id::text as id,
                m.status::text as status,
                m.created_at as "createdAt",
                m.cancelled_at as "cancelledAt",
                COALESCE(p.display_name, 'Athlete') as name,
                COALESCE(p.avatar_url, '') as avatar,
                COALESCE(pl.price_paise, 0) as "pricePaise"
         FROM public.memberships m
         LEFT JOIN public.profiles p ON p.id = m.user_id
         LEFT JOIN public.membership_plans pl ON pl.id = m.plan_id
         WHERE m.community_id = $1
         ORDER BY m.created_at DESC;`,
        [communityId]
      );

      const activeRows = res.rows.filter((r: any) => r.status === 'active');
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const leftThisMonth = res.rows.filter(
        (r: any) => r.status === 'cancelled' && r.cancelledAt && new Date(r.cancelledAt) >= monthStart
      ).length;

      const monthlyNet = activeRows.reduce((sum: number, r: any) => {
        const p = Number(r.pricePaise) > 0 ? Math.round(Number(r.pricePaise) / 100) : tierPrice;
        return sum + p;
      }, 0);

      const members: CommunityMembershipMemberItem[] = activeRows.map((r: any) => {
        const joinedLabel = r.createdAt
          ? new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
          : 'Active';
        return {
          id: r.id,
          name: r.name || 'Athlete',
          subtitle: `Member since ${joinedLabel}`,
          status: 'active',
          avatar: r.avatar || undefined,
        };
      });

      return { membershipName, monthlyNet, leftThisMonth, members };
    }

    const activeSubs = Array.from(this.paidSubscriptions.values()).filter(
      (s) => s.communityId === communityId && s.status === 'active'
    );
    const leftSubs = Array.from(this.paidSubscriptions.values()).filter(
      (s) => s.communityId === communityId && s.status === 'cancelled'
    );
    return {
      membershipName,
      monthlyNet: activeSubs.reduce((sum, s) => sum + (s.monthlyPrice || tierPrice), 0),
      leftThisMonth: leftSubs.length,
      members: activeSubs.map((s) => ({
        id: s.id,
        name: s.userName || 'Athlete',
        subtitle: `Joined ${new Date(s.currentPeriodStart).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`,
        status: 'active',
      })),
    };
  }
}
