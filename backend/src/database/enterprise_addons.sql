-- ==============================================================================
-- ALT CREW ATHLETIC PLATFORM — ENTERPRISE ADD-ON SCHEMAS AND TABLES
-- Target: PostgreSQL 15+ / 16 (Native, Supabase, Cloud SQL)
-- Adds: 'auth' schema, 'audit' schema, and 40+ enterprise subsystems:
--       Banking & Ledger, Memberships, Multi-Tier Ticketing, Social Feed,
--       Support Console, GPS Run Logs, and Compliance Audit Trails.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. SCHEMAS
-- ------------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS audit;

-- ------------------------------------------------------------------------------
-- 2. ENUM TYPES
-- ------------------------------------------------------------------------------
DO $$ BEGIN CREATE TYPE community_role AS ENUM ('owner', 'organiser', 'run_lead', 'member'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE event_status AS ENUM ('draft', 'published', 'upcoming', 'live', 'cancelled', 'completed'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE level_scale_kind AS ENUM ('pace_band', 'speed_band', 'experience', 'comfort'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE ticket_config AS ENUM ('single', 'couple', 'group'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE price_mode AS ENUM ('per_ticket', 'per_seat'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE order_status AS ENUM ('created', 'pending_payment', 'paid', 'partially_refunded', 'refunded', 'failed', 'cancelled', 'expired'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE ticket_status AS ENUM ('unassigned', 'invited', 'claimed', 'active', 'checked_in', 'cancelled', 'refunded'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE check_in_method AS ENUM ('self', 'qr_scan', 'manual'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE check_in_result AS ENUM ('accepted', 'duplicate', 'outside_window', 'ticket_invalid', 'not_claimed', 'rate_limited'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE signature_method AS ENUM ('in_app_tap', 'host_assisted', 'pre_booking_digital'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE payment_gateway AS ENUM ('razorpay', 'stripe'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE payment_purpose AS ENUM ('ticket_order', 'membership_charge'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE payment_method AS ENUM ('upi', 'card', 'netbanking', 'wallet', 'emi', 'other'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE payment_status AS ENUM ('created', 'authorized', 'captured', 'failed', 'partially_refunded', 'refunded'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE payment_event_source AS ENUM ('client', 'webhook', 'reconciliation', 'staff', 'system'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE refund_status AS ENUM ('requested', 'processing', 'processed', 'failed'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE refund_initiator AS ENUM ('user', 'organiser', 'staff', 'system'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE refund_speed AS ENUM ('normal', 'instant'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE payout_status AS ENUM ('pending', 'processing', 'settled', 'failed', 'reversed'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE kyc_status AS ENUM ('not_started', 'pending', 'verified', 'rejected'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE ledger_account AS ENUM ('gateway_clearing', 'organiser_payable', 'platform_revenue', 'gateway_fees', 'tax_payable', 'refunds_clearing'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE plan_kind AS ENUM ('recurring_monthly', 'session_pass'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE membership_status AS ENUM ('pending', 'active', 'paused', 'past_due', 'cancelled', 'expired'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE photo_status AS ENUM ('uploading', 'active', 'removed_by_subject', 'removed_by_uploader', 'removed_by_host', 'removed_by_staff', 'expired'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE removal_reason AS ENUM ('subject_request', 'uploader', 'host', 'staff', 'album_expiry'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE run_source AS ENUM ('manual', 'event_check_in', 'import'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE report_target AS ENUM ('post', 'comment', 'chat_message', 'album_photo', 'user'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE report_status AS ENUM ('open', 'actioned', 'dismissed'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE notification_type AS ENUM ('event_reminder', 'check_in_nudge', 'album_ready', 'shoe_wear', 'seat_invite', 'membership_renewal', 'host_announcement'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE delivery_channel AS ENUM ('push', 'sms', 'email'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE delivery_status AS ENUM ('queued', 'sent', 'delivered', 'failed', 'suppressed_by_preference'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE staff_role AS ENUM ('agent', 'lead', 'admin'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE support_status AS ENUM ('open', 'pending_user', 'resolved', 'closed'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE auth_event_kind AS ENUM ('otp_sent', 'otp_verified', 'otp_failed', 'sign_in', 'sign_out', 'oauth_linked', 'session_revoked'); EXCEPTION WHEN duplicate_object THEN null; END $$;

-- ------------------------------------------------------------------------------
-- 3. AUTH SCHEMA: auth.users
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS auth.users (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email               TEXT UNIQUE,
  phone               TEXT UNIQUE,
  raw_user_meta_data  JSONB DEFAULT '{}'::jsonb,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 4. MASTER CATALOGS & ACTIVITY PRESETS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_types (
  slug              TEXT PRIMARY KEY,
  name              TEXT NOT NULL,
  default_scale     level_scale_kind NOT NULL,
  is_active         BOOLEAN NOT NULL DEFAULT true,
  sort_order        SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.activity_level_presets (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_slug     TEXT NOT NULL REFERENCES public.activity_types (slug) ON DELETE CASCADE,
  position          SMALLINT NOT NULL,
  label             TEXT NOT NULL CHECK (label !~* 'beginner'),
  hint              TEXT,
  scale_kind        level_scale_kind NOT NULL,
  min_value         NUMERIC,
  max_value         NUMERIC,
  unit              TEXT,
  UNIQUE (activity_slug, position)
);

CREATE TABLE IF NOT EXISTS public.search_synonyms (
  region_code       TEXT NOT NULL,
  term              CITEXT NOT NULL,
  canonical         CITEXT NOT NULL,
  PRIMARY KEY (region_code, term)
);

CREATE TABLE IF NOT EXISTS public.push_tokens (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           VARCHAR(64) NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  token             TEXT NOT NULL UNIQUE,
  platform          TEXT NOT NULL CHECK (platform IN ('ios', 'android', 'expo')),
  app_version       TEXT,
  last_seen_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 5. HOST BANKING & PAYOUT ROUTE ACCOUNTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.organiser_payout_accounts (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id      VARCHAR(64) NOT NULL UNIQUE REFERENCES public.communities (id) ON DELETE RESTRICT,
  gateway           payment_gateway NOT NULL DEFAULT 'razorpay',
  gateway_account_id TEXT NOT NULL UNIQUE,
  kyc_status        kyc_status NOT NULL DEFAULT 'not_started',
  kyc_updated_at    TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 6. EVENT SERIES & LEVEL OPTIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_series (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id      VARCHAR(64) NOT NULL REFERENCES public.communities (id) ON DELETE CASCADE,
  rrule             TEXT NOT NULL,
  starts_on         DATE NOT NULL,
  ends_on           DATE,
  template          JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by        VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.event_level_options (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id          VARCHAR(64) NOT NULL REFERENCES public.app_events (id) ON DELETE CASCADE,
  position          SMALLINT NOT NULL,
  label             TEXT NOT NULL CHECK (label !~* 'beginner'),
  hint              TEXT,
  scale_kind        level_scale_kind NOT NULL,
  min_value         NUMERIC,
  max_value         NUMERIC,
  unit              TEXT,
  UNIQUE (event_id, position)
);

-- ------------------------------------------------------------------------------
-- 7. RECURRING CLUB MEMBERSHIPS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.membership_plans (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id      VARCHAR(64) NOT NULL REFERENCES public.communities (id) ON DELETE RESTRICT,
  name              TEXT NOT NULL,
  kind              plan_kind NOT NULL,
  price_paise       BIGINT NOT NULL CHECK (price_paise >= 0),
  currency          CHAR(3) NOT NULL DEFAULT 'INR',
  sessions_included INTEGER CHECK (sessions_included IS NULL OR sessions_included > 0),
  validity_days     INTEGER CHECK (validity_days IS NULL OR validity_days > 0),
  benefits          JSONB NOT NULL DEFAULT '{}'::jsonb,
  gateway_plan_id   TEXT,
  is_active         BOOLEAN NOT NULL DEFAULT true,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((kind = 'session_pass') = (sessions_included IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS public.memberships (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id           UUID NOT NULL REFERENCES public.membership_plans (id) ON DELETE RESTRICT,
  community_id      VARCHAR(64) NOT NULL REFERENCES public.communities (id) ON DELETE RESTRICT,
  user_id           VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  status            membership_status NOT NULL DEFAULT 'pending',
  gateway_subscription_id TEXT UNIQUE,
  sessions_remaining INTEGER CHECK (sessions_remaining IS NULL OR sessions_remaining >= 0),
  current_period_start TIMESTAMPTZ,
  current_period_end   TIMESTAMPTZ,
  paused_at         TIMESTAMPTZ,
  cancelled_at      TIMESTAMPTZ,
  cancel_reason     TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_memberships_user_status ON public.memberships (user_id, status);

CREATE TABLE IF NOT EXISTS public.membership_charges (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  membership_id     UUID NOT NULL REFERENCES public.memberships (id) ON DELETE RESTRICT,
  amount_paise      BIGINT NOT NULL CHECK (amount_paise > 0),
  currency          CHAR(3) NOT NULL DEFAULT 'INR',
  status            payment_status NOT NULL DEFAULT 'created',
  period_start      TIMESTAMPTZ NOT NULL,
  period_end        TIMESTAMPTZ NOT NULL,
  gateway_invoice_id TEXT UNIQUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.membership_events (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  membership_id     UUID NOT NULL REFERENCES public.memberships (id) ON DELETE CASCADE,
  from_status       membership_status,
  to_status         membership_status NOT NULL,
  actor_user_id     VARCHAR(64),
  actor_staff_id    UUID,
  note              TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 8. MULTI-TIER TICKETING & ORDERS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ticket_types (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id          VARCHAR(64) NOT NULL REFERENCES public.app_events (id) ON DELETE CASCADE,
  config            ticket_config NOT NULL,
  name              TEXT NOT NULL DEFAULT 'General Entry',
  price_paise       BIGINT NOT NULL CHECK (price_paise >= 0),
  price             NUMERIC(10,2) NOT NULL DEFAULT 0.0 CHECK (price >= 0),
  currency          CHAR(3) NOT NULL DEFAULT 'INR',
  price_mode        price_mode NOT NULL,
  seats_per_ticket  SMALLINT,
  min_seats         SMALLINT NOT NULL DEFAULT 1,
  max_seats         SMALLINT NOT NULL DEFAULT 1,
  inventory_seats   INTEGER CHECK (inventory_seats IS NULL OR inventory_seats >= 0),
  is_active         BOOLEAN NOT NULL DEFAULT true,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, config),
  CHECK (
    (config = 'single' AND seats_per_ticket = 1 AND min_seats = 1 AND max_seats = 1 AND price_mode = 'per_ticket') OR
    (config = 'couple' AND seats_per_ticket = 2 AND min_seats = 2 AND max_seats = 2 AND price_mode = 'per_ticket') OR
    (config = 'group'  AND seats_per_ticket IS NULL AND min_seats >= 3 AND max_seats BETWEEN min_seats AND 10 AND price_mode = 'per_seat')
  )
);

CREATE TABLE IF NOT EXISTS public.orders (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id          VARCHAR(64) NOT NULL REFERENCES public.app_events (id) ON DELETE RESTRICT,
  ticket_type_id    UUID REFERENCES public.ticket_types (id) ON DELETE RESTRICT,
  buyer_user_id     VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  membership_id     UUID REFERENCES public.memberships (id) ON DELETE SET NULL,
  seat_count        SMALLINT NOT NULL CHECK (seat_count BETWEEN 1 AND 10),
  subtotal_paise    BIGINT NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise    BIGINT NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  total_paise       BIGINT NOT NULL CHECK (total_paise >= 0),
  platform_fee_paise BIGINT NOT NULL DEFAULT 0 CHECK (platform_fee_paise >= 0),
  currency          CHAR(3) NOT NULL DEFAULT 'INR',
  status            order_status NOT NULL DEFAULT 'created',
  idempotency_key   UUID NOT NULL UNIQUE,
  hold_expires_at   TIMESTAMPTZ,
  refund_window_days SMALLINT NOT NULL DEFAULT 7,
  paid_at           TIMESTAMPTZ,
  cancelled_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (total_paise = subtotal_paise - discount_paise)
);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON public.orders (buyer_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_event_status ON public.orders (event_id, status);

CREATE TABLE IF NOT EXISTS public.ticket_invites (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id         VARCHAR(64) NOT NULL REFERENCES public.tickets (id) ON DELETE CASCADE,
  invited_by        VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  invitee_phone_e164 TEXT,
  claim_token_hash  TEXT NOT NULL UNIQUE,
  expires_at        TIMESTAMPTZ NOT NULL,
  claimed_at        TIMESTAMPTZ,
  revoked_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ticket_events (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ticket_id         VARCHAR(64) NOT NULL REFERENCES public.tickets (id) ON DELETE RESTRICT,
  from_status       ticket_status,
  to_status         ticket_status NOT NULL,
  from_holder       VARCHAR(64),
  to_holder         VARCHAR(64),
  actor_user_id     VARCHAR(64),
  actor_staff_id    UUID,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 9. PAYMENTS, REFUNDS, LEDGER & PAYOUTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purpose           payment_purpose NOT NULL,
  order_id          UUID REFERENCES public.orders (id) ON DELETE RESTRICT,
  membership_charge_id UUID REFERENCES public.membership_charges (id) ON DELETE RESTRICT,
  payer_user_id     VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  gateway           payment_gateway NOT NULL DEFAULT 'razorpay',
  gateway_order_id  TEXT NOT NULL,
  gateway_payment_id TEXT UNIQUE,
  amount_paise      BIGINT NOT NULL CHECK (amount_paise > 0),
  currency          CHAR(3) NOT NULL DEFAULT 'INR',
  method            payment_method,
  method_detail     JSONB NOT NULL DEFAULT '{}'::jsonb,
  status            payment_status NOT NULL DEFAULT 'created',
  gateway_fee_paise BIGINT CHECK (gateway_fee_paise IS NULL OR gateway_fee_paise >= 0),
  gateway_tax_paise BIGINT CHECK (gateway_tax_paise IS NULL OR gateway_tax_paise >= 0),
  amount_refunded_paise BIGINT NOT NULL DEFAULT 0 CHECK (amount_refunded_paise >= 0),
  failure_code      TEXT,
  failure_reason    TEXT,
  signature_verified BOOLEAN NOT NULL DEFAULT false,
  idempotency_key   UUID NOT NULL UNIQUE,
  authorized_at     TIMESTAMPTZ,
  captured_at       TIMESTAMPTZ,
  failed_at         TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((purpose = 'ticket_order') = (order_id IS NOT NULL)),
  CHECK ((purpose = 'membership_charge') = (membership_charge_id IS NOT NULL)),
  CHECK (amount_refunded_paise <= amount_paise),
  UNIQUE (gateway, gateway_order_id)
);

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gateway           payment_gateway NOT NULL,
  gateway_event_id  TEXT NOT NULL,
  event_type        TEXT NOT NULL,
  payload           JSONB NOT NULL,
  signature_valid   BOOLEAN NOT NULL,
  received_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at      TIMESTAMPTZ,
  processing_attempts SMALLINT NOT NULL DEFAULT 0,
  processing_error  TEXT,
  UNIQUE (gateway, gateway_event_id)
);

CREATE TABLE IF NOT EXISTS public.payment_events (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  payment_transaction_id UUID NOT NULL REFERENCES public.payment_transactions (id) ON DELETE RESTRICT,
  from_status       payment_status,
  to_status         payment_status NOT NULL,
  source            payment_event_source NOT NULL,
  webhook_event_id  UUID REFERENCES public.payment_webhook_events (id),
  actor_staff_id    UUID,
  details           JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.refunds (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_transaction_id UUID NOT NULL REFERENCES public.payment_transactions (id) ON DELETE RESTRICT,
  order_id          UUID REFERENCES public.orders (id) ON DELETE RESTRICT,
  ticket_id         VARCHAR(64) REFERENCES public.tickets (id) ON DELETE RESTRICT,
  amount_paise      BIGINT NOT NULL CHECK (amount_paise > 0),
  currency          CHAR(3) NOT NULL DEFAULT 'INR',
  reason            TEXT NOT NULL,
  status            refund_status NOT NULL DEFAULT 'requested',
  speed             refund_speed NOT NULL DEFAULT 'normal',
  initiated_by      refund_initiator NOT NULL,
  initiator_user_id VARCHAR(64),
  initiator_staff_id UUID,
  gateway_refund_id TEXT UNIQUE,
  idempotency_key   UUID NOT NULL UNIQUE,
  failure_reason    TEXT,
  requested_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at      TIMESTAMPTZ,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (initiated_by <> 'staff' OR initiator_staff_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.refund_events (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  refund_id         UUID NOT NULL REFERENCES public.refunds (id) ON DELETE RESTRICT,
  from_status       refund_status,
  to_status         refund_status NOT NULL,
  source            payment_event_source NOT NULL,
  webhook_event_id  UUID REFERENCES public.payment_webhook_events (id),
  details           JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ledger_journals (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind              TEXT NOT NULL,
  payment_transaction_id UUID REFERENCES public.payment_transactions (id),
  refund_id         UUID REFERENCES public.refunds (id),
  payout_id         UUID,
  community_id      VARCHAR(64) REFERENCES public.communities (id),
  description       TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  journal_id        UUID NOT NULL REFERENCES public.ledger_journals (id) ON DELETE RESTRICT,
  account           ledger_account NOT NULL,
  community_id      VARCHAR(64) REFERENCES public.communities (id),
  debit_paise       BIGINT NOT NULL DEFAULT 0 CHECK (debit_paise >= 0),
  credit_paise      BIGINT NOT NULL DEFAULT 0 CHECK (credit_paise >= 0),
  currency          CHAR(3) NOT NULL DEFAULT 'INR',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((debit_paise = 0) <> (credit_paise = 0))
);

CREATE TABLE IF NOT EXISTS public.payouts (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id      VARCHAR(64) NOT NULL REFERENCES public.communities (id) ON DELETE RESTRICT,
  payout_account_id UUID NOT NULL REFERENCES public.organiser_payout_accounts (id) ON DELETE RESTRICT,
  amount_paise      BIGINT NOT NULL CHECK (amount_paise > 0),
  currency          CHAR(3) NOT NULL DEFAULT 'INR',
  status            payout_status NOT NULL DEFAULT 'pending',
  gateway_transfer_id TEXT UNIQUE,
  period_start      TIMESTAMPTZ,
  period_end        TIMESTAMPTZ,
  settled_at        TIMESTAMPTZ,
  failure_reason    TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$ BEGIN
  ALTER TABLE public.ledger_journals
    ADD CONSTRAINT ledger_journals_payout_fk FOREIGN KEY (payout_id) REFERENCES public.payouts (id);
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS public.payout_events (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  payout_id         UUID NOT NULL REFERENCES public.payouts (id) ON DELETE RESTRICT,
  from_status       payout_status,
  to_status         payout_status NOT NULL,
  source            payment_event_source NOT NULL,
  webhook_event_id  UUID REFERENCES public.payment_webhook_events (id),
  details           JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reconciliation_runs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gateway           payment_gateway NOT NULL,
  for_date          DATE NOT NULL,
  started_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at       TIMESTAMPTZ,
  transactions_checked INTEGER NOT NULL DEFAULT 0,
  mismatches        INTEGER NOT NULL DEFAULT 0,
  report            JSONB NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (gateway, for_date)
);

-- ------------------------------------------------------------------------------
-- 10. CHECK-IN ATTEMPTS & WAIVER SIGNATURE AUDIT
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.check_in_attempts (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ticket_id         VARCHAR(64),
  event_id          VARCHAR(64),
  client_check_in_id UUID,
  method            check_in_method NOT NULL,
  result            check_in_result NOT NULL,
  actor_user_id     VARCHAR(64),
  client_recorded_at TIMESTAMPTZ,
  received_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  was_offline       BOOLEAN NOT NULL DEFAULT false,
  app_version       TEXT,
  device_platform   TEXT
);

CREATE TABLE IF NOT EXISTS public.waiver_signatures (
  id                TEXT PRIMARY KEY,
  waiver_id         TEXT NOT NULL,
  event_id          VARCHAR(64) REFERENCES public.app_events (id) ON DELETE SET NULL,
  ticket_id         VARCHAR(64) REFERENCES public.tickets (id) ON DELETE SET NULL,
  user_id           VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  user_name         TEXT NOT NULL DEFAULT 'Athlete',
  signer_name       TEXT NOT NULL DEFAULT 'Athlete',
  user_contact      TEXT,
  signer_phone_sha256 TEXT,
  version           TEXT NOT NULL DEFAULT '3.0',
  waiver_body_sha256 TEXT NOT NULL DEFAULT '',
  wording_fingerprint TEXT,
  exact_wording_signed TEXT,
  signature_svg     TEXT NOT NULL,
  audit_hash_digest TEXT,
  method            signature_method NOT NULL DEFAULT 'in_app_tap',
  witnessed_by      VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  signed_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_immutable      BOOLEAN NOT NULL DEFAULT true CHECK (is_immutable = true),
  ip_address        INET,
  user_agent        TEXT,
  app_version       TEXT,
  retain_until      DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '7 years'),
  event_title       TEXT,
  event_date        TEXT,
  event_location    TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 11. PHOTO TAGS, REMOVALS & SHARES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.photo_tags (
  photo_id          VARCHAR(64) NOT NULL REFERENCES public.album_photos (id) ON DELETE CASCADE,
  user_id           VARCHAR(64) NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  tagged_by         VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (photo_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.photo_removals (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  photo_id          VARCHAR(64) NOT NULL REFERENCES public.album_photos (id) ON DELETE CASCADE,
  reason            removal_reason NOT NULL,
  removed_by_user_id VARCHAR(64),
  removed_by_staff_id UUID,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.photo_shares (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  photo_id          VARCHAR(64) NOT NULL REFERENCES public.album_photos (id) ON DELETE CASCADE,
  user_id           VARCHAR(64),
  target            TEXT NOT NULL CHECK (target IN ('instagram_story', 'system_share', 'save')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 12. RUN LOGS & GPS INTEGRATION
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.run_logs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shoe_id           VARCHAR(64) NOT NULL REFERENCES public.shoes (id) ON DELETE CASCADE,
  user_id           VARCHAR(64) NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  distance_km       NUMERIC(6,2) NOT NULL CHECK (distance_km > 0 AND distance_km <= 300),
  logged_on         DATE NOT NULL DEFAULT CURRENT_DATE,
  source            run_source NOT NULL DEFAULT 'manual',
  event_id          VARCHAR(64) REFERENCES public.app_events (id) ON DELETE SET NULL,
  check_in_id       VARCHAR(64) REFERENCES public.check_ins (id) ON DELETE SET NULL,
  client_log_id     UUID NOT NULL UNIQUE,
  photo_paths       TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(photo_paths) <= 3),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 13. COMMUNITY SOCIAL FEED & POSTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.posts (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id      VARCHAR(64) NOT NULL REFERENCES public.communities (id) ON DELETE CASCADE,
  author_user_id    VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  body              TEXT CHECK (length(body) <= 2000),
  event_id          VARCHAR(64) REFERENCES public.app_events (id) ON DELETE SET NULL,
  is_pinned         BOOLEAN NOT NULL DEFAULT false,
  hidden_by_host    BOOLEAN NOT NULL DEFAULT false,
  client_post_id    UUID NOT NULL UNIQUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.post_media (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id           UUID NOT NULL REFERENCES public.posts (id) ON DELETE CASCADE,
  storage_path      TEXT NOT NULL,
  source_photo_id   VARCHAR(64) REFERENCES public.album_photos (id) ON DELETE SET NULL,
  position          SMALLINT NOT NULL CHECK (position BETWEEN 1 AND 5),
  UNIQUE (post_id, position)
);

CREATE TABLE IF NOT EXISTS public.post_comments (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id           UUID NOT NULL REFERENCES public.posts (id) ON DELETE CASCADE,
  author_user_id    VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  body              TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.post_reactions (
  post_id           UUID NOT NULL REFERENCES public.posts (id) ON DELETE CASCADE,
  user_id           VARCHAR(64) NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id          VARCHAR(64) NOT NULL REFERENCES public.app_events (id) ON DELETE CASCADE,
  sender_user_id    VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  body              TEXT CHECK (length(body) <= 2000),
  media_path        TEXT,
  is_host_announcement BOOLEAN NOT NULL DEFAULT false,
  client_message_id UUID NOT NULL UNIQUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ,
  CHECK (body IS NOT NULL OR media_path IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.content_reports (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id  VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  target_type       report_target NOT NULL,
  target_id         UUID NOT NULL,
  reason            TEXT NOT NULL,
  details           TEXT,
  status            report_status NOT NULL DEFAULT 'open',
  handled_by_staff_id UUID,
  resolution_note   TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at       TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_user_id   VARCHAR(64) NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  blocked_user_id   VARCHAR(64) NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_user_id, blocked_user_id),
  CHECK (blocker_user_id <> blocked_user_id)
);

-- ------------------------------------------------------------------------------
-- 14. NOTIFICATION PREFERENCES & DELIVERIES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id           VARCHAR(64) NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  type              notification_type NOT NULL,
  enabled           BOOLEAN NOT NULL DEFAULT true,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, type)
);

CREATE TABLE IF NOT EXISTS public.notification_deliveries (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  notification_id   VARCHAR(64) NOT NULL REFERENCES public.notifications (id) ON DELETE CASCADE,
  channel           delivery_channel NOT NULL,
  status            delivery_status NOT NULL,
  provider          TEXT,
  provider_message_id TEXT,
  error             TEXT,
  attempted_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 15. INTERNAL STAFF USERS & SUPPORT DESK
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.staff_users (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id      UUID UNIQUE REFERENCES auth.users (id) ON DELETE SET NULL,
  email             CITEXT NOT NULL UNIQUE,
  full_name         TEXT NOT NULL,
  role              staff_role NOT NULL,
  is_active         BOOLEAN NOT NULL DEFAULT true,
  mfa_enforced      BOOLEAN NOT NULL DEFAULT true,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deactivated_at    TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           VARCHAR(64) REFERENCES public.profiles (id) ON DELETE SET NULL,
  subject           TEXT NOT NULL,
  category          TEXT NOT NULL,
  status            support_status NOT NULL DEFAULT 'open',
  priority          SMALLINT NOT NULL DEFAULT 3 CHECK (priority BETWEEN 1 AND 4),
  assigned_staff_id UUID REFERENCES public.staff_users (id) ON DELETE SET NULL,
  related_order_id  UUID REFERENCES public.orders (id) ON DELETE SET NULL,
  related_event_id  VARCHAR(64) REFERENCES public.app_events (id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at       TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.support_ticket_events (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  support_ticket_id UUID NOT NULL REFERENCES public.support_tickets (id) ON DELETE CASCADE,
  actor_staff_id    UUID REFERENCES public.staff_users (id),
  kind              TEXT NOT NULL CHECK (kind IN ('comment', 'status_change', 'assignment', 'refund_issued', 'user_contacted')),
  body              TEXT,
  metadata          JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 16. AUDIT SCHEMA TABLES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit.change_log (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  table_name        TEXT NOT NULL,
  row_id            TEXT,
  operation         TEXT NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE')),
  actor_user_id     VARCHAR(64),
  actor_staff_id    UUID,
  changed_fields    TEXT[],
  old_data          JSONB,
  new_data          JSONB,
  txid              BIGINT NOT NULL DEFAULT txid_current(),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit.staff_actions (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  staff_id          UUID NOT NULL REFERENCES public.staff_users (id),
  action            TEXT NOT NULL,
  target_table      TEXT NOT NULL,
  target_id         TEXT NOT NULL,
  reason            TEXT,
  metadata          JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address        INET,
  user_agent        TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit.auth_events (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id           VARCHAR(64),
  kind              auth_event_kind NOT NULL,
  phone_sha256      TEXT,
  provider          TEXT,
  ip_address        INET,
  user_agent        TEXT,
  success           BOOLEAN NOT NULL,
  failure_reason    TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit.consent_records (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id           VARCHAR(64),
  document          TEXT NOT NULL CHECK (document IN ('privacy_policy', 'terms')),
  version           TEXT NOT NULL,
  accepted_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_address        INET
);

CREATE TABLE IF NOT EXISTS audit.account_deletions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           VARCHAR(64) NOT NULL,
  requested_via     TEXT NOT NULL CHECK (requested_via IN ('app', 'web', 'support')),
  requested_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at      TIMESTAMPTZ,
  steps             JSONB NOT NULL DEFAULT '[]'::jsonb,
  confirmation_sent_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS audit.rate_limit_events (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  endpoint          TEXT NOT NULL,
  user_id           VARCHAR(64),
  ip_address        INET,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- 17. SEED ESSENTIAL ATHLETIC ACTIVITIES
-- ------------------------------------------------------------------------------
INSERT INTO public.activity_types (slug, name, default_scale, is_active, sort_order) VALUES
('running', 'Running', 'pace_band', true, 1),
('cycling', 'Cycling', 'speed_band', true, 2),
('swimming', 'Swimming', 'pace_band', true, 3),
('hiking', 'Hiking & Trail', 'experience', true, 4),
('yoga', 'Yoga & Flow', 'experience', true, 5)
ON CONFLICT (slug) DO NOTHING;
