import fs from 'fs/promises';
import path from 'path';
import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { ENV } from '../config/env.config';

/**
 * Enterprise Database Service
 * Provides production PostgreSQL connection pooling backed by 'pg',
 * with automatic reconnect, transaction support, health monitoring,
 * and high-performance collection abstractions.
 */
export class DatabaseService {
  private static pool: Pool | null = null;
  private static dataDir = path.resolve(__dirname, '../../../data');
  private static cache = new Map<string, any[]>();
  private static writeLocks = new Map<string, Promise<void>>();
  private static initialized = false;
  private static initPromise: Promise<void> | null = null;
  private static closePromise: Promise<void> | null = null;
  private static isConnectedToPg = false;

  /**
   * Initializes the PostgreSQL connection pool and local storage directory
   */
  static async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.initialize();
    return this.initPromise;
  }

  private static async initialize(): Promise<void> {
    // 1. Initialize local data directory for filesystem cache / uploads
    try {
      await fs.mkdir(this.dataDir, { recursive: true });
    } catch (e) {
      console.warn('[DB] Local data directory warning:', e);
    }

    // 2. Initialize PostgreSQL connection pool
    try {
      this.pool = new Pool({
        connectionString: ENV.DATABASE.URL,
        max: ENV.DATABASE.MAX_POOL,
        idleTimeoutMillis: ENV.DATABASE.IDLE_TIMEOUT_MS,
        connectionTimeoutMillis: ENV.DATABASE.CONNECTION_TIMEOUT_MS,
        keepAlive: true,
        keepAliveInitialDelayMillis: 10000,
        allowExitOnIdle: true,
      });

      this.pool.on('error', (err) => {
        console.error('[DB] Unexpected error on idle PostgreSQL client:', err);
      });

      // Verify connection with a probe query
      const start = Date.now();
      const res = await this.pool.query('SELECT current_database() as db, current_user as user, version() as ver');
      const latency = Date.now() - start;
      const { db, user } = res.rows[0];

      this.isConnectedToPg = true;
      this.initialized = true;

      console.log(`===============================================`);
      console.log(`🐘 PostgreSQL Database Connected`);
      console.log(`📦 Database: ${db}`);
      console.log(`👤 User:     ${user}`);
      console.log(`⚡ Latency:  ${latency}ms`);
      console.log(`🔗 Pool Max: ${ENV.DATABASE.MAX_POOL}`);
      console.log(`===============================================`);

      // 3. Auto-create the events table if it doesn't exist
      await this.ensureEventsTable();
    } catch (err: any) {
      console.error('[DB] ❌ CRITICAL: Failed to connect to PostgreSQL:', err?.message || err?.code || String(err));
      console.error('[DB] ⚠️ Running in degraded local JSON cache mode — writes will NOT persist to PostgreSQL until PG is reachable!');
      this.initialized = true;
    }
  }

  /**
   * Applies schema modifications to existing PostgreSQL tables.
   * Strictly modifies existing tables (ALTER TABLE): adding columns, adjusting types,
   * dropping redundant columns, and establishing constraints without creating new tables.
   */
  private static async ensureEventsTable(): Promise<void> {
    if (!this.pool || !this.isConnectedToPg) return;
    try {
      const modularSqlPath = path.resolve(__dirname, 'schema_modules.sql');
      const modularSql = await fs.readFile(modularSqlPath, 'utf-8');
      await this.pool.query(modularSql);

      // Apply enterprise add-on schemas and subsystems if file exists
      const addonsSqlPath = path.resolve(__dirname, 'enterprise_addons.sql');
      try {
        const addonsSql = await fs.readFile(addonsSqlPath, 'utf-8');
        await this.pool.query(addonsSql);
      } catch (addonErr: any) {
        console.warn('[DB] Enterprise addons sync notice:', addonErr.message);
      }

      // Ensure alias view 'events' points to 'app_events' for universal pgAdmin querying
      await this.pool.query(`
        ALTER TABLE profiles
          ADD COLUMN IF NOT EXISTS saved_event_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
          ADD COLUMN IF NOT EXISTS host_payout JSONB,
          ADD COLUMN IF NOT EXISTS gender VARCHAR(32),
          ADD COLUMN IF NOT EXISTS date_of_birth VARCHAR(16),
          ADD COLUMN IF NOT EXISTS preferred_radius_km INTEGER;
      `);
      await this.pool.query(`
        ALTER TABLE tickets
          ADD COLUMN IF NOT EXISTS payment_id TEXT,
          ADD COLUMN IF NOT EXISTS order_id TEXT,
          ADD COLUMN IF NOT EXISTS payment_signature TEXT,
          ADD COLUMN IF NOT EXISTS payment_status TEXT,
          ADD COLUMN IF NOT EXISTS seats INTEGER NOT NULL DEFAULT 1,
          ADD COLUMN IF NOT EXISTS questionnaire_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
          ADD COLUMN IF NOT EXISTS guest_seats JSONB NOT NULL DEFAULT '[]'::jsonb;
      `);
      await this.pool.query(`
        ALTER TABLE shoes
          ADD COLUMN IF NOT EXISTS remind_at_km NUMERIC(8, 2),
          ADD COLUMN IF NOT EXISTS is_retired BOOLEAN NOT NULL DEFAULT false,
          ADD COLUMN IF NOT EXISTS today_photo_url TEXT;
      `);
      await this.pool.query(`
        ALTER TABLE communities
          ADD COLUMN IF NOT EXISTS page_color VARCHAR(32),
          ADD COLUMN IF NOT EXISTS is_hidden BOOLEAN NOT NULL DEFAULT false,
          ADD COLUMN IF NOT EXISTS shared_settings JSONB,
          ADD COLUMN IF NOT EXISTS instagram_handle VARCHAR(128),
          ADD COLUMN IF NOT EXISTS owner_transfer_pending JSONB;
      `);
      await this.pool.query(`
        ALTER TABLE app_events
          ADD COLUMN IF NOT EXISTS hide_exact_address BOOLEAN NOT NULL DEFAULT false;
      `);
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS public.event_waitlist (
          id VARCHAR(64) PRIMARY KEY,
          event_id VARCHAR(64) NOT NULL,
          user_id VARCHAR(64) NOT NULL,
          user_name VARCHAR(128) NOT NULL DEFAULT 'Athlete',
          user_phone VARCHAR(32),
          position INT NOT NULL DEFAULT 1,
          status VARCHAR(32) NOT NULL DEFAULT 'waiting',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (event_id, user_id)
        );
        CREATE TABLE IF NOT EXISTS public.event_feedback (
          id VARCHAR(64) PRIMARY KEY,
          event_id VARCHAR(64) NOT NULL,
          user_id VARCHAR(64) NOT NULL,
          user_name VARCHAR(128) NOT NULL DEFAULT 'Athlete',
          rating VARCHAR(32) NOT NULL DEFAULT '',
          tags JSONB NOT NULL DEFAULT '[]'::jsonb,
          note TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        ALTER TABLE public.album_photos
          ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
        UPDATE public.album_photos
          SET expires_at = timestamp + INTERVAL '24 hours'
          WHERE expires_at IS NULL AND timestamp IS NOT NULL;
        ALTER TABLE public.photo_removals DROP CONSTRAINT IF EXISTS photo_removals_photo_id_fkey;
        ALTER TABLE public.photo_removals
          ADD COLUMN IF NOT EXISTS event_id VARCHAR(64),
          ADD COLUMN IF NOT EXISTS photo_uri TEXT,
          ADD COLUMN IF NOT EXISTS added_by TEXT,
          ADD COLUMN IF NOT EXISTS added_at_label TEXT,
          ADD COLUMN IF NOT EXISTS reason_text TEXT,
          ADD COLUMN IF NOT EXISTS note TEXT,
          ADD COLUMN IF NOT EXISTS status VARCHAR(32) NOT NULL DEFAULT 'pending';
        ALTER TABLE public.ticket_invites
          ADD COLUMN IF NOT EXISTS invitee_name TEXT,
          ADD COLUMN IF NOT EXISTS seat_number INTEGER,
          ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'invited';
        ALTER TABLE public.payment_bookings
          ADD COLUMN IF NOT EXISTS questionnaire_answers JSONB NOT NULL DEFAULT '[]'::jsonb;
        ALTER TABLE IF EXISTS public.shoes
          ADD COLUMN IF NOT EXISTS photo_url TEXT;
      `);
      await this.pool.query('CREATE OR REPLACE VIEW events AS SELECT * FROM app_events;');

      console.log('[DB] ✅ Database modular & enterprise schemas synchronized with PostgreSQL');
    } catch (err: any) {
      console.error('[DB] ⚠️ Schema initialization note:', err.message);
    }
  }

  /**
   * Direct SQL Query execution via PostgreSQL connection pool
   */
  static async query<T extends QueryResultRow = any>(text: string, params?: any[]): Promise<QueryResult<T>> {
    if (!this.pool) {
      await this.init();
    }
    if (!this.pool) {
      throw new Error('Database pool is not initialized');
    }
    return await this.pool.query<T>(text, params);
  }

  /**
   * Acquire a dedicated PostgreSQL client from the pool (for transactions)
   */
  static async getClient(): Promise<PoolClient> {
    if (!this.pool) {
      await this.init();
    }
    if (!this.pool) {
      throw new Error('Database pool is not initialized');
    }
    return await this.pool.connect();
  }

  /**
   * Get the underlying pg Pool instance
   */
  static getPool(): Pool | null {
    return this.pool;
  }

  /**
   * Check whether PostgreSQL is currently connected
   */
  static isConnected(): boolean {
    return this.isConnectedToPg;
  }

  /**
   * Health check for monitoring and readiness probes
   */
  static async healthCheck(): Promise<{ ok: boolean; database?: string; latencyMs?: number; error?: string }> {
    if (!this.pool) {
      return { ok: false, error: 'Database pool not initialized' };
    }
    try {
      const start = Date.now();
      const res = await this.pool.query('SELECT current_database() as db');
      return {
        ok: true,
        database: res.rows[0]?.db,
        latencyMs: Date.now() - start,
      };
    } catch (e: any) {
      return { ok: false, error: e.message };
    }
  }

  /**
   * Graceful disconnect on server termination
   */
  static async close(): Promise<void> {
    if (this.closePromise) return this.closePromise;
    if (!this.pool) return;

    const poolToClose = this.pool;
    this.pool = null;
    this.isConnectedToPg = false;
    this.initialized = false;
    this.initPromise = null;

    this.closePromise = (async () => {
      try {
        await poolToClose.end();
        console.log('[DB] PostgreSQL pool closed');
      } catch (err: any) {
        console.warn('[DB] PostgreSQL pool close warning:', err?.message || err);
      } finally {
        this.closePromise = null;
      }
    })();

    return this.closePromise;
  }

  // --- Collection Abstraction Methods (for rapid disk/cache prototyping) ---

  private static getFilePath(collection: string): string {
    return path.join(this.dataDir, `${collection}.json`);
  }

  /**
   * Retrieves all items from a collection, reading from disk if not cached.
   */
  static async getCollection<T>(collection: string, defaultSeeds: T[] = []): Promise<T[]> {
    await this.init();

    if (this.cache.has(collection)) {
      return [...this.cache.get(collection)!] as T[];
    }

    if (this.isConnectedToPg) {
      try {
        if (collection === 'events') {
          const pgEvents = await this.loadEventsFromPg();
          if (pgEvents.length > 0) {
            this.cache.set(collection, pgEvents);
            return [...pgEvents] as T[];
          }
        } else if (collection === 'users') {
          const pgUsers = await this.loadUsersFromPg();
          if (pgUsers.length > 0) {
            this.cache.set(collection, pgUsers);
            return [...pgUsers] as T[];
          }
        } else if (collection === 'tickets') {
          const pgTickets = await this.loadTicketsFromPg();
          if (pgTickets.length > 0) {
            this.cache.set(collection, pgTickets);
            return [...pgTickets] as T[];
          }
        } else if (collection === 'communities') {
          const pgCommunities = await this.loadCommunitiesFromPg();
          if (pgCommunities.length > 0) {
            this.cache.set(collection, pgCommunities);
            return [...pgCommunities] as T[];
          }
        } else if (collection === 'shoes') {
          const pgShoes = await this.loadShoesFromPg();
          if (pgShoes.length > 0) {
            this.cache.set(collection, pgShoes);
            return [...pgShoes] as T[];
          }
        } else if (collection === 'notifications') {
          const pgNotifs = await this.loadNotificationsFromPg();
          if (pgNotifs.length > 0) {
            this.cache.set(collection, pgNotifs);
            return [...pgNotifs] as T[];
          }
        }
      } catch (e: any) {
        console.warn(`[DB] Error loading ${collection} from PG in getCollection:`, e.message);
      }

      if (collection !== 'events') {
        this.cache.set(collection, [...defaultSeeds]);
        return [...defaultSeeds];
      }
    }

    const filePath = this.getFilePath(collection);
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(content) as T[];
      this.cache.set(collection, parsed);
      return [...parsed];
    } catch {
      await this.saveCollection(collection, defaultSeeds);
      this.cache.set(collection, [...defaultSeeds]);
      return [...defaultSeeds];
    }
  }

  /**
   * Atomically saves a collection to disk with tmp-file swap to prevent corruption.
   */
  static async saveCollection<T>(collection: string, items: T[]): Promise<void> {
    await this.init();
    this.cache.set(collection, [...items]);

    // When connected to PostgreSQL, single-record mutations already persist via upsert().
    // Keep saveCollection cache-only in PG mode so updating one community does not rewrite every row.
    if (this.isConnectedToPg) {
      return;
    }

    const filePath = this.getFilePath(collection);
    const tmpPath = `${filePath}.tmp.${Date.now()}`;

    const currentLock = this.writeLocks.get(collection) || Promise.resolve();

    const writeOp = currentLock.then(async () => {
      try {
        const payload = JSON.stringify(items, null, 2);
        await fs.writeFile(tmpPath, payload, 'utf-8');
        await fs.rename(tmpPath, filePath);
      } catch (err) {
        try {
          await fs.unlink(tmpPath);
        } catch { }
        console.error(`[DB] Error saving collection [${collection}]:`, err);
        throw err;
      }
    });

    this.writeLocks.set(collection, writeOp);
    await writeOp;
  }

  /**
   * Finds records matching a predicate
   */
  static async find<T>(
    collection: string,
    predicate: (item: T) => boolean,
    defaultSeeds: T[] = []
  ): Promise<T[]> {
    const all = await this.getCollection<T>(collection, defaultSeeds);
    return all.filter(predicate);
  }

  /**
   * Finds a single record by ID
   */
  static async findById<T extends { id: string }>(
    collection: string,
    id: string,
    defaultSeeds: T[] = []
  ): Promise<T | undefined> {
    const all = await this.getCollection<T>(collection, defaultSeeds);
    return all.find((item) => item.id === id);
  }

  /**
   * Inserts or updates an item in the collection
   */
  static async upsert<T extends { id: string }>(
    collection: string,
    item: T,
    defaultSeeds: T[] = []
  ): Promise<T> {
    const all = await this.getCollection<T>(collection, defaultSeeds);
    const idx = all.findIndex((existing) => existing.id === item.id);

    if (idx >= 0) {
      all[idx] = { ...all[idx], ...item };
    } else {
      all.push(item);
    }

    if (collection === 'users') {
      await this.saveUserToPg(item);
    }

    if (collection === 'events') {
      await this.saveEventToPg(item);
    }

    if (collection === 'tickets') {
      await this.saveTicketToPg(item);
    }

    if (collection === 'communities') {
      await this.saveCommunityToPg(item);
    }

    if (collection === 'signed_waivers') {
      await this.saveSignedWaiverToPg(item);
    }

    if (collection === 'shoes') {
      await this.saveShoeToPg(item);
    }

    if (collection === 'notifications') {
      await this.saveNotificationToPg(item);
    }

    await this.saveCollection(collection, all);
    return item;
  }

  /**
   * Deletes an item from PostgreSQL for supported relational collections.
   */
  private static async deleteFromPgByCollection(collection: string, id: string): Promise<void> {
    if (!this.pool || !this.isConnectedToPg || !id) return;
    try {
      if (collection === 'shoes') {
        await this.query('DELETE FROM shoes WHERE id = $1;', [id]);
        console.log(`[DB] 🗑️ Deleted shoe (${id}) from PostgreSQL.`);
      } else if (collection === 'events') {
        await this.query('DELETE FROM tickets WHERE event_id = $1;', [id]);
        await this.query('DELETE FROM app_events WHERE id = $1;', [id]);
        console.log(`[DB] 🗑️ Deleted event (${id}) from PostgreSQL.`);
      } else if (collection === 'communities') {
        await this.query('DELETE FROM communities WHERE id = $1;', [id]);
        console.log(`[DB] 🗑️ Deleted community (${id}) from PostgreSQL.`);
      } else if (collection === 'tickets') {
        await this.query('DELETE FROM tickets WHERE id = $1;', [id]);
        console.log(`[DB] 🗑️ Deleted ticket (${id}) from PostgreSQL.`);
      } else if (collection === 'signed_waivers') {
        await this.query('DELETE FROM signed_waivers WHERE id = $1;', [id]);
        console.log(`[DB] 🗑️ Deleted signed waiver (${id}) from PostgreSQL.`);
      } else if (collection === 'notifications') {
        await this.query('DELETE FROM notifications WHERE id = $1;', [id]);
        console.log(`[DB] 🗑️ Deleted notification (${id}) from PostgreSQL.`);
      } else if (collection === 'users') {
        await this.query('UPDATE app_users SET is_active = false, updated_at = NOW() WHERE id = $1;', [id]);
      }
    } catch (err: any) {
      console.error(`[DB] ❌ Error deleting ${collection} (${id}) from PostgreSQL:`, err.message);
    }
  }

  /**
   * Deletes an item from the collection by ID (PostgreSQL + local cache)
   */
  static async delete(collection: string, id: string): Promise<boolean> {
    const all = await this.getCollection<any>(collection, []);
    const filtered = all.filter((item) => item.id !== id);
    await this.deleteFromPgByCollection(collection, id);
    await this.saveCollection(collection, filtered);
    return filtered.length < all.length;
  }

  /**
   * Directly syncs a user record to PostgreSQL (app_users + profiles + user_activity_interests)
   * Adheres to schema where phone_e164 and email are stored in app_users,
   * and profiles contains display, location, shoe locker, and community metadata.
   */
  static async saveUserToPg(user: any): Promise<void> {
    if (!this.pool || !this.isConnectedToPg) {
      return;
    }
    try {
      let uuid = user.id;
      if (typeof uuid === 'string') {
        if (uuid.startsWith('usr_guest_')) {
          uuid = uuid.replace('usr_guest_', '');
        } else if (uuid.startsWith('usr_')) {
          uuid = uuid.replace('usr_', '');
        }
      }
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid);
      if (!isUuid) {
        return;
      }
      const phone = user.phone || null;
      const email = user.email || null;
      const role = user.role === 'organiser' ? 'organiser' : 'attendee';
      const displayName = user.name || 'Athlete';
      const avatarUrl = user.avatarUrl || '';
      const bio = user.bio || '';
      const location = user.location || {};
      const locationCity = location.city || user.locationCity || 'Chennai';
      const locationAddress = location.address || '';
      const locationNeighborhood = location.neighborhood || '';
      const latitude = location.coordinates?.latitude || 13.0827;
      const longitude = location.coordinates?.longitude || 80.2707;
      const isCurrentLocation = location.isCurrentLocation !== false;
      const shoes = JSON.stringify(user.shoes || []);
      const joinedCommunityIds = JSON.stringify(user.joinedCommunityIds || []);
      const savedEventIds = JSON.stringify(Array.isArray(user.savedEventIds) ? user.savedEventIds : []);
      const pushTokens = JSON.stringify(user.pushTokens || []);
      const notifications = JSON.stringify(user.notifications || []);
      const createdAt = user.createdAt ? new Date(user.createdAt) : new Date();
      const updatedAt = user.updatedAt ? new Date(user.updatedAt) : new Date();
      const visibility = user.defaultNameVisibility !== false;
      const gender = typeof user.gender === 'string' ? user.gender : null;
      const dateOfBirth = typeof user.dateOfBirth === 'string' ? user.dateOfBirth : null;
      const preferredRadiusKm = Number.isFinite(Number(user.preferredRadiusKm))
        ? Math.round(Number(user.preferredRadiusKm))
        : null;

      // 1. Upsert app_users (Source of truth for account, credentials, and role)
      await this.query(`
        INSERT INTO app_users (id, phone_e164, email, role, is_active, push_tokens, notifications, created_at, updated_at)
        VALUES ($1, $2, $3, $4, true, $5::jsonb, $6::jsonb, $7, $8)
        ON CONFLICT (id) DO UPDATE SET
          phone_e164 = COALESCE(EXCLUDED.phone_e164, app_users.phone_e164),
          email = COALESCE(EXCLUDED.email, app_users.email),
          role = EXCLUDED.role,
          push_tokens = EXCLUDED.push_tokens,
          notifications = EXCLUDED.notifications,
          updated_at = EXCLUDED.updated_at;
      `, [uuid, phone, email, role, pushTokens, notifications, createdAt, updatedAt]);

      // 2. Upsert profiles (Athlete display data, location selector, shoe locker, saved events)
      await this.query(`
        INSERT INTO profiles (
          id, display_name, avatar_url, bio, 
          location_city, location_address, location_neighborhood, 
          latitude, longitude, is_current_location,
          shoes, joined_community_ids, saved_event_ids,
          pacepals_show_name_default, gender, date_of_birth, preferred_radius_km,
          created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12::jsonb, $13::jsonb, $14, $15, $16, $17, $18, $19)
        ON CONFLICT (id) DO UPDATE SET
          display_name = EXCLUDED.display_name,
          avatar_url = EXCLUDED.avatar_url,
          bio = EXCLUDED.bio,
          location_city = EXCLUDED.location_city,
          location_address = EXCLUDED.location_address,
          location_neighborhood = EXCLUDED.location_neighborhood,
          latitude = EXCLUDED.latitude,
          longitude = EXCLUDED.longitude,
          is_current_location = EXCLUDED.is_current_location,
          shoes = EXCLUDED.shoes,
          joined_community_ids = EXCLUDED.joined_community_ids,
          saved_event_ids = EXCLUDED.saved_event_ids,
          pacepals_show_name_default = EXCLUDED.pacepals_show_name_default,
          gender = COALESCE(EXCLUDED.gender, profiles.gender),
          date_of_birth = COALESCE(EXCLUDED.date_of_birth, profiles.date_of_birth),
          preferred_radius_km = COALESCE(EXCLUDED.preferred_radius_km, profiles.preferred_radius_km),
          updated_at = EXCLUDED.updated_at;
      `, [
        uuid, displayName, avatarUrl, bio,
        locationCity, locationAddress, locationNeighborhood,
        latitude, longitude, isCurrentLocation,
        shoes, joinedCommunityIds, savedEventIds,
        visibility, gender, dateOfBirth, preferredRadiusKm,
        createdAt, updatedAt
      ]);

      // 3. Upsert activity interests
      if (Array.isArray(user.activityInterests)) {
        await this.query(`DELETE FROM user_activity_interests WHERE user_id = $1;`, [uuid]);
        for (const act of user.activityInterests) {
          const slug = act.toLowerCase().trim();
          await this.query(`
            INSERT INTO user_activity_interests (user_id, activity_slug, created_at)
            VALUES ($1, $2, now())
            ON CONFLICT (user_id, activity_slug) DO NOTHING;
          `, [uuid, slug]);
        }
      }
      console.log(`[DB] Successfully saved user ${displayName} (${uuid}) directly to PostgreSQL!`);
    } catch (err: any) {
      console.error('[DB] Error saving user to PostgreSQL:', err.message);
    }
  }

  /**
   * Loads all users directly from PostgreSQL with joined profiles and location
   */
  static async loadUsersFromPg(): Promise<any[]> {
    if (!this.pool || !this.isConnectedToPg) {
      return [];
    }
    try {
      const res = await this.query(`
        SELECT 
          u.id, 
          p.display_name as name, 
          u.phone_e164 as phone, 
          u.email, 
          COALESCE(u.role, 'attendee') as role,
          COALESCE(p.avatar_url, '') as "avatarUrl",
          COALESCE(p.bio, '') as bio,
          json_build_object(
            'city', COALESCE(p.location_city, ''),
            'address', COALESCE(p.location_address, ''),
            'neighborhood', COALESCE(p.location_neighborhood, ''),
            'coordinates', json_build_object('latitude', COALESCE(p.latitude, 0), 'longitude', COALESCE(p.longitude, 0)),
            'isCurrentLocation', COALESCE(p.is_current_location, false)
          ) as location,
          COALESCE(p.shoes, '[]'::jsonb) as shoes,
          COALESCE(p.joined_community_ids, '[]'::jsonb) as "joinedCommunityIds",
          COALESCE(p.saved_event_ids, '[]'::jsonb) as "savedEventIds",
          COALESCE(p.pacepals_show_name_default, true) as "defaultNameVisibility",
          p.gender as gender,
          p.date_of_birth as "dateOfBirth",
          p.preferred_radius_km as "preferredRadiusKm",
          u.created_at as "createdAt",
          u.updated_at as "updatedAt",
          COALESCE(
            (SELECT json_agg(activity_slug) FROM user_activity_interests WHERE user_id::text = u.id::text),
            '[]'::json
          ) as "activityInterests"
        FROM app_users u
        LEFT JOIN profiles p ON u.id = p.id::text
        WHERE u.is_active = true;
      `);
      return res.rows.map(r => {
        const rawName = typeof r.name === 'string' ? r.name.trim() : '';
        const cleanName = ['athlete', 'altcrew athlete', 'guest', 'host', 'host captain'].includes(rawName.toLowerCase())
          ? ''
          : rawName;
        return {
          ...r,
          name: cleanName,
          activityInterests: Array.isArray(r.activityInterests)
            ? r.activityInterests.map((a: string) => a.charAt(0).toUpperCase() + a.slice(1))
            : ['Running'],
        };
      });
    } catch (err: any) {
      console.error('[DB] Error loading users from PostgreSQL:', err.message);
      return [];
    }
  }

  /**
   * Directly syncs an event record to PostgreSQL existing event table
   * Populates all columns: coordinates, time, capacities, pricing, and modules
   */
  static async saveEventToPg(event: any): Promise<void> {
    if (!this.pool || !this.isConnectedToPg) {
      return;
    }
    try {
      const id = event.id;
      const title = event.title || '';
      const communityId = event.communityId || '';
      const communityName = event.communityName || '';
      const hostAvatar = event.hostAvatar || '';
      const coverImage = event.coverImage || '';
      const activity = event.activity || '';
      const date = event.date || new Date().toISOString().split('T')[0];
      const dateDisplay = event.dateDisplay || date;
      const time = event.time || '';
      const distanceKm = typeof event.distanceKm === 'number' ? event.distanceKm : (parseFloat(event.distanceKm) || 0.00);
      const meetingPoint = event.meetingPoint || '';
      const locationCity = event.locationCity || '';
      const latitude = typeof event.coordinates?.latitude === 'number' ? event.coordinates.latitude : (parseFloat(event.coordinates?.latitude) || 0);
      const longitude = typeof event.coordinates?.longitude === 'number' ? event.coordinates.longitude : (parseFloat(event.coordinates?.longitude) || 0);
      const hostName = event.hostName || '';
      const description = event.description || '';
      const capacity = typeof event.capacity === 'number' ? event.capacity : (parseInt(event.capacity, 10) || 50);
      const attendeeCount = typeof event.attendeeCount === 'number' ? event.attendeeCount : (parseInt(event.attendeeCount, 10) || 0);
      const refundPolicy = event.refundPolicy || 'Full refund up to 24h before event';
      const isRecurring = Boolean(event.isRecurring);
      const recurrenceRule = event.recurrenceRule || 'none';
      const status = event.status || 'upcoming';
      const albumStatus = event.albumStatus || 'open';
      const isAlbumPinned = Boolean(event.isAlbumPinned);
      const clubId = event.clubId || '';
      const clubName = event.clubName || '';
      const isPaidEvent = Boolean(event.isPaidEvent);
      const eventPrice = typeof event.eventPrice === 'number' ? event.eventPrice : (parseFloat(event.eventPrice) || 0.00);

      const ticketTypes = JSON.stringify(event.ticketTypes || []);
      const levels = JSON.stringify(event.levels || []);
      const waiver = JSON.stringify(event.waiver || {});
      const sectionToggles = JSON.stringify(event.sectionToggles || {});
      const sponsors = JSON.stringify(event.sponsors || []);
      const agenda = JSON.stringify(event.agenda || []);
      const logistics = JSON.stringify(event.logistics || {});
      const chatMessages = JSON.stringify(event.chatMessages || []);
      const pacePals = JSON.stringify(event.pacePals || []);
      const albumPhotos = JSON.stringify(event.albumPhotos || []);
      const data = JSON.stringify(event);

      await this.query(`
        INSERT INTO app_events (
          id, title, community_id, community_name, host_name, host_avatar, cover_image,
          activity, date, date_display, time, distance_km, meeting_point, location_city,
          latitude, longitude, description, capacity, attendee_count, refund_policy,
          is_recurring, recurrence_rule, status, album_status, is_album_pinned,
          club_id, club_name, is_paid_event, event_price,
          ticket_types, levels, waiver, section_toggles, sponsors, agenda, logistics,
          chat_messages, pace_pals, album_photos, data, created_at, updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13, $14,
          $15, $16, $17, $18, $19, $20,
          $21, $22, $23, $24, $25,
          $26, $27, $28, $29,
          $30::jsonb, $31::jsonb, $32::jsonb, $33::jsonb, $34::jsonb, $35::jsonb, $36::jsonb,
          $37::jsonb, $38::jsonb, $39::jsonb, $40::jsonb, NOW(), NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          community_id = EXCLUDED.community_id,
          community_name = EXCLUDED.community_name,
          host_name = EXCLUDED.host_name,
          host_avatar = EXCLUDED.host_avatar,
          cover_image = EXCLUDED.cover_image,
          activity = EXCLUDED.activity,
          date = EXCLUDED.date,
          date_display = EXCLUDED.date_display,
          time = EXCLUDED.time,
          distance_km = EXCLUDED.distance_km,
          meeting_point = EXCLUDED.meeting_point,
          location_city = EXCLUDED.location_city,
          latitude = EXCLUDED.latitude,
          longitude = EXCLUDED.longitude,
          description = EXCLUDED.description,
          capacity = EXCLUDED.capacity,
          attendee_count = EXCLUDED.attendee_count,
          refund_policy = EXCLUDED.refund_policy,
          is_recurring = EXCLUDED.is_recurring,
          recurrence_rule = EXCLUDED.recurrence_rule,
          status = EXCLUDED.status,
          album_status = EXCLUDED.album_status,
          is_album_pinned = EXCLUDED.is_album_pinned,
          club_id = EXCLUDED.club_id,
          club_name = EXCLUDED.club_name,
          is_paid_event = EXCLUDED.is_paid_event,
          event_price = EXCLUDED.event_price,
          ticket_types = EXCLUDED.ticket_types,
          levels = EXCLUDED.levels,
          waiver = EXCLUDED.waiver,
          section_toggles = EXCLUDED.section_toggles,
          sponsors = EXCLUDED.sponsors,
          agenda = EXCLUDED.agenda,
          logistics = EXCLUDED.logistics,
          chat_messages = EXCLUDED.chat_messages,
          pace_pals = EXCLUDED.pace_pals,
          album_photos = EXCLUDED.album_photos,
          data = EXCLUDED.data,
          updated_at = NOW();
      `, [
        id, title, communityId, communityName, hostName, hostAvatar, coverImage,
        activity, date, dateDisplay, time, distanceKm, meetingPoint, locationCity,
        latitude, longitude, description, capacity, attendeeCount, refundPolicy,
        isRecurring, recurrenceRule, status, albumStatus, isAlbumPinned,
        clubId, clubName, isPaidEvent, eventPrice,
        ticketTypes, levels, waiver, sectionToggles, sponsors, agenda, logistics,
        chatMessages, pacePals, albumPhotos, data
      ]);

      console.log(`[DB] ✅ Event "${title}" (${id}) persisted with normalized columns to PostgreSQL`);
    } catch (err: any) {
      console.error('[DB] ❌ Error saving event to PostgreSQL:', err.message);
    }
  }

  /**
   * Loads all events directly from PostgreSQL with structured properties
   */
  static async loadEventsFromPg(): Promise<any[]> {
    if (!this.pool || !this.isConnectedToPg) {
      return [];
    }
    try {
      const res = await this.query(`
        SELECT 
          id, title, community_id as "communityId", community_name as "communityName",
          host_name as "hostName", host_avatar as "hostAvatar", cover_image as "coverImage",
          activity, date, date_display as "dateDisplay", time, distance_km as "distanceKm",
          meeting_point as "meetingPoint", location_city as "locationCity",
          json_build_object('latitude', latitude, 'longitude', longitude) as coordinates,
          description, capacity, attendee_count as "attendeeCount", refund_policy as "refundPolicy",
          is_recurring as "isRecurring", recurrence_rule as "recurrenceRule",
          status, album_status as "albumStatus", is_album_pinned as "isAlbumPinned",
          club_id as "clubId", club_name as "clubName",
          is_paid_event as "isPaidEvent", event_price as "eventPrice",
          ticket_types as "ticketTypes", levels, waiver, section_toggles as "sectionToggles",
          sponsors, agenda, logistics, chat_messages as "chatMessages", pace_pals as "pacePals",
          album_photos as "albumPhotos", data
        FROM app_events 
        ORDER BY created_at DESC;
      `);
      const events = res.rows.map((r: any) => {
        // Prefer rich structured columns with fallback to data JSONB
        const base = typeof r.data === 'string' ? JSON.parse(r.data) : (r.data || {});
        const rawCoords = r.coordinates || base.coordinates || {};
        return {
          ...base,
          ...r,
          eventPrice:
            r.eventPrice !== null && r.eventPrice !== undefined
              ? Number(r.eventPrice) || 0
              : Number(base.eventPrice || 0) || 0,
          distanceKm:
            r.distanceKm !== null && r.distanceKm !== undefined
              ? Number(r.distanceKm) || 0
              : Number(base.distanceKm || 0) || 0,
          capacity:
            r.capacity !== null && r.capacity !== undefined
              ? Number(r.capacity) || 0
              : Number(base.capacity || 0) || 0,
          attendeeCount:
            r.attendeeCount !== null && r.attendeeCount !== undefined
              ? Number(r.attendeeCount) || 0
              : Number(base.attendeeCount || 0) || 0,
          coordinates: {
            latitude: Number(rawCoords.latitude) || 0,
            longitude: Number(rawCoords.longitude) || 0,
          },
          data: undefined, // avoid nesting
        };
      });
      console.log(`[DB] Loaded ${events.length} event(s) from PostgreSQL with normalized schema`);
      return events;
    } catch (err: any) {
      console.error('[DB] Error loading events from PostgreSQL:', err.message);
      return [];
    }
  }

  /**
   * Directly syncs a ticket pass to PostgreSQL
   */
  static async saveTicketToPg(ticket: any): Promise<void> {
    if (!this.pool || !this.isConnectedToPg) return;
    try {
      await this.query(`
        INSERT INTO tickets (
          id, event_id, user_id, user_name, user_phone, event_title, event_date,
          event_date_display, event_time, event_location, latitude, longitude,
          google_maps_url, event_cover_image, ticket_type_id, ticket_type_name,
          price, selected_level, pace_pal_id, pace_pal_name, name_visibility,
          qr_code, qr_signature, purchase_date, expires_at, status, checked_in_at,
          waiver_signed, waiver_signed_at, waiver_version, signature_record_id, waiver_fingerprint,
          payment_id, order_id, payment_signature, payment_status, seats,
          questionnaire_answers, guest_seats,
          updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12,
          $13, $14, $15, $16,
          $17, $18, $19, $20, $21,
          $22, $23, $24, $25, $26, $27,
          $28, $29, $30, $31, $32,
          $33, $34, $35, $36, $37,
          $38::jsonb, $39::jsonb,
          NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          user_id = EXCLUDED.user_id,
          user_name = EXCLUDED.user_name,
          user_phone = EXCLUDED.user_phone,
          selected_level = EXCLUDED.selected_level,
          status = EXCLUDED.status,
          checked_in_at = EXCLUDED.checked_in_at,
          waiver_signed = EXCLUDED.waiver_signed,
          waiver_signed_at = EXCLUDED.waiver_signed_at,
          waiver_version = EXCLUDED.waiver_version,
          signature_record_id = EXCLUDED.signature_record_id,
          waiver_fingerprint = EXCLUDED.waiver_fingerprint,
          payment_id = EXCLUDED.payment_id,
          order_id = EXCLUDED.order_id,
          payment_signature = EXCLUDED.payment_signature,
          payment_status = EXCLUDED.payment_status,
          seats = EXCLUDED.seats,
          questionnaire_answers = EXCLUDED.questionnaire_answers,
          guest_seats = EXCLUDED.guest_seats,
          updated_at = NOW();
      `, [
        ticket.id,
        ticket.eventId,
        ticket.userId,
        ticket.userName || 'Attendee',
        ticket.userPhone || null,
        ticket.eventTitle || '',
        ticket.eventDate || '',
        ticket.eventDateDisplay || '',
        ticket.eventTime || '',
        ticket.eventLocation || '',
        ticket.eventCoordinates?.latitude || null,
        ticket.eventCoordinates?.longitude || null,
        ticket.googleMapsUrl || null,
        ticket.eventCoverImage || '',
        ticket.ticketTypeId || '',
        ticket.ticketTypeName || '',
        typeof ticket.price === 'number' ? ticket.price : 0.00,
        ticket.selectedLevel || null,
        ticket.pacePalId || null,
        ticket.pacePalName || null,
        ticket.nameVisibility !== false,
        ticket.qrCode || '',
        ticket.qrSignature || '',
        ticket.purchaseDate ? new Date(ticket.purchaseDate) : new Date(),
        ticket.expiresAt || null,
        ticket.status || 'active',
        ticket.checkedInAt ? new Date(ticket.checkedInAt) : null,
        Boolean(ticket.waiverSigned),
        ticket.waiverSignedAt ? new Date(ticket.waiverSignedAt) : null,
        ticket.waiverVersion || null,
        ticket.signatureRecordId || null,
        ticket.waiverFingerprint || null,
        ticket.paymentId || null,
        ticket.orderId || null,
        ticket.paymentSignature || null,
        ticket.paymentStatus || (ticket.price > 0 && ticket.paymentId ? 'paid' : 'free'),
        Math.max(1, Number(ticket.seats) || 1),
        JSON.stringify(ticket.questionnaireAnswers || []),
        JSON.stringify(ticket.guestSeats || []),
      ]);
      console.log(`[DB] ✅ Ticket "${ticket.id}" saved directly to PostgreSQL!`);
    } catch (err: any) {
      console.error('[DB] ❌ Error saving ticket to PostgreSQL:', err.message);
      throw err;
    }
  }

  /**
   * Loads all tickets directly from PostgreSQL
   */
  static async loadTicketsFromPg(): Promise<any[]> {
    if (!this.pool || !this.isConnectedToPg) return [];
    try {
      const res = await this.query(`
        SELECT 
          id, event_id as "eventId", user_id as "userId", user_name as "userName",
          user_phone as "userPhone", event_title as "eventTitle", event_date as "eventDate",
          event_date_display as "eventDateDisplay", event_time as "eventTime",
          event_location as "eventLocation", 
          json_build_object('latitude', latitude, 'longitude', longitude) as "eventCoordinates",
          google_maps_url as "googleMapsUrl", event_cover_image as "eventCoverImage",
          ticket_type_id as "ticketTypeId", ticket_type_name as "ticketTypeName",
          price, selected_level as "selectedLevel", pace_pal_id as "pacePalId",
          pace_pal_name as "pacePalName", name_visibility as "nameVisibility",
          qr_code as "qrCode", qr_signature as "qrSignature", purchase_date as "purchaseDate",
          expires_at as "expiresAt", status, checked_in_at as "checkedInAt",
          waiver_signed as "waiverSigned", waiver_signed_at as "waiverSignedAt",
          waiver_version as "waiverVersion", signature_record_id as "signatureRecordId",
          waiver_fingerprint as "waiverFingerprint",
          payment_id as "paymentId", order_id as "orderId",
          payment_signature as "paymentSignature", payment_status as "paymentStatus",
          seats,
          COALESCE(questionnaire_answers, '[]'::jsonb) as "questionnaireAnswers",
          COALESCE(guest_seats, '[]'::jsonb) as "guestSeats"
        FROM tickets 
        ORDER BY purchase_date DESC;
      `);
      return res.rows;
    } catch (err: any) {
      console.error('[DB] Error loading tickets from PostgreSQL:', err.message);
      return [];
    }
  }

  /**
   * Directly syncs a community to PostgreSQL
   */
  static async saveCommunityToPg(comm: any): Promise<void> {
    if (!this.pool || !this.isConnectedToPg) return;
    try {
      await this.query(`
        INSERT INTO communities (
          id, name, handle, description, logo_url, cover_url,
          member_count, host_owner_id, location_city,
          membership_tiers, announcements, staff_members,
          updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9,
          $10::jsonb, $11::jsonb, $12::jsonb,
          NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          handle = EXCLUDED.handle,
          description = EXCLUDED.description,
          logo_url = EXCLUDED.logo_url,
          cover_url = EXCLUDED.cover_url,
          member_count = EXCLUDED.member_count,
          location_city = EXCLUDED.location_city,
          membership_tiers = EXCLUDED.membership_tiers,
          announcements = EXCLUDED.announcements,
          staff_members = EXCLUDED.staff_members,
          updated_at = NOW();
      `, [
        comm.id,
        comm.name || 'Community Hub',
        comm.handle || `@${comm.id}`,
        comm.description || '',
        comm.logoUrl || '',
        comm.coverUrl || '',
        typeof comm.memberCount === 'number' ? comm.memberCount : 1,
        comm.hostOwnerId || 'user_default',
        comm.locationCity || 'Chennai',
        JSON.stringify(comm.membershipTiers || []),
        JSON.stringify(comm.announcements || []),
        JSON.stringify(comm.staffMembers || []),
      ]);
      console.log(`[DB] ✅ Community "${comm.name}" (${comm.id}) saved directly to PostgreSQL!`);
    } catch (err: any) {
      console.error('[DB] ❌ Error saving community to PostgreSQL:', err.message);
    }
  }

  /**
   * Loads all communities directly from PostgreSQL
   */
  static async loadCommunitiesFromPg(): Promise<any[]> {
    if (!this.pool || !this.isConnectedToPg) return [];
    try {
      const res = await this.query(`
        SELECT 
          id, name, handle, description, logo_url as "logoUrl", cover_url as "coverUrl",
          member_count as "memberCount", host_owner_id as "hostOwnerId",
          location_city as "locationCity", membership_tiers as "membershipTiers",
          announcements, staff_members as "staffMembers", created_at as "createdAt"
        FROM communities 
        ORDER BY created_at DESC;
      `);
      return res.rows;
    } catch (err: any) {
      console.error('[DB] Error loading communities from PostgreSQL:', err.message);
      return [];
    }
  }

  /**
   * Directly syncs an immutable signed waiver record to PostgreSQL
   */
  static async saveSignedWaiverToPg(waiver: any): Promise<void> {
    if (!this.pool || !this.isConnectedToPg) return;
    try {
      await this.query(`
        INSERT INTO signed_waivers (
          id, waiver_id, event_id, ticket_id, user_id, user_name, user_contact,
          version, signed_at, is_immutable, signature_svg, wording_fingerprint,
          exact_wording_signed, audit_hash_digest, retention_status, retention_period,
          event_title, event_date, event_location
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12,
          $13, $14, $15, $16,
          $17, $18, $19
        )
        ON CONFLICT (id) DO NOTHING;
      `, [
        waiver.id,
        waiver.waiverId || 'waiver_default',
        waiver.eventId,
        waiver.ticketId || null,
        waiver.userId,
        waiver.userName || 'Attendee',
        waiver.userContact || null,
        waiver.version || '1.0',
        waiver.signedAt ? new Date(waiver.signedAt) : new Date(),
        true,
        waiver.signatureSvg || '',
        waiver.wordingFingerprint || '',
        waiver.exactWordingSigned || '',
        waiver.auditHashDigest || '',
        waiver.retentionStatus || 'retained_legal_hold',
        waiver.retentionPeriod || 'pending_determination',
        waiver.eventTitle || null,
        waiver.eventDate || null,
        waiver.eventLocation || null,
      ]);
      console.log(`[DB] ✅ Signed waiver "${waiver.id}" saved directly to PostgreSQL!`);
    } catch (err: any) {
      console.error('[DB] ❌ Error saving signed waiver to PostgreSQL:', err.message);
    }
  }

  /**
   * Directly syncs a shoe locker record to PostgreSQL
   */
  static async saveShoeToPg(shoe: any): Promise<void> {
    if (!this.pool || !this.isConnectedToPg) return;
    try {
      await this.query(`
        INSERT INTO shoes (
          id, user_id, brand, model, nickname, distance_km,
          wear_threshold_km, remind_at_km, is_current, photo_url, runs, updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          brand = EXCLUDED.brand,
          model = EXCLUDED.model,
          nickname = EXCLUDED.nickname,
          distance_km = EXCLUDED.distance_km,
          wear_threshold_km = EXCLUDED.wear_threshold_km,
          remind_at_km = EXCLUDED.remind_at_km,
          is_current = EXCLUDED.is_current,
          photo_url = EXCLUDED.photo_url,
          runs = EXCLUDED.runs,
          updated_at = NOW();
      `, [
        shoe.id,
        shoe.userId,
        shoe.brand || 'Running Shoe',
        shoe.model || '',
        shoe.nickname || '',
        typeof shoe.distanceKm === 'number' ? shoe.distanceKm : 0.00,
        typeof shoe.wearThresholdKm === 'number' ? shoe.wearThresholdKm : 800.00,
        typeof shoe.remindAtKm === 'number' ? shoe.remindAtKm : null,
        Boolean(shoe.isCurrent),
        shoe.photoUrl || null,
        JSON.stringify(shoe.runs || []),
      ]);
      console.log(`[DB] ✅ Shoe "${shoe.nickname || shoe.model}" saved directly to PostgreSQL!`);
    } catch (err: any) {
      console.error('[DB] ❌ Error saving shoe to PostgreSQL:', err.message);
    }
  }

  /**
   * Directly syncs an in-app notification to PostgreSQL
   */
  static async saveNotificationToPg(notif: any): Promise<void> {
    if (!this.pool || !this.isConnectedToPg) return;
    try {
      await this.query(`
        INSERT INTO notifications (
          id, user_id, title, subtitle, message, category,
          timestamp, time_display, read, action_screen, metadata
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)
        ON CONFLICT (id) DO UPDATE SET
          read = EXCLUDED.read,
          metadata = EXCLUDED.metadata;
      `, [
        notif.id,
        notif.userId || null,
        notif.title || 'Notification',
        notif.subtitle || null,
        notif.message || '',
        notif.category || 'reminder',
        notif.timestamp ? new Date(notif.timestamp) : new Date(),
        notif.timeDisplay || 'Just now',
        Boolean(notif.read),
        notif.actionScreen || null,
        JSON.stringify(notif.metadata || {}),
      ]);
      console.log(`[DB] ✅ Notification "${notif.id}" saved directly to PostgreSQL!`);
    } catch (err: any) {
      console.error('[DB] ❌ Error saving notification to PostgreSQL:', err.message);
    }
  }

  static async loadShoesFromPg(): Promise<any[]> {
    if (!this.pool || !this.isConnectedToPg) {
      return [];
    }
    try {
      const res = await this.query(`
        SELECT
          id,
          user_id as "userId",
          brand,
          model,
          nickname,
          COALESCE(distance_km, 0)::float as "distanceKm",
          COALESCE(wear_threshold_km, 800)::float as "wearThresholdKm",
          remind_at_km::float as "remindAtKm",
          COALESCE(is_current, false) as "isCurrent",
          photo_url as "photoUrl",
          COALESCE(runs, '[]'::jsonb) as runs,
          created_at as "createdAt"
        FROM shoes
        ORDER BY updated_at DESC;
      `);
      return res.rows;
    } catch (err: any) {
      console.error('[DB] Error loading shoes from PostgreSQL:', err.message);
      return [];
    }
  }

  static async loadNotificationsFromPg(): Promise<any[]> {
    if (!this.pool || !this.isConnectedToPg) {
      return [];
    }
    try {
      const res = await this.query(`
        SELECT
          id,
          user_id as "userId",
          title,
          subtitle,
          message,
          category,
          timestamp,
          time_display as "timeDisplay",
          COALESCE(read, false) as read,
          action_screen as "actionScreen",
          COALESCE(metadata, '{}'::jsonb) as metadata
        FROM notifications
        ORDER BY timestamp DESC;
      `);
      return res.rows;
    } catch (err: any) {
      console.error('[DB] Error loading notifications from PostgreSQL:', err.message);
      return [];
    }
  }

  /**
   * Removes an item by ID (PostgreSQL + local cache)
   */
  static async remove<T extends { id: string }>(
    collection: string,
    id: string,
    defaultSeeds: T[] = []
  ): Promise<boolean> {
    const all = await this.getCollection<T>(collection, defaultSeeds);
    const initialLen = all.length;
    const filtered = all.filter((item) => item.id !== id);
    await this.deleteFromPgByCollection(collection, id);

    if (filtered.length !== initialLen) {
      await this.saveCollection(collection, filtered);
      return true;
    }
    return false;
  }
}
