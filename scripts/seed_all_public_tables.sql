-- ==============================================================================
-- ALTCREW MONOREPO: COMPREHENSIVE SEED SCRIPT FOR ALL 56 PUBLIC SCHEMA TABLES
-- ==============================================================================
-- Run this script in pgAdmin 4 Query Tool or via psql / Node backend.
-- Every table visible in your pgAdmin schema tree is populated with interconnected,
-- valid production-like data adhering strictly to all types, enums and check constraints.
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. BASE REFERENCE TABLES
-- ------------------------------------------------------------------------------

-- 1.1 activity_types
INSERT INTO public.activity_types (slug, name, default_scale, is_active, sort_order) VALUES
('running', 'Running', 'pace_band'::level_scale_kind, true, 1),
('cycling', 'Cycling', 'speed_band'::level_scale_kind, true, 2),
('swimming', 'Swimming', 'pace_band'::level_scale_kind, true, 3),
('hiking', 'Hiking & Trail', 'experience'::level_scale_kind, true, 4),
('yoga', 'Yoga & Flow', 'experience'::level_scale_kind, true, 5)
ON CONFLICT (slug) DO NOTHING;

-- 1.2 search_synonyms
INSERT INTO public.search_synonyms (region_code, term, canonical) VALUES
('IN', '10k', 'running'),
('IN', 'marathon', 'running'),
('IN', 'cyclist', 'cycling'),
('IN', 'trek', 'hiking'),
('IN', 'trail run', 'running')
ON CONFLICT (region_code, term) DO NOTHING;

-- 1.3 activity_level_presets
INSERT INTO public.activity_level_presets (id, activity_slug, position, label, hint, scale_kind, min_value, max_value, unit) VALUES
('01000000-0000-0000-0000-000000000001'::uuid, 'running', 1, 'EASY PACE', '6:30 - 7:30 min/km · Conversational', 'pace_band'::level_scale_kind, 6.5, 7.5, 'min/km'),
('01000000-0000-0000-0000-000000000002'::uuid, 'running', 2, 'MEDIUM PACE', '5:30 - 6:30 min/km · Steady tempo', 'pace_band'::level_scale_kind, 5.5, 6.5, 'min/km'),
('01000000-0000-0000-0000-000000000003'::uuid, 'running', 3, 'FAST PACE', '4:30 - 5:30 min/km · Speed work', 'pace_band'::level_scale_kind, 4.5, 5.5, 'min/km')
ON CONFLICT (position, activity_slug) DO NOTHING;


-- ------------------------------------------------------------------------------
-- 2. USERS, PROFILES & PREFERENCES
-- ------------------------------------------------------------------------------

