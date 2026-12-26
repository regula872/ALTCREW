import { AddShoeDto, LogRunDto, ShoeRecord, ShoeRunLogRecord } from './shoe.types';
import { UserRecord } from '../auth/auth.types';
import { DatabaseService } from '../../database/db.service';
import { MediaStorageService } from '../albums/media-storage.service';
import { notificationService } from '../notifications/notification.service';
import { PushNotificationService } from '../notifications/push.service';

export class ShoeService {
  private static shoes = new Map<string, ShoeRecord>(); // shoeId -> record

  private static async persistShoePhoto(shoeId: string, raw?: string): Promise<string | undefined> {
    if (!raw) return raw;
    if (raw.startsWith('data:image/') || raw.length > 500) {
      try {
        const stored = await MediaStorageService.savePhoto(raw, `shoe_${shoeId}_${Date.now()}.jpg`);
        return stored.url;
      } catch (e) {
        console.warn('[SHOES] Photo store warning:', (e as any)?.message || e);
      }
    }
    return raw;
  }

  private static async resolveShoeMedia(shoe: ShoeRecord): Promise<ShoeRecord> {
    const resolvedPhoto = shoe.photoUrl ? await MediaStorageService.resolveUrl(shoe.photoUrl) : shoe.photoUrl;
    const resolvedTodayPhoto = shoe.todayPhotoUrl
      ? await MediaStorageService.resolveUrl(shoe.todayPhotoUrl)
      : shoe.todayPhotoUrl;
    return { ...shoe, photoUrl: resolvedPhoto, todayPhotoUrl: resolvedTodayPhoto };
  }

  static {
    this.seedDefaultShoes();
  }

  static async init(): Promise<void> {
    try {
      const persisted = await DatabaseService.getCollection<ShoeRecord>('shoes', []);
      this.shoes.clear();
      for (const s of persisted) {
        if (s?.id) this.shoes.set(s.id, s);
      }
      console.log(
        `[SHOES] Loaded ${this.shoes.size} shoe record(s) from ${DatabaseService.isConnected() ? 'PostgreSQL' : 'local cache'}.`
      );
    } catch (e) {
      console.warn('[SHOES] Init warning:', e);
    }
  }

  /**
   * Retrieves all shoes owned by an athlete.
   */
  static async getUserShoes(userId: string): Promise<ShoeRecord[]> {
    if (!userId) return [];
    const list: ShoeRecord[] = [];
    for (const shoe of this.shoes.values()) {
      if (shoe.userId === userId) {
        list.push(await this.resolveShoeMedia(shoe));
      }
    }
    return list;
  }

  static async getAllOrSeedShoes(): Promise<ShoeRecord[]> {
    return await Promise.all(Array.from(this.shoes.values()).map((s) => this.resolveShoeMedia(s)));
  }

  /**
   * Adds a new pair of shoes to the user's locker.
   */
  static async addShoe(dto: AddShoeDto, user: UserRecord): Promise<ShoeRecord> {
    const userShoes = await this.getUserShoes(user.id);
    const shouldBeCurrent = dto.isCurrent ?? (userShoes.length === 0);

    const id = `shoe_${Date.now()}`;
    const storedPhoto = await this.persistShoePhoto(id, dto.photoUrl);
    const newShoe: ShoeRecord = {
      id,
      userId: user.id,
      brand: dto.brand,
      model: dto.model,
      nickname: dto.nickname,
      distanceKm: dto.distanceKm || 0,
      wearThresholdKm: dto.wearThresholdKm,
      remindAtKm: dto.remindAtKm ?? Math.max(100, (dto.wearThresholdKm || 600) - 50),
      isCurrent: shouldBeCurrent,
      photoUrl: storedPhoto,
      runs: [],
      createdAt: new Date().toISOString(),
    };

    if (shouldBeCurrent) {
      // Deactivate other active shoes for this user
      for (const s of Array.from(this.shoes.values())) {
        if (s.userId === user.id && s.isCurrent) {
          s.isCurrent = false;
          this.shoes.set(s.id, s);
          DatabaseService.upsert('shoes', s).catch(() => {});
        }
      }
    }

    this.shoes.set(id, newShoe);
    await DatabaseService.upsert('shoes', newShoe).catch((e) => console.error('[DB] Shoe persist error:', e));
    return await this.resolveShoeMedia(newShoe);
  }

