-- ==============================================================================
-- ALT CREW ATHLETIC PLATFORM — MODULAR BACKEND DATABASE SCHEMA
-- Target: PostgreSQL 15+ / 16 (Native, Docker, Supabase, or Cloud PostgreSQL)
-- Architecture: Matches all 8 Backend Service Modules in server/src/modules
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 0. EXTENSIONS & PREREQUISITES
-- ------------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";      -- gen_random_uuid(), digest(), hmac()
CREATE EXTENSION IF NOT EXISTS "citext";        -- Case-insensitive emails & handles

-- Generic updated_at trigger function
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ==============================================================================
-- MODULE 1: AUTHENTICATION & ATHLETE PROFILES (server/src/modules/auth)
-- ==============================================================================

-- 1.1 Core App Users (Identity, credentials, and roles)
CREATE TABLE IF NOT EXISTS app_users (
  id                  VARCHAR(64) PRIMARY KEY,              -- UUID or custom unique user ID
  phone_e164          VARCHAR(32),                          -- E.164 format (+919876543210)
  email               CITEXT UNIQUE,                        -- Case-insensitive email
  role                VARCHAR(32) NOT NULL DEFAULT 'attendee', -- 'attendee' | 'organiser'
  is_active           BOOLEAN NOT NULL DEFAULT true,
  push_tokens         JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Array of Expo/FCM push tokens
  notifications       JSONB NOT NULL DEFAULT '[]'::jsonb,   -- In-app notifications cache
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_users_phone ON app_users(phone_e164);
CREATE INDEX IF NOT EXISTS idx_app_users_email ON app_users(email);
CREATE INDEX IF NOT EXISTS idx_app_users_role ON app_users(role);

-- 1.2 Athlete Profiles (Display information, location, shoe locker, community IDs)
CREATE TABLE IF NOT EXISTS profiles (
  id                          VARCHAR(64) PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
  display_name                VARCHAR(128) NOT NULL DEFAULT 'Athlete',
  avatar_url                  TEXT DEFAULT '',
  bio                         TEXT DEFAULT '',
  location_city               VARCHAR(100) DEFAULT 'Chennai',
  location_address            TEXT DEFAULT '',
  location_neighborhood       VARCHAR(100) DEFAULT '',
  latitude                    DOUBLE PRECISION DEFAULT 13.0827,
  longitude                   DOUBLE PRECISION DEFAULT 80.2707,
  is_current_location         BOOLEAN DEFAULT true,
  shoes                       JSONB NOT NULL DEFAULT '[]'::jsonb,
  joined_community_ids        JSONB NOT NULL DEFAULT '[]'::jsonb,
  pacepals_show_name_default  BOOLEAN NOT NULL DEFAULT true,
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_city ON profiles(location_city);
CREATE INDEX IF NOT EXISTS idx_profiles_coords ON profiles(latitude, longitude);

-- 1.3 Athlete Activity Interests (Many-to-Many interests: Running, Cycling, Trail Running, etc.)
CREATE TABLE IF NOT EXISTS user_activity_interests (
  user_id             VARCHAR(64) NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  activity_slug       VARCHAR(64) NOT NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, activity_slug)
);

CREATE INDEX IF NOT EXISTS idx_user_activity_slug ON user_activity_interests(activity_slug);

-- 1.4 OTP Authentication Sessions (Transient verification state)
CREATE TABLE IF NOT EXISTS otp_sessions (
  contact             VARCHAR(128) PRIMARY KEY,             -- Phone number or email
  contact_type        VARCHAR(16) NOT NULL,                 -- 'phone' | 'email'
  hashed_otp          VARCHAR(255) NOT NULL,
  salt                VARCHAR(64) NOT NULL,
  expires_at          BIGINT NOT NULL,                      -- Unix epoch milliseconds
  attempts            INT NOT NULL DEFAULT 0,
  last_sent_at        BIGINT NOT NULL DEFAULT 0,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ==============================================================================
-- MODULE 2: EVENTS & SESSIONS (server/src/modules/events)
-- ==============================================================================

-- 2.1 Athletic Events & Gatherings
CREATE TABLE IF NOT EXISTS app_events (
  id                  VARCHAR(64) PRIMARY KEY,              -- e.g. 'evt_1791629324905'
  title               VARCHAR(255) NOT NULL,
  community_id        VARCHAR(64) NOT NULL,
  community_name      VARCHAR(128) NOT NULL DEFAULT 'Alt Crew Athletic Club',
  host_name           VARCHAR(128) NOT NULL,
  host_avatar         TEXT DEFAULT '',
  cover_image         TEXT DEFAULT '',
  activity            VARCHAR(64) NOT NULL DEFAULT 'Running', -- 'Running' | 'Cycling' | 'Trekking' etc.
  date                VARCHAR(32) NOT NULL,                 -- 'YYYY-MM-DD'
  date_display        VARCHAR(64) NOT NULL,                 -- 'Sun, 18 Oct'
  time                VARCHAR(32) NOT NULL,                 -- '06:00 AM'
  distance_km         NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
  meeting_point       TEXT NOT NULL,
  location_city       VARCHAR(100) NOT NULL DEFAULT 'Chennai',
  latitude            DOUBLE PRECISION NOT NULL DEFAULT 13.0827,
  longitude           DOUBLE PRECISION NOT NULL DEFAULT 80.2707,
  description         TEXT NOT NULL DEFAULT '',
  capacity            INT NOT NULL DEFAULT 50,
  attendee_count      INT NOT NULL DEFAULT 0,
  refund_policy       TEXT NOT NULL DEFAULT 'Full refund up to 24h before event',
  is_recurring        BOOLEAN NOT NULL DEFAULT false,
  recurrence_rule     VARCHAR(32) DEFAULT 'none',           -- 'none' | 'weekly'
  status              VARCHAR(32) NOT NULL DEFAULT 'upcoming', -- 'draft' | 'upcoming' | 'ongoing' | 'completed' | 'cancelled'
  album_status        VARCHAR(32) NOT NULL DEFAULT 'open',  -- 'open' | 'closed'
  is_album_pinned     BOOLEAN NOT NULL DEFAULT false,
  club_id             VARCHAR(64) DEFAULT '',
  club_name           VARCHAR(128) DEFAULT '',
  is_paid_event       BOOLEAN NOT NULL DEFAULT false,
  event_price         NUMERIC(10, 2) NOT NULL DEFAULT 0.00,

  -- 8 Modular Sections & Nested Structures
  ticket_types        JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Array of TicketTypeOption
  levels              JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Pace/Difficulty bands
  waiver              JSONB NOT NULL DEFAULT '{}'::jsonb,   -- Embedded safety terms
  section_toggles     JSONB NOT NULL DEFAULT '{}'::jsonb,   -- Section visibility flags
  sponsors            JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Brand partners & logos
  agenda              JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Timeline / milestones
  logistics           JSONB NOT NULL DEFAULT '{}'::jsonb,   -- Parking, hydration, bag drop
  chat_messages       JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Recent in-event chatter
  pace_pals           JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Pace group anchors
  album_photos        JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Photo uploads preview
  data                JSONB NOT NULL DEFAULT '{}'::jsonb,   -- Extensible payload
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_date ON app_events(date);
CREATE INDEX IF NOT EXISTS idx_events_city ON app_events(location_city);
CREATE INDEX IF NOT EXISTS idx_events_activity ON app_events(activity);
CREATE INDEX IF NOT EXISTS idx_events_status ON app_events(status);
CREATE INDEX IF NOT EXISTS idx_events_community ON app_events(community_id);

-- 2.2 Event Live Discussion / Chat Messages
CREATE TABLE IF NOT EXISTS event_chat_messages (
  id                  VARCHAR(64) PRIMARY KEY,
  event_id            VARCHAR(64) NOT NULL REFERENCES app_events(id) ON DELETE CASCADE,
  sender_id           VARCHAR(64) NOT NULL,
  sender_name         VARCHAR(128) NOT NULL,
  sender_role         VARCHAR(32) NOT NULL DEFAULT 'attendee',
  text                TEXT NOT NULL,
  time_display        VARCHAR(32),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_event_chat_event ON event_chat_messages(event_id, created_at DESC);


-- ==============================================================================
-- MODULE 3: TICKETS & PASSES (server/src/modules/tickets)
-- ==============================================================================

-- 3.1 Booked Tickets & Smart Passes (with HMAC-SHA256 Anti-Counterfeit Seal)
CREATE TABLE IF NOT EXISTS tickets (
  id                    VARCHAR(64) PRIMARY KEY,            -- e.g. 'ALT-TK-20413'
  event_id              VARCHAR(64) NOT NULL REFERENCES app_events(id) ON DELETE CASCADE,
  user_id               VARCHAR(64) NOT NULL,
  user_name             VARCHAR(128) NOT NULL,
  user_phone            VARCHAR(32),
  event_title           VARCHAR(255) NOT NULL,
  event_date            VARCHAR(32) NOT NULL,
  event_date_display    VARCHAR(64),
  event_time            VARCHAR(32) NOT NULL,
  event_location        TEXT NOT NULL,
  latitude              DOUBLE PRECISION,
  longitude             DOUBLE PRECISION,
  google_maps_url       TEXT,
  event_cover_image     TEXT,
  ticket_type_id        VARCHAR(64) NOT NULL,
  ticket_type_name      VARCHAR(128) NOT NULL,
  price                 NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  selected_level        VARCHAR(64),                        -- e.g. 'Fast & Spicy', 'Cruiser'
  pace_pal_id           VARCHAR(64),
  pace_pal_name         VARCHAR(128),
  name_visibility       BOOLEAN NOT NULL DEFAULT true,
  qr_code               TEXT NOT NULL,                      -- Canonical QR code payload
  qr_signature          VARCHAR(128) NOT NULL,              -- Tamper-proof HMAC-SHA256 signature
  purchase_date         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at            BIGINT,                             -- Expiration epoch in ms
  status                VARCHAR(32) NOT NULL DEFAULT 'active', -- 'active' | 'checked_in' | 'past'
  checked_in_at         TIMESTAMPTZ,
  waiver_signed         BOOLEAN NOT NULL DEFAULT false,
  waiver_signed_at      TIMESTAMPTZ,
  waiver_version        VARCHAR(32),
  signature_record_id   VARCHAR(128),
  waiver_fingerprint    VARCHAR(128),                       -- SHA-256 fingerprint of signed terms
  payment_id            TEXT,
  order_id              TEXT,
  payment_signature     TEXT,
  payment_status        TEXT,
  seats                 INTEGER NOT NULL DEFAULT 1,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tickets_user ON tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_tickets_event ON tickets(event_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);

-- 3.1a Payment bookings track Razorpay order state until a single ticket is issued.
CREATE TABLE IF NOT EXISTS payment_bookings (
  id                    VARCHAR(64) PRIMARY KEY,
  event_id              VARCHAR(64) NOT NULL,
  event_title           VARCHAR(255) NOT NULL,
  event_date            VARCHAR(64) NOT NULL,
  event_date_display    VARCHAR(64) NOT NULL,
  ticket_type_id        VARCHAR(64) NOT NULL,
  ticket_type_name      VARCHAR(128) NOT NULL,
  user_id               VARCHAR(64) NOT NULL,
  user_name             VARCHAR(128) NOT NULL,
  user_phone            VARCHAR(64),
  user_email            VARCHAR(255),
  amount_paise          BIGINT NOT NULL CHECK (amount_paise > 0),
  currency              CHAR(3) NOT NULL DEFAULT 'INR',
  seats                 INTEGER NOT NULL DEFAULT 1 CHECK (seats BETWEEN 1 AND 10),
  selected_level        VARCHAR(128) NOT NULL DEFAULT 'default',
  name_visibility       BOOLEAN NOT NULL DEFAULT true,
  signature_record_id   VARCHAR(128),
  signature_svg         TEXT,
  waiver_fingerprint    VARCHAR(128),
  waiver_version        VARCHAR(32),
  razorpay_order_id     VARCHAR(64) NOT NULL UNIQUE,
  razorpay_payment_id   VARCHAR(64) UNIQUE,
  ticket_id             VARCHAR(64),
  status                VARCHAR(16) NOT NULL DEFAULT 'PENDING'
                        CHECK (status IN ('PENDING', 'CONFIRMED', 'FAILED')),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_bookings_user ON payment_bookings(user_id, created_at DESC);

-- 3.2 Pace Pals (Pace bands and pacing community leaders)
CREATE TABLE IF NOT EXISTS pace_pals (
  id                          VARCHAR(64) PRIMARY KEY,
  event_id                    VARCHAR(64) NOT NULL REFERENCES app_events(id) ON DELETE CASCADE,
  level_name                  VARCHAR(128) NOT NULL,
  pacer_name                  VARCHAR(128) NOT NULL,
  pacer_role                  VARCHAR(64) NOT NULL DEFAULT 'Pacer',
  pacer_avatar                TEXT,
  description                 TEXT,
  target_pace_or_description  VARCHAR(128),
  current_participant_count   INT NOT NULL DEFAULT 0,
  participants                JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of PacePalParticipantRecord
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pace_pals_event ON pace_pals(event_id);


-- ==============================================================================
-- MODULE 4: COMMUNITIES & HUBS (server/src/modules/communities)
-- ==============================================================================

-- 4.1 Communities & Athletic Clubs
CREATE TABLE IF NOT EXISTS communities (
  id                  VARCHAR(64) PRIMARY KEY,              -- e.g. 'comm_bengaluru_runners'
  name                VARCHAR(128) NOT NULL,
  handle              VARCHAR(64) UNIQUE NOT NULL,          -- '@altcrew', '@bengaluru_striders'
  description         TEXT NOT NULL DEFAULT '',
  logo_url            TEXT DEFAULT '',
  cover_url           TEXT DEFAULT '',
  member_count        INT NOT NULL DEFAULT 1,
  host_owner_id       VARCHAR(64) NOT NULL,
  location_city       VARCHAR(100) NOT NULL DEFAULT 'Chennai',
  membership_tiers    JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Array of CommunityMembershipTierRecord
  announcements       JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Array of CommunityAnnouncementRecord
  staff_members       JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Array of CheckInStaffRecord
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_communities_city ON communities(location_city);
CREATE INDEX IF NOT EXISTS idx_communities_owner ON communities(host_owner_id);

-- 4.2 Community Memberships (User-Community join relationship)
CREATE TABLE IF NOT EXISTS community_members (
  id                  VARCHAR(64) PRIMARY KEY,
  community_id        VARCHAR(64) NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  user_id             VARCHAR(64) NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  role                VARCHAR(32) NOT NULL DEFAULT 'member', -- 'owner' | 'organiser' | 'lead' | 'member'
  tier_id             VARCHAR(64),
  joined_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (community_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_comm_members_user ON community_members(user_id);

-- 4.3 Community Announcements
CREATE TABLE IF NOT EXISTS community_announcements (
  id                  VARCHAR(64) PRIMARY KEY,
  community_id        VARCHAR(64) NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  title               VARCHAR(255) NOT NULL,
  content             TEXT NOT NULL,
  target_group        VARCHAR(32) NOT NULL DEFAULT 'all',   -- 'all' | 'members_only' | 'attendees'
  author_name         VARCHAR(128),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.4 Check-in Staff & PIN Credentials
CREATE TABLE IF NOT EXISTS community_staff (
  id                  VARCHAR(64) PRIMARY KEY,
  community_id        VARCHAR(64) NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
  name                VARCHAR(128) NOT NULL,
  email               CITEXT NOT NULL,
  hashed_pin_code     VARCHAR(255) NOT NULL,
  pin_salt            VARCHAR(64) NOT NULL,
  role                VARCHAR(32) NOT NULL DEFAULT 'scanner', -- 'lead' | 'scanner' | 'support'
  assigned_event_ids  JSONB NOT NULL DEFAULT '[]'::jsonb,
  active              BOOLEAN NOT NULL DEFAULT true,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ==============================================================================
-- MODULE 5: SAFETY WAIVERS & GATE CHECK-IN (server/src/modules/checkin-waivers)
-- ==============================================================================

-- 5.1 Event Liability Waivers
CREATE TABLE IF NOT EXISTS waivers (
  id                  VARCHAR(64) PRIMARY KEY,
  event_id            VARCHAR(64) NOT NULL REFERENCES app_events(id) ON DELETE CASCADE,
  title               VARCHAR(255) NOT NULL,
  content             TEXT NOT NULL,
  version             VARCHAR(32) NOT NULL DEFAULT '1.0',
  required            BOOLEAN NOT NULL DEFAULT true,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5.2 Signed Electronic Waivers (Immutable Legal-Hold Audit Trail)
CREATE TABLE IF NOT EXISTS signed_waivers (
  id                  VARCHAR(128) PRIMARY KEY,            -- e.g. 'wv_rec_1791629...'
  waiver_id           VARCHAR(64) NOT NULL,
  event_id            VARCHAR(64) NOT NULL,
  ticket_id           VARCHAR(64),
  user_id             VARCHAR(64) NOT NULL,
  user_name           VARCHAR(128) NOT NULL,
  user_contact        VARCHAR(128),
  version             VARCHAR(32) NOT NULL,
  signed_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_immutable        BOOLEAN NOT NULL DEFAULT true,        -- Mandatory: Signatures cannot be edited
  signature_svg       TEXT NOT NULL,                        -- Captured vector path
  wording_fingerprint VARCHAR(128) NOT NULL,               -- Cryptographic SHA-256 fingerprint
  exact_wording_signed TEXT NOT NULL,                      -- Verbatim wording of signed terms
  audit_hash_digest   VARCHAR(128) NOT NULL,               -- SHA-256 hash sealing terms + signature
  retention_status    VARCHAR(64) NOT NULL DEFAULT 'retained_legal_hold', -- Kept after account deletion
  retention_period    VARCHAR(64) NOT NULL DEFAULT 'pending_determination',
  event_title         VARCHAR(255),
  event_date          VARCHAR(64),
  event_location      TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_signed_waivers_user ON signed_waivers(user_id);
CREATE INDEX IF NOT EXISTS idx_signed_waivers_event ON signed_waivers(event_id);
CREATE INDEX IF NOT EXISTS idx_signed_waivers_ticket ON signed_waivers(ticket_id);

-- 5.3 Gate Check-In Audit Logs
CREATE TABLE IF NOT EXISTS check_ins (
  id                  VARCHAR(128) PRIMARY KEY,
  ticket_id           VARCHAR(64) NOT NULL,
  event_id            VARCHAR(64) NOT NULL,
  attendee_name       VARCHAR(128) NOT NULL,
  status              VARCHAR(32) NOT NULL DEFAULT 'checked_in',
  checked_in_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verified_by         VARCHAR(128) NOT NULL,
  scanner_staff_id    VARCHAR(64),
  scanner_user_id     VARCHAR(64),
  scanner_role        VARCHAR(32),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_check_ins_event ON check_ins(event_id);
CREATE INDEX IF NOT EXISTS idx_check_ins_ticket ON check_ins(ticket_id);


-- ==============================================================================
-- MODULE 6: ATHLETE SHOE LOCKER (server/src/modules/shoes)
-- ==============================================================================

-- 6.1 Running & Athletic Shoes
CREATE TABLE IF NOT EXISTS shoes (
  id                  VARCHAR(64) PRIMARY KEY,
  user_id             VARCHAR(64) NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  brand               VARCHAR(64) NOT NULL,                 -- 'Nike', 'Hoka', 'Asics', etc.
  model               VARCHAR(100) NOT NULL,                -- 'Pegasus 40', 'Clifton 9'
  nickname            VARCHAR(100) DEFAULT '',
  distance_km         NUMERIC(8, 2) NOT NULL DEFAULT 0.00,
  wear_threshold_km   NUMERIC(8, 2) NOT NULL DEFAULT 800.00,
  is_current          BOOLEAN NOT NULL DEFAULT false,
  photo_url           TEXT,
  runs                JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Array of ShoeRunLogRecord
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shoes_user ON shoes(user_id);


-- ==============================================================================
-- MODULE 7: FLASH PHOTO VAULT & AI FACIAL TAGGING (server/src/modules/albums)
-- ==============================================================================

-- 7.1 Flash Vault Albums
CREATE TABLE IF NOT EXISTS flash_albums (
  event_id            VARCHAR(64) PRIMARY KEY REFERENCES app_events(id) ON DELETE CASCADE,
  event_title         VARCHAR(255) NOT NULL,
  status              VARCHAR(32) NOT NULL DEFAULT 'open',  -- 'open' | 'closed'
  is_pinned           BOOLEAN NOT NULL DEFAULT false,
  expires_at          TIMESTAMPTZ,                          -- 24 hours after event
  total_photos        INT NOT NULL DEFAULT 0,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7.2 Album Photos with Face Detection Metadata
CREATE TABLE IF NOT EXISTS album_photos (
  id                  VARCHAR(64) PRIMARY KEY,
  event_id            VARCHAR(64) NOT NULL REFERENCES app_events(id) ON DELETE CASCADE,
  uploader_id         VARCHAR(64) NOT NULL,
  uploader_name       VARCHAR(128) NOT NULL,
  uri                 TEXT NOT NULL,
  upload_status       VARCHAR(32) NOT NULL DEFAULT 'completed', -- 'uploading' | 'completed' | 'failed'
  error               TEXT,
  face_count          INT NOT NULL DEFAULT 0,
  faces               JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Array of FaceTagRecord (bounding box, featuresHash)
  matched_user_ids    JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Attendees identified via facial matching
  tags                JSONB NOT NULL DEFAULT '[]'::jsonb,   -- Activity/Pace tags
  timestamp           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_album_photos_event ON album_photos(event_id);
CREATE INDEX IF NOT EXISTS idx_album_photos_uploader ON album_photos(uploader_id);


-- ==============================================================================
-- MODULE 8: NOTIFICATIONS & ACTIVITY ALERTS (server/src/modules/notifications)
-- ==============================================================================

-- 8.1 In-App Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id                  VARCHAR(64) PRIMARY KEY,
  user_id             VARCHAR(64),                          -- Optional recipient filter
  title               VARCHAR(255) NOT NULL,
  subtitle            VARCHAR(255),
  message             TEXT NOT NULL,
  category            VARCHAR(32) NOT NULL DEFAULT 'reminder', -- 'ticket' | 'whatsapp' | 'waiver' | 'album' | 'reminder' | 'checkin' | 'community'
  timestamp           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  time_display        VARCHAR(32) NOT NULL DEFAULT 'Just now',
  read                BOOLEAN NOT NULL DEFAULT false,
  action_screen       VARCHAR(64),
  metadata            JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_category ON notifications(category);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);


-- ==============================================================================
-- COMPATIBILITY VIEWS & TRIGGERS
-- ==============================================================================

-- Auto-update timestamps triggers
DO $$ BEGIN
  CREATE TRIGGER trg_app_users_timestamp BEFORE UPDATE ON app_users FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_profiles_timestamp BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_app_events_timestamp BEFORE UPDATE ON app_events FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_tickets_timestamp BEFORE UPDATE ON tickets FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_communities_timestamp BEFORE UPDATE ON communities FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_shoes_timestamp BEFORE UPDATE ON shoes FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_flash_albums_timestamp BEFORE UPDATE ON flash_albums FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- Unified view joining app_users and profiles for instant athlete inspection
CREATE OR REPLACE VIEW v_athletes AS
SELECT 
  u.id,
  u.phone_e164,
  u.email,
  u.role,
  u.is_active,
  p.display_name,
  p.avatar_url,
  p.bio,
  p.location_city,
  p.location_address,
  p.location_neighborhood,
  p.latitude,
  p.longitude,
  p.shoes,
  p.joined_community_ids,
  p.pacepals_show_name_default,
  u.created_at,
  u.updated_at
FROM app_users u
LEFT JOIN profiles p ON u.id = p.id;
