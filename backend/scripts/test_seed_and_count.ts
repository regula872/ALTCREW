import { DatabaseService } from '../src/database/db.service';
import fs from 'fs';
import path from 'path';

async function run() {
  try {
    await DatabaseService.init();
    console.log('[INFO] Connected to Database successfully.');

    const sqlPath = path.join(__dirname, 'seed_all_public_tables.sql');
    const sql = fs.readFileSync(sqlPath, 'utf-8');

    console.log('[INFO] Executing seed_all_public_tables.sql...');
    await DatabaseService.query(sql);
    console.log('[SUCCESS] All seeds executed successfully!\n');

    const tables = [
      'activity_level_presets', 'activity_types', 'album_photos', 'chat_messages',
      'check_in_attempts', 'check_ins', 'communities', 'community_members',
      'content_reports', 'event_level_options', 'event_series', 'app_events',
      'flash_albums', 'ledger_entries', 'ledger_journals', 'membership_charges',
      'membership_events', 'membership_plans', 'memberships', 'notification_deliveries',
      'notification_preferences', 'notifications', 'orders', 'organiser_payout_accounts',
      'payment_bookings', 'payment_events', 'payment_transactions', 'payment_webhook_events',
      'payout_events', 'payouts', 'photo_removals', 'photo_shares', 'photo_tags',
      'post_comments', 'post_media', 'post_reactions', 'posts', 'profiles',
      'push_tokens', 'reconciliation_runs', 'refund_events', 'refunds', 'run_logs',
      'search_synonyms', 'shoes', 'staff_users', 'support_ticket_events', 'support_tickets',
      'ticket_events', 'ticket_invites', 'ticket_types', 'tickets', 'user_activity_interests',
      'user_blocks', 'waiver_signatures', 'waivers'
    ];

    console.log('----------------------------------------------------');
    console.log('TABLE NAME                   | ROW COUNT');
    console.log('----------------------------------------------------');
    for (const t of tables) {
      try {
        const res = await DatabaseService.query(`SELECT count(*) FROM public.${t}`);
        console.log(`${t.padEnd(28)} | ${res.rows[0].count}`);
      } catch (err: any) {
        console.log(`${t.padEnd(28)} | ERROR: ${err.message}`);
      }
    }
    console.log('----------------------------------------------------');
  } catch (err: any) {
    console.error('[ERROR]', err);
  } finally {
    process.exit(0);
  }
}

run();