-- Ensure auth.users foundation
INSERT INTO auth.users (id, email, phone, raw_user_meta_data) VALUES
('24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'athlete@altcrew.app', '+919963508675', '{"name": "Athlete"}'::jsonb),
('79f7edb8-c361-46cc-8f99-e113e656bbac'::uuid, 'host@altcrew.app', '+919030353878', '{"name": "Host Captain"}'::jsonb),
('c3e10000-0000-0000-0000-000000000001'::uuid, 'runner@altcrew.app', '+919515233587', '{"name": "Priya Sharma"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 2.1 profiles
INSERT INTO public.profiles (
  id, display_name, phone_e164, email, role, avatar_url, bio, location_city,
  latitude, longitude, pacepals_show_name_default, created_at, updated_at
) VALUES 
('24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'Athlete', '+919963508675', 'athlete@altcrew.app', 'attendee', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200', 'Marathon runner and pacer', 'Hyderabad', 17.3850, 78.4867, true, NOW(), NOW()),
('79f7edb8-c361-46cc-8f99-e113e656bbac'::uuid, 'Host Captain', '+919030353878', 'host@altcrew.app', 'organiser', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200', 'Head organiser at Stride Collective', 'Chennai', 13.0827, 80.2707, true, NOW(), NOW()),
('c3e10000-0000-0000-0000-000000000001'::uuid, 'Priya Sharma', '+919515233587', 'runner@altcrew.app', 'attendee', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200', 'Weekend 10K runner', 'Hyderabad', 17.3850, 78.4867, true, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET display_name = EXCLUDED.display_name;

-- 2.2 app_users (application user registry)
INSERT INTO public.app_users (id, phone_e164, email, role, is_active, created_at, updated_at) VALUES
('24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, '+919963508675', 'athlete@altcrew.app', 'user', true, NOW(), NOW()),
('79f7edb8-c361-46cc-8f99-e113e656bbac'::uuid, '+919030353878', 'host@altcrew.app', 'host', true, NOW(), NOW()),
('c3e10000-0000-0000-0000-000000000001'::uuid, '+919515233587', 'runner@altcrew.app', 'user', true, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- 2.3 user_activity_interests
INSERT INTO public.user_activity_interests (user_id, activity_slug, created_at) VALUES
('24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'running', NOW()),
('24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'cycling', NOW()),
('c3e10000-0000-0000-0000-000000000001'::uuid, 'running', NOW())
ON CONFLICT (user_id, activity_slug) DO NOTHING;

-- 2.4 user_blocks
INSERT INTO public.user_blocks (blocker_user_id, blocked_user_id, created_at) VALUES
('24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'c3e10000-0000-0000-0000-000000000001'::uuid, NOW())
ON CONFLICT (blocker_user_id, blocked_user_id) DO NOTHING;

-- 2.5 push_tokens
INSERT INTO public.push_tokens (id, user_id, token, platform, app_version, last_seen_at, created_at) VALUES
('02000000-0000-0000-0000-000000000001'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'ExponentPushToken[SampleTokenAthlete123]', 'android', '1.0.0', NOW(), NOW()),
('02000000-0000-0000-0000-000000000002'::uuid, 'c3e10000-0000-0000-0000-000000000001'::uuid, 'ExponentPushToken[SampleTokenPriya456]', 'android', '1.0.0', NOW(), NOW())
ON CONFLICT (token) DO NOTHING;

-- 2.6 notification_preferences
INSERT INTO public.notification_preferences (user_id, type, enabled, updated_at) VALUES
('24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'event_reminder'::notification_type, true, NOW()),
('24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'check_in_nudge'::notification_type, true, NOW()),
('24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'album_ready'::notification_type, true, NOW()),
('c3e10000-0000-0000-0000-000000000001'::uuid, 'event_reminder'::notification_type, true, NOW())
ON CONFLICT (user_id, type) DO UPDATE SET enabled = EXCLUDED.enabled;


-- ------------------------------------------------------------------------------
-- 3. STAFF & SUPPORT CONSOLE
-- ------------------------------------------------------------------------------

-- 3.1 staff_users
INSERT INTO public.staff_users (id, auth_user_id, email, full_name, role, is_active, mfa_enforced, created_at) VALUES
('a0000000-0000-0000-0000-000000000001'::uuid, '79f7edb8-c361-46cc-8f99-e113e656bbac'::uuid, 'admin@altcrew.club', 'AltCrew Lead Admin', 'admin'::staff_role, true, true, NOW())
ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name;

-- 3.2 support_tickets
INSERT INTO public.support_tickets (
  id, user_id, subject, category, status, priority, assigned_staff_id, created_at, updated_at
) VALUES
('b1000000-0000-0000-0000-000000000001'::uuid, 'c3e10000-0000-0000-0000-000000000001'::uuid, 'Refund enquiry for Sunday run', 'payments', 'open'::support_status, 2, 'a0000000-0000-0000-0000-000000000001'::uuid, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- 3.3 support_ticket_events
INSERT INTO public.support_ticket_events (support_ticket_id, actor_staff_id, kind, body, metadata, created_at) VALUES
('b1000000-0000-0000-0000-000000000001'::uuid, 'a0000000-0000-0000-0000-000000000001'::uuid, 'status_change', 'Assigned ticket to support lead', '{"action": "assigned"}'::jsonb, NOW())
ON CONFLICT DO NOTHING;


-- ------------------------------------------------------------------------------
-- 4. COMMUNITIES & ORGANISER ACCOUNTS
-- ------------------------------------------------------------------------------

-- 4.1 communities
INSERT INTO public.communities (
  id, name, slug, handle, description, location_city, member_count, primary_activity, created_at, updated_at
) VALUES
('c0000000-0000-0000-0000-000000000001'::uuid, 'Stride Collective', 'stride', '@stride', 'Weekly sunrise paced runs, hydration stations, and social community sessions.', 'Chennai', 1420, 'running', NOW(), NOW())
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name;

-- 4.2 community_members
INSERT INTO public.community_members (community_id, user_id, role, is_following, joined_at) VALUES
('c0000000-0000-0000-0000-000000000001'::uuid, '79f7edb8-c361-46cc-8f99-e113e656bbac'::uuid, 'owner'::community_role, true, NOW()),
('c0000000-0000-0000-0000-000000000001'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'member'::community_role, true, NOW())
ON CONFLICT (user_id, community_id) DO NOTHING;

-- 4.3 organiser_payout_accounts
INSERT INTO public.organiser_payout_accounts (
  id, community_id, gateway, gateway_account_id, kyc_status, kyc_updated_at, created_at, updated_at
) VALUES
('c0000000-0000-0000-0000-000000000002'::uuid, 'c0000000-0000-0000-0000-000000000001'::uuid, 'razorpay'::payment_gateway, 'acc_sample_route_001', 'verified'::kyc_status, NOW(), NOW(), NOW())
ON CONFLICT (community_id) DO UPDATE SET kyc_status = EXCLUDED.kyc_status;


-- ------------------------------------------------------------------------------
-- 5. WAIVERS, EVENT SERIES, EVENTS & TICKET TYPES
-- ------------------------------------------------------------------------------

-- 5.1 waivers
INSERT INTO public.waivers (
  id, community_id, title, version, body_md, body_sha256, retention_days, created_at
) VALUES
('d0000000-0000-0000-0000-000000000001'::uuid, 'c0000000-0000-0000-0000-000000000001'::uuid, 'Standard Athletic Participation Waiver', 3, 'I voluntarily assume all physical risks associated with participation in this run.', encode(sha256('Waiver wording v3.0'::bytea), 'hex'), 365, NOW())
ON CONFLICT (version, title, community_id) DO NOTHING;

-- 5.2 event_series
INSERT INTO public.event_series (id, community_id, rrule, starts_on, ends_on, template, created_at) VALUES
('d1000000-0000-0000-0000-000000000001'::uuid, 'c0000000-0000-0000-0000-000000000001'::uuid, 'FREQ=WEEKLY;BYDAY=SU', CURRENT_DATE, CURRENT_DATE + INTERVAL '90 days', '{"title": "Sunday Sunrise Pace Series"}'::jsonb, NOW())
ON CONFLICT (id) DO NOTHING;

-- 5.3 events (base table app_events)
INSERT INTO public.app_events (
  id, community_id, community_name, host_name, host_avatar, title, activity,
  date, date_display, time, location_city, meeting_point, distance_km,
  latitude, longitude, description, capacity, attendee_count, is_paid_event,
  event_price, status, created_at, updated_at
) VALUES
('05000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'Stride Collective', 'Host Captain', '', 'Sunday Sunrise 5K & 10K Pace Run', 'Running', '2026-10-25', 'Sun, 25 Oct', '05:30 AM', 'Chennai', 'Besant Nagar Promenade', 10.0, 13.0827, 80.2707, 'Join our community pace groups with guided warmups and hydration.', 100, 15, true, 99.00, 'published'::event_status, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title;

-- 5.4 event_level_options
INSERT INTO public.event_level_options (id, event_id, position, label, hint, scale_kind, min_value, max_value, unit) VALUES
('d2000000-0000-0000-0000-000000000001'::uuid, '05000000-0000-0000-0000-000000000001'::uuid, 1, 'EASY PACE', '6:30 - 7:30 min/km · Conversational', 'pace_band'::level_scale_kind, 6.5, 7.5, 'min/km'),
('d2000000-0000-0000-0000-000000000002'::uuid, '05000000-0000-0000-0000-000000000001'::uuid, 2, 'MEDIUM PACE', '5:30 - 6:30 min/km · Steady tempo', 'pace_band'::level_scale_kind, 5.5, 6.5, 'min/km'),
('d2000000-0000-0000-0000-000000000003'::uuid, '05000000-0000-0000-0000-000000000001'::uuid, 3, 'FAST PACE', '4:30 - 5:30 min/km · Speed work', 'pace_band'::level_scale_kind, 4.5, 5.5, 'min/km')
ON CONFLICT (event_id, position) DO NOTHING;

-- 5.5 ticket_types
INSERT INTO public.ticket_types (
  id, event_id, config, name, price_paise, price, currency, price_mode,
  seats_per_ticket, min_seats, max_seats, inventory_seats, is_active, created_at, updated_at
) VALUES
('d3000000-0000-0000-0000-000000000002'::uuid, '05000000-0000-0000-0000-000000000001'::uuid, 'single'::ticket_config, 'GENERAL ENTRY PASS', 9900, 99.00, 'INR', 'per_ticket'::price_mode, 1, 1, 1, 100, true, NOW(), NOW())
ON CONFLICT (event_id, config) DO NOTHING;


-- ------------------------------------------------------------------------------
-- 6. ORDERS, BOOKINGS & PAYMENTS
-- ------------------------------------------------------------------------------

-- 6.1 orders
INSERT INTO public.orders (
  id, event_id, ticket_type_id, buyer_user_id, seat_count, subtotal_paise,
  discount_paise, total_paise, currency, status, idempotency_key, paid_at, created_at, updated_at
) VALUES
('f0000000-0000-0000-0000-000000000001'::uuid, '05000000-0000-0000-0000-000000000001'::uuid, 'd3000000-0000-0000-0000-000000000002'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 1, 9900, 0, 9900, 'INR', 'paid'::order_status, 'f0000000-0000-0000-0000-000000000099'::uuid, NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- 6.2 payment_bookings
INSERT INTO public.payment_bookings (
  id, event_id, event_title, event_date, event_date_display, ticket_type_id,
  ticket_type_name, user_id, user_name, user_phone, user_email, amount_paise,
  currency, seats, selected_level, name_visibility, razorpay_order_id, razorpay_payment_id,
  status, created_at, updated_at
) VALUES
('booking_seed_sample_01', '05000000-0000-0000-0000-000000000001', 'Sunday Sunrise 5K & 10K Pace Run', '2026-10-25', 'Sun, 25 Oct', 'd3000000-0000-0000-0000-000000000002', 'GENERAL ENTRY PASS', '24bda7cd-de1d-42d3-a8c7-32e70d32fe71', 'Athlete', '+919963508675', 'athlete@altcrew.app', 9900, 'INR', 1, 'MEDIUM', true, 'order_seed_booking_999', 'pay_sample_test_999', 'CONFIRMED', NOW(), NOW())
ON CONFLICT (razorpay_order_id) DO NOTHING;

-- 6.3 payment_transactions
INSERT INTO public.payment_transactions (
  id, purpose, order_id, payer_user_id, gateway, gateway_order_id, gateway_payment_id,
  amount_paise, currency, method, method_detail, status, amount_refunded_paise, idempotency_key, authorized_at, captured_at, created_at, updated_at
) VALUES
('f1000000-0000-0000-0000-000000000001'::uuid, 'ticket_order'::payment_purpose, 'f0000000-0000-0000-0000-000000000001'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'razorpay'::payment_gateway, 'order_seed_booking_999', 'pay_sample_test_999', 9900, 'INR', 'upi'::payment_method, '{"vpa": "athlete@okhdfcbank"}'::jsonb, 'captured'::payment_status, 0, 'f1000000-0000-0000-0000-000000000099'::uuid, NOW(), NOW(), NOW(), NOW())
ON CONFLICT (gateway_payment_id) DO NOTHING;

-- 6.4 payment_events
INSERT INTO public.payment_events (
  payment_transaction_id, from_status, to_status, source, details, created_at
) VALUES
('f1000000-0000-0000-0000-000000000001'::uuid, 'authorized'::payment_status, 'captured'::payment_status, 'webhook'::payment_event_source, '{"reason": "Payment captured by Razorpay webhook"}'::jsonb, NOW())
ON CONFLICT DO NOTHING;

-- 6.5 payment_webhook_events
INSERT INTO public.payment_webhook_events (
  id, gateway, gateway_event_id, event_type, payload, signature_valid, received_at, processed_at
) VALUES
('f2000000-0000-0000-0000-000000000001'::uuid, 'razorpay'::payment_gateway, 'evt_hook_razorpay_seed_001', 'payment.captured', '{"entity": "event", "event": "payment.captured"}'::jsonb, true, NOW(), NOW())
ON CONFLICT (gateway_event_id, gateway) DO NOTHING;


-- ------------------------------------------------------------------------------
-- 7. TICKETS, WAIVER SIGNATURES & GATE CHECK-IN
-- ------------------------------------------------------------------------------

-- 7.1 tickets
INSERT INTO public.tickets (
  id, event_id, user_id, user_name, user_phone, event_title, event_date, event_date_display,
  event_time, event_location, ticket_type_id, ticket_type_name, price, selected_level, show_name, name_visibility,
  qr_token, qr_code, purchase_date, status, waiver_signed, seats, hidden_by_holder, order_id, created_at, updated_at
) VALUES
('ALT-TK-DEMO-001', '05000000-0000-0000-0000-000000000001', '24bda7cd-de1d-42d3-a8c7-32e70d32fe71', 'Athlete', '+919963508675', 'Sunday Sunrise 5K & 10K Pace Run', '2026-10-25', 'Sun, 25 Oct', '05:30 AM', 'Besant Nagar Promenade', 'd3000000-0000-0000-0000-000000000002', 'GENERAL ENTRY PASS', 99.00, 'MEDIUM', true, true, 'qr_token_sample_001', 'ALT-TK-DEMO-001', NOW(), 'active'::ticket_status, true, 1, false, 'order_seed_booking_999', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET status = 'active'::ticket_status;

-- 7.2 ticket_events
INSERT INTO public.ticket_events (ticket_id, from_status, to_status, actor_user_id, created_at) VALUES
('ALT-TK-DEMO-001', 'unassigned'::ticket_status, 'active'::ticket_status, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, NOW())
ON CONFLICT DO NOTHING;

-- 7.3 ticket_invites (create if not exists and populate)
CREATE TABLE IF NOT EXISTS public.ticket_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id text REFERENCES public.tickets(id) ON DELETE CASCADE,
  inviter_user_id uuid,
  invitee_phone text,
  invitee_name text,
  claim_code text UNIQUE,
  status text DEFAULT 'pending',
  expires_at timestamptz,
  created_at timestamptz DEFAULT now()
);

INSERT INTO public.ticket_invites (
  id, ticket_id, inviter_user_id, invitee_phone, invitee_name, claim_code, status, expires_at, created_at
) VALUES
('07000000-0000-0000-0000-000000000001'::uuid, 'ALT-TK-DEMO-001', '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, '+919515233587', 'Rahul Guest', 'INV-ALT-7788', 'claimed', NOW() + INTERVAL '7 days', NOW())
ON CONFLICT (id) DO NOTHING;

-- 7.4 waiver_signatures
INSERT INTO public.waiver_signatures (
  id, waiver_id, event_id, ticket_id, user_id, user_name, signer_name, user_contact,
  version, waiver_body_sha256, signature_svg, method, signed_at, is_immutable, retain_until, created_at
) VALUES
('07100000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', '05000000-0000-0000-0000-000000000001', 'ALT-TK-DEMO-001', '24bda7cd-de1d-42d3-a8c7-32e70d32fe71', 'Athlete', 'Athlete', '+919963508675', '3.0', encode(sha256('Waiver wording v3.0'::bytea), 'hex'), '<svg><path d="M10 10"/></svg>', 'pre_booking_digital'::signature_method, NOW(), true, CURRENT_DATE + INTERVAL '365 days', NOW())
ON CONFLICT (id) DO NOTHING;

-- 7.5 check_ins
INSERT INTO public.check_ins (
  id, ticket_id, scanned_at, scanner_user_id, gate_name, is_manual
) VALUES
('07200000-0000-0000-0000-000000000001'::uuid, 'ALT-TK-DEMO-001', NOW(), '79f7edb8-c361-46cc-8f99-e113e656bbac'::uuid, 'Main Gate Promenade', false)
ON CONFLICT (id) DO NOTHING;

-- 7.6 check_in_attempts
INSERT INTO public.check_in_attempts (
  ticket_id, event_id, client_check_in_id, method, result, actor_user_id, client_recorded_at, received_at
) VALUES
('ALT-TK-DEMO-001', '05000000-0000-0000-0000-000000000001'::uuid, '07300000-0000-0000-0000-000000000001'::uuid, 'qr_scan'::check_in_method, 'accepted'::check_in_result, '79f7edb8-c361-46cc-8f99-e113e656bbac'::uuid, NOW(), NOW())
ON CONFLICT DO NOTHING;


-- ------------------------------------------------------------------------------
-- 8. MEMBERSHIPS & COMMUNITY SUBSCRIPTIONS
-- ------------------------------------------------------------------------------

-- 8.1 membership_plans
INSERT INTO public.membership_plans (
  id, community_id, name, kind, price_paise, currency, sessions_included, validity_days, is_active, created_at, updated_at
) VALUES
('08000000-0000-0000-0000-000000000001'::uuid, 'c0000000-0000-0000-0000-000000000001'::uuid, 'Stride Pro Runner Pass', 'recurring_monthly'::plan_kind, 49900, 'INR', NULL, 30, true, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- 8.2 memberships
INSERT INTO public.memberships (
  id, plan_id, community_id, user_id, status, gateway_subscription_id, current_period_start, current_period_end, created_at, updated_at
) VALUES
('08100000-0000-0000-0000-000000000001'::uuid, '08000000-0000-0000-0000-000000000001'::uuid, 'c0000000-0000-0000-0000-000000000001'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'active'::membership_status, 'sub_sample_stride_01', NOW(), NOW() + INTERVAL '30 days', NOW(), NOW())
ON CONFLICT (gateway_subscription_id) DO NOTHING;

-- 8.3 membership_charges
INSERT INTO public.membership_charges (
  id, membership_id, period_start, period_end, amount_paise, currency, status, created_at, updated_at
) VALUES
('08200000-0000-0000-0000-000000000001'::uuid, '08100000-0000-0000-0000-000000000001'::uuid, NOW(), NOW() + INTERVAL '30 days', 49900, 'INR', 'paid'::order_status, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- 8.4 membership_events
INSERT INTO public.membership_events (
  membership_id, from_status, to_status, source, note, created_at
) VALUES
('08100000-0000-0000-0000-000000000001'::uuid, 'pending'::membership_status, 'active'::membership_status, 'client'::payment_event_source, 'Athlete activated monthly Pro Pass', NOW())
ON CONFLICT DO NOTHING;


-- ------------------------------------------------------------------------------
-- 9. FINANCIAL LEDGER, PAYOUTS, REFUNDS & RECONCILIATION
-- ------------------------------------------------------------------------------

-- 9.1 ledger_journals
INSERT INTO public.ledger_journals (id, kind, payment_transaction_id, community_id, description, created_at) VALUES
('09000000-0000-0000-0000-000000000001'::uuid, 'ticket_sale', 'f1000000-0000-0000-0000-000000000001'::uuid, 'c0000000-0000-0000-0000-000000000001'::uuid, 'Ticket purchase settlement for Sunday Run', NOW())
ON CONFLICT (id) DO NOTHING;

-- 9.2 ledger_entries
INSERT INTO public.ledger_entries (journal_id, account, community_id, debit_paise, credit_paise, currency, created_at) VALUES
('09000000-0000-0000-0000-000000000001'::uuid, 'gateway_clearing'::ledger_account, 'c0000000-0000-0000-0000-000000000001'::uuid, 9900, 0, 'INR', NOW()),
('09000000-0000-0000-0000-000000000001'::uuid, 'organiser_payable'::ledger_account, 'c0000000-0000-0000-0000-000000000001'::uuid, 0, 9900, 'INR', NOW())
ON CONFLICT DO NOTHING;

-- 9.3 refunds
INSERT INTO public.refunds (
  id, payment_transaction_id, order_id, amount_paise, currency, reason,
  status, speed, initiated_by, gateway_refund_id, idempotency_key, requested_at, processed_at, updated_at
) VALUES
('09100000-0000-0000-0000-000000000001'::uuid, 'f1000000-0000-0000-0000-000000000001'::uuid, 'f0000000-0000-0000-0000-000000000001'::uuid, 9900, 'INR', 'Host rescheduled event timing', 'processed'::refund_status, 'normal'::refund_speed, 'user'::refund_initiator, 'rfnd_sample_seed_001', '09100000-0000-0000-0000-000000000099'::uuid, NOW(), NOW(), NOW())
ON CONFLICT (gateway_refund_id) DO NOTHING;

-- 9.4 refund_events
INSERT INTO public.refund_events (
  refund_id, from_status, to_status, source, details, created_at
) VALUES
('09100000-0000-0000-0000-000000000001'::uuid, 'requested'::refund_status, 'processed'::refund_status, 'webhook'::payment_event_source, '{"note": "Refund processed via Razorpay API"}'::jsonb, NOW())
ON CONFLICT DO NOTHING;

-- 9.5 payouts
INSERT INTO public.payouts (
  id, community_id, payout_account_id, amount_paise, currency, status,
  gateway_transfer_id, period_start, period_end, settled_at, created_at, updated_at
) VALUES
('09200000-0000-0000-0000-000000000001'::uuid, 'c0000000-0000-0000-0000-000000000001'::uuid, 'c0000000-0000-0000-0000-000000000002'::uuid, 95000, 'INR', 'settled'::payout_status, 'pout_sample_seed_001', CURRENT_DATE - INTERVAL '7 days', CURRENT_DATE, NOW(), NOW(), NOW())
ON CONFLICT (gateway_transfer_id) DO NOTHING;

-- 9.6 payout_events
INSERT INTO public.payout_events (
  payout_id, from_status, to_status, source, details, created_at
) VALUES
('09200000-0000-0000-0000-000000000001'::uuid, 'processing'::payout_status, 'settled'::payout_status, 'webhook'::payment_event_source, '{"note": "Payout credited to host account"}'::jsonb, NOW())
ON CONFLICT DO NOTHING;

-- 9.7 reconciliation_runs
INSERT INTO public.reconciliation_runs (
  id, gateway, for_date, started_at, finished_at, transactions_checked, mismatches, report
) VALUES
('09300000-0000-0000-0000-000000000001'::uuid, 'razorpay'::payment_gateway, CURRENT_DATE, NOW() - INTERVAL '5 minutes', NOW(), 150, 0, '{"balanced": true}'::jsonb)
ON CONFLICT (for_date, gateway) DO NOTHING;


-- ------------------------------------------------------------------------------
-- 10. SOCIAL: POSTS, MEDIA, COMMENTS, REACTIONS, REPORTS & CHAT
-- ------------------------------------------------------------------------------

-- 10.1 posts
INSERT INTO public.posts (
  id, community_id, author_user_id, body, event_id, is_pinned, client_post_id, created_at, updated_at
) VALUES
('0a000000-0000-0000-0000-000000000001'::uuid, 'c0000000-0000-0000-0000-000000000001'::uuid, '79f7edb8-c361-46cc-8f99-e113e656bbac'::uuid, 'Sunday Sunrise 10K briefing: Hydration stop at 5KM mark. See everyone at 5:30 AM!', '05000000-0000-0000-0000-000000000001'::uuid, true, '0a010000-0000-0000-0000-000000000001'::uuid, NOW(), NOW())
ON CONFLICT (client_post_id) DO NOTHING;

-- 10.2 post_media
INSERT INTO public.post_media (id, post_id, storage_path, position) VALUES
('0a100000-0000-0000-0000-000000000001'::uuid, '0a000000-0000-0000-0000-000000000001'::uuid, 'posts/media_001.jpg', 1)
ON CONFLICT (position, post_id) DO NOTHING;

-- 10.3 post_comments
INSERT INTO public.post_comments (id, post_id, author_user_id, body, created_at) VALUES
('0a200000-0000-0000-0000-000000000001'::uuid, '0a000000-0000-0000-0000-000000000001'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'Looking forward to pacing the 5:30 min/km bus!', NOW())
ON CONFLICT (id) DO NOTHING;

-- 10.4 post_reactions
INSERT INTO public.post_reactions (post_id, user_id, created_at) VALUES
('0a000000-0000-0000-0000-000000000001'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, NOW())
ON CONFLICT (post_id, user_id) DO NOTHING;

-- 10.5 content_reports
INSERT INTO public.content_reports (
  id, reporter_user_id, target_type, target_id, reason, details, status, created_at
) VALUES
('0a300000-0000-0000-0000-000000000001'::uuid, 'c3e10000-0000-0000-0000-000000000001'::uuid, 'comment'::report_target, '0a200000-0000-0000-0000-000000000001'::uuid, 'inappropriate', 'Testing report pipeline', 'open'::report_status, NOW())
ON CONFLICT (id) DO NOTHING;

-- 10.6 chat_messages
INSERT INTO public.chat_messages (
  id, event_id, sender_user_id, body, is_host_announcement, client_message_id, created_at
) VALUES
('0a400000-0000-0000-0000-000000000001'::uuid, '05000000-0000-0000-0000-000000000001'::uuid, '79f7edb8-c361-46cc-8f99-e113e656bbac'::uuid, 'Welcome new runners! Check the route map in event details.', true, '0a410000-0000-0000-0000-000000000001'::uuid, NOW())
ON CONFLICT (client_message_id) DO NOTHING;


-- ------------------------------------------------------------------------------
-- 11. FLASH ALBUMS & PHOTO VAULT
-- ------------------------------------------------------------------------------

-- 11.1 flash_albums
INSERT INTO public.flash_albums (
  id, event_id, opens_at, closes_at, is_pinned, created_at, updated_at
) VALUES
('0b000000-0000-0000-0000-000000000001'::uuid, '05000000-0000-0000-0000-000000000001'::uuid, NOW(), NOW() + INTERVAL '48 hours', true, NOW(), NOW())
ON CONFLICT (event_id) DO NOTHING;

-- 11.2 album_photos
INSERT INTO public.album_photos (
  id, album_id, uploader_user_id, storage_path, photo_url, width, height, bytes, status, client_upload_id, created_at
) VALUES
('0b100000-0000-0000-0000-000000000001'::uuid, '0b000000-0000-0000-0000-000000000001'::uuid, '79f7edb8-c361-46cc-8f99-e113e656bbac'::uuid, 'albums/finish_line_01.jpg', 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=800', 1200, 800, 245600, 'active'::photo_status, '0b110000-0000-0000-0000-000000000001'::uuid, NOW())
ON CONFLICT (client_upload_id) DO NOTHING;

-- 11.3 photo_tags
INSERT INTO public.photo_tags (photo_id, user_id, tagged_by, created_at) VALUES
('0b100000-0000-0000-0000-000000000001'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, '79f7edb8-c361-46cc-8f99-e113e656bbac'::uuid, NOW())
ON CONFLICT (user_id, photo_id) DO NOTHING;

-- 11.4 photo_shares
INSERT INTO public.photo_shares (photo_id, user_id, target, created_at) VALUES
('0b100000-0000-0000-0000-000000000001'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'system_share', NOW())
ON CONFLICT DO NOTHING;

-- 11.5 photo_removals
INSERT INTO public.photo_removals (photo_id, reason, removed_by_user_id, created_at) VALUES
('0b100000-0000-0000-0000-000000000001'::uuid, 'subject_request'::removal_reason, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, NOW())
ON CONFLICT DO NOTHING;


-- ------------------------------------------------------------------------------
-- 12. ATHLETE LOCKER: SHOES & RUN LOGS
-- ------------------------------------------------------------------------------

-- 12.1 shoes
INSERT INTO public.shoes (
  id, user_id, nickname, brand, model, image_url, starting_km, distance_km,
  replacement_limit_km, wear_threshold_km, is_current, created_at, updated_at
) VALUES
('0c000000-0000-0000-0000-000000000001'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'Sunday Race Day Kicks', 'Nike', 'Vaporfly 3', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400', 0.0, 185.5, 600.0, 500.0, true, NOW(), NOW()),
('0c000000-0000-0000-0000-000000000002'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'Daily Easy Pace Trainer', 'Asics', 'Novablast 4', 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=400', 0.0, 320.0, 750.0, 650.0, false, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- 12.2 run_logs
INSERT INTO public.run_logs (
  id, shoe_id, user_id, distance_km, logged_on, source, event_id, client_log_id, photo_paths, created_at
) VALUES
('0c100000-0000-0000-0000-000000000001'::uuid, '0c000000-0000-0000-0000-000000000001'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 10.0, CURRENT_DATE, 'event_check_in'::run_source, '05000000-0000-0000-0000-000000000001', '0c110000-0000-0000-0000-000000000001'::uuid, '{}'::text[], NOW())
ON CONFLICT (client_log_id) DO NOTHING;


-- ------------------------------------------------------------------------------
-- 13. NOTIFICATIONS SYSTEM
-- ------------------------------------------------------------------------------

-- 13.1 notifications
INSERT INTO public.notifications (
  id, user_id, type, category, title, message, body, dedupe_key, read, created_at
) VALUES
('0d000000-0000-0000-0000-000000000001'::uuid, '24bda7cd-de1d-42d3-a8c7-32e70d32fe71'::uuid, 'event_reminder'::notification_type, 'events', 'Pass Confirmed: Sunday Sunrise 10K', 'Your entry pass has been issued and saved offline. See you at 5:30 AM!', 'Full event details inside the app.', 'notif_dedupe_001', false, NOW())
ON CONFLICT (dedupe_key, user_id) DO NOTHING;

-- 13.2 notification_deliveries
INSERT INTO public.notification_deliveries (
  notification_id, channel, status, provider, provider_message_id, attempted_at
) VALUES
('0d000000-0000-0000-0000-000000000001'::uuid, 'push'::delivery_channel, 'delivered'::delivery_status, 'expo_push', 'msg_fcm_sample_001', NOW())
ON CONFLICT DO NOTHING;

COMMIT;