  private static assertShoeAccess(shoe: ShoeRecord | undefined, user: UserRecord): ShoeRecord {
    if (!shoe) {
      throw {
        statusCode: 404,
        code: 'SHOE_NOT_FOUND',
        message: 'Shoe not found in your locker.',
      };
    }
    if (
      user.id &&
      !user.id.startsWith('usr_guest_') &&
      shoe.userId &&
      !shoe.userId.startsWith('usr_guest_') &&
      shoe.userId !== user.id
    ) {
      throw {
        statusCode: 403,
        code: 'SHOE_FORBIDDEN',
        message: 'You are not authorized to modify this shoe.',
      };
    }
    return shoe;
  }

  /**
   * Sets a specific shoe as active.
   */
  static async setCurrentShoe(shoeId: string, user: UserRecord): Promise<void> {
    const userShoes = await this.getUserShoes(user.id);
    const target = this.assertShoeAccess(userShoes.find(s => s.id === shoeId) || this.shoes.get(shoeId), user);

    target.isCurrent = true;
    this.shoes.set(shoeId, target);
    DatabaseService.upsert('shoes', target).catch((e) => console.error('[DB] Shoe update error:', e));

    for (const [id, s] of this.shoes.entries()) {
      if (id !== shoeId && (s.userId === user.id || s.userId.startsWith('usr_guest_'))) {
        s.isCurrent = false;
        this.shoes.set(id, s);
        DatabaseService.upsert('shoes', s).catch(() => {});
      }
    }
  }

  private static async maybeSendWearReminder(shoe: ShoeRecord, prevKm: number): Promise<void> {
    if (!shoe.userId || shoe.userId.startsWith('usr_guest_')) return;
    const warnAt = shoe.remindAtKm ?? shoe.wearThresholdKm;
    const crossedLimit = prevKm < shoe.wearThresholdKm && shoe.distanceKm >= shoe.wearThresholdKm;
    const crossedRemind = prevKm < warnAt && shoe.distanceKm >= warnAt;
    if (!crossedLimit && !crossedRemind) return;

    const label = shoe.nickname || `${shoe.brand} ${shoe.model}`.trim() || 'your shoes';
    const title = crossedLimit ? `Time to replace ${label}` : `Shoe reminder: ${label}`;
    const body = crossedLimit
      ? `${label} reached ${shoe.distanceKm} km (limit: ${shoe.wearThresholdKm} km). Consider rotating to a fresh pair.`
      : `${label} reached ${shoe.distanceKm} km (reminder set at ${warnAt} km).`;

    try {
      await notificationService.addNotification({
        userId: shoe.userId,
        title,
        subtitle: 'Shoe locker',
        message: body,
        category: 'system' as any,
        actionScreen: '74_shoe_health',
        metadata: {
          type: 'shoe_reminder',
          shoeId: shoe.id,
          distanceKm: shoe.distanceKm,
          remindAtKm: warnAt,
          wearThresholdKm: shoe.wearThresholdKm,
        },
      } as any);
    } catch (e: any) {
      console.warn('[SHOES] In-app reminder notification warning:', e?.message || e);
    }

    try {
      await PushNotificationService.sendToUser({
        userId: shoe.userId,
        title,
        body,
        data: {
          type: 'shoe_reminder',
          shoeId: shoe.id,
          actionScreen: '74_shoe_health',
        },
      });
    } catch (e: any) {
      console.warn('[SHOES] Push reminder warning:', e?.message || e);
    }
  }

  /**
   * Logs mileage on a pair of shoes.
   */
  static async logRun(shoeId: string, dto: LogRunDto, user: UserRecord): Promise<ShoeRecord> {
    const shoe = this.assertShoeAccess(this.shoes.get(shoeId), user);
    const prevKm = shoe.distanceKm;

    const distanceKmToAdd = dto.unit === 'Miles' ? dto.distance * 1.60934 : dto.distance;
    const runRecord: ShoeRunLogRecord = {
      id: `run_${Date.now()}`,
      date: dto.date,
      distance: dto.distance,
      unit: dto.unit,
      notes: dto.notes,
    };

    shoe.distanceKm = Math.round((shoe.distanceKm + distanceKmToAdd) * 10) / 10;
    shoe.runs.unshift(runRecord);
    this.shoes.set(shoeId, shoe);
    DatabaseService.upsert('shoes', shoe).catch((e) => console.error('[DB] Shoe update error:', e));

    await this.maybeSendWearReminder(shoe, prevKm);
    return await this.resolveShoeMedia(shoe);
  }

  /**
   * Updates shoe details (nickname, brand, model, distanceKm, wearThresholdKm, photoUrl).
   */
  static async updateShoe(
    shoeId: string,
    updates: Partial<Pick<ShoeRecord, 'brand' | 'model' | 'nickname' | 'distanceKm' | 'wearThresholdKm' | 'remindAtKm' | 'photoUrl' | 'todayPhotoUrl' | 'isRetired'>>,
    user: UserRecord
  ): Promise<ShoeRecord> {
    const shoe = this.assertShoeAccess(this.shoes.get(shoeId), user);
    const prevKm = shoe.distanceKm;
    if (typeof updates.nickname === 'string' && updates.nickname.trim()) {
      shoe.nickname = updates.nickname.trim();
      shoe.model = updates.model?.trim() || shoe.nickname;
    }
    if (typeof updates.brand === 'string' && updates.brand.trim()) {
      shoe.brand = updates.brand.trim();
    }
    if (updates.distanceKm !== undefined && Number.isFinite(Number(updates.distanceKm))) {
      shoe.distanceKm = Math.max(0, Math.round(Number(updates.distanceKm) * 10) / 10);
    }
    if (updates.wearThresholdKm !== undefined && Number.isFinite(Number(updates.wearThresholdKm))) {
      shoe.wearThresholdKm = Math.max(100, Number(updates.wearThresholdKm));
    }
    if (updates.remindAtKm !== undefined && Number.isFinite(Number(updates.remindAtKm))) {
      shoe.remindAtKm = Math.max(50, Number(updates.remindAtKm));
    }
    if (updates.photoUrl !== undefined) {
      const stored = updates.photoUrl ? await this.persistShoePhoto(shoeId, updates.photoUrl) : '';
      shoe.photoUrl = stored || undefined;
    }
    if (updates.todayPhotoUrl !== undefined) {
      const storedToday = updates.todayPhotoUrl ? await this.persistShoePhoto(`${shoeId}_today`, updates.todayPhotoUrl) : '';
      shoe.todayPhotoUrl = storedToday || undefined;
    }
    if (updates.isRetired !== undefined) {
      shoe.isRetired = Boolean(updates.isRetired);
      if (shoe.isRetired) {
        shoe.isCurrent = false;
      }
    }

    this.shoes.set(shoeId, shoe);
    await DatabaseService.upsert('shoes', shoe).catch((e) => console.error('[DB] Shoe update error:', e));
    await this.maybeSendWearReminder(shoe, prevKm);
    return await this.resolveShoeMedia(shoe);
  }

  /**
   * Updates or clears the shoe photo and persists to PostgreSQL + media storage.
   */
  static async updatePhoto(shoeId: string, photoUrl: string, user: UserRecord): Promise<ShoeRecord> {
    const shoe = this.assertShoeAccess(this.shoes.get(shoeId), user);
    const stored = photoUrl ? await this.persistShoePhoto(shoeId, photoUrl) : '';
    shoe.photoUrl = stored || undefined;
    this.shoes.set(shoeId, shoe);
    await DatabaseService.upsert('shoes', shoe).catch((e) => console.error('[DB] Shoe photo persist error:', e));
    return await this.resolveShoeMedia(shoe);
  }

  /**
   * Updates the wear alert reminder threshold (in KM) and persists to PostgreSQL.
   */
  static async setReminder(shoeId: string, remindAtKm: number, user?: UserRecord): Promise<ShoeRecord> {
    const shoe = user
      ? this.assertShoeAccess(this.shoes.get(shoeId), user)
      : this.shoes.get(shoeId);
    if (!shoe) {
      throw {
        statusCode: 404,
        code: 'SHOE_NOT_FOUND',
        message: 'Shoe not found in your locker.',
      };
    }
    shoe.remindAtKm = Math.max(50, Number(remindAtKm) || shoe.wearThresholdKm);
    this.shoes.set(shoeId, shoe);
    await DatabaseService.upsert('shoes', shoe).catch((e) => console.error('[DB] Shoe reminder update error:', e));
    return shoe;
  }

  /**
   * Deletes shoe from athlete's locker.
   */
  static async deleteShoe(shoeId: string, user: UserRecord): Promise<void> {
    const shoe = this.assertShoeAccess(this.shoes.get(shoeId), user);

    this.shoes.delete(shoeId);
    await DatabaseService.delete('shoes', shoeId).catch((e) => console.error('[DB] Shoe delete error:', e));

    // If deleted shoe was current, activate next remaining shoe
    const remaining = await this.getUserShoes(user.id);
    if (remaining.length > 0 && !remaining.some(s => s.isCurrent)) {
      remaining[0].isCurrent = true;
      this.shoes.set(remaining[0].id, remaining[0]);
      DatabaseService.upsert('shoes', remaining[0]).catch(() => {});
    }
  }

  private static seedDefaultShoes(): void {
    // Zero hardcoded seed shoes. Athletes log their real shoe locker.
  }
}
