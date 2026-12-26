import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

const BASE_URL = 'http://localhost:4000';
const DB_URL =
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5432/altcrew';

const pool = new Pool({
  connectionString: DB_URL,
});

interface TestReportItem {
  name: string;
  passed: boolean;
  details: string;
}

const report: TestReportItem[] = [];

function record(name: string, passed: boolean, details: string) {
  report.push({ name, passed, details });
  const icon = passed ? '✅' : '❌';
  console.log(`${icon} [${passed ? 'PASS' : 'FAIL'}] ${name}: ${details}`);
}

async function runLiveIntegrationTest() {
  console.log('====================================================');
  console.log('   ALT CREW LIVE INTEGRATION & DATA FLOW TEST SUITE  ');
  console.log('====================================================\n');

  let hostToken = '';
  let hostUser: any = null;
  let attendeeToken = '';
  let attendeeUser: any = null;
  let createdEventId = '';
  let bookedTicketId = '';

  try {
    // 1. Health check
    const healthRes = await fetch(`${BASE_URL}/api/health`);
    const healthJson = await healthRes.json();
    record(
      'Backend Server Health',
      healthRes.status === 200 && healthJson.status === 'ok',
      `HTTP ${healthRes.status}, service: ${healthJson.service}, uptime: ${healthJson.uptimeSeconds}s`
    );

    // 2. Direct PostgreSQL Health Check
    try {
      const pgRes = await pool.query('SELECT current_database() as db, NOW() as now');
      record(
        'PostgreSQL Direct Connection',
        pgRes.rows.length > 0,
        `Connected to database "${pgRes.rows[0].db}" at ${pgRes.rows[0].now}`
      );
    } catch (pgErr: any) {
      record('PostgreSQL Direct Connection', false, pgErr.message);
    }

    // 3. Host Authentication (login/verify-otp)
    const hostAuthRes = await fetch(`${BASE_URL}/api/v1/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contact: '+91 98765 43210',
        type: 'phone',
        otp: '123456',
        name: 'Live Host Captain',
        role: 'organiser',
      }),
    });
    const hostAuthJson = await hostAuthRes.json();
    hostToken = hostAuthJson?.data?.tokens?.accessToken || '';
    hostUser = hostAuthJson?.data?.user;
    record(
      'Host Authentication & JWT Generation',
      hostAuthRes.status === 200 && !!hostToken,
      `Host authenticated: id=${hostUser?.id}, phone=${hostUser?.phone}, tokenReceived=${!!hostToken}`
    );

    // 4. Attendee Authentication (login/verify-otp)
    const attAuthRes = await fetch(`${BASE_URL}/api/v1/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contact: '+91 91234 56789',
        type: 'phone',
        otp: '123456',
        name: 'Live Athlete Runner',
        role: 'attendee',
      }),
    });
    const attAuthJson = await attAuthRes.json();
    attendeeToken = attAuthJson?.data?.tokens?.accessToken || '';
    attendeeUser = attAuthJson?.data?.user;
    record(
      'Attendee Authentication & JWT Generation',
      attAuthRes.status === 200 && !!attendeeToken,
      `Attendee authenticated: id=${attendeeUser?.id}, phone=${attendeeUser?.phone}, tokenReceived=${!!attendeeToken}`
    );

    // 5. Host Creates Event (POST /api/v1/events)
    const uniqueSuffix = Date.now().toString().slice(-6);
    const eventCreatePayload = {
      title: `E2E Live Verification Run ${uniqueSuffix}`,
      activity: 'Running',
      communityId: 'comm_stride',
      communityName: 'Stride Collective',
      hostName: hostUser?.name || 'Live Host Captain',
      hostAvatar: '',
      date: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
      dateDisplay: 'Sun 25 Oct',
      time: '06:30 AM',
      meetingPoint: 'Cubbon Park Bandstand Gate 2',
      locationCity: 'Bengaluru',
      coordinates: { latitude: 12.9763, longitude: 77.5929 },
      description: 'End-to-end live testing session for verification.',
      capacity: 2,
      isPaidEvent: true,
      eventPrice: 199,
      ticketTypes: [
        {
          id: `tt_${uniqueSuffix}`,
          name: 'General Runner Pass',
          price: 199,
          totalQuantity: 2,
          availableQuantity: 2,
          description: 'Official timing, hydration & pace support',
        },
      ],
      levels: [
        { id: 'lvl_1', name: '5K - 6:00 min/km', distanceKm: 5, targetPace: '6:00' },
        { id: 'lvl_2', name: '10K - 5:30 min/km', distanceKm: 10, targetPace: '5:30' },
      ],
    };

    const createEvtRes = await fetch(`${BASE_URL}/api/v1/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${hostToken}`,
      },
      body: JSON.stringify(eventCreatePayload),
    });
    const createEvtJson = await createEvtRes.json();
    const createdEvent = createEvtJson?.data?.event;
    createdEventId = createdEvent?.id || '';

    record(
      'Host Event Creation (POST /api/v1/events)',
      createEvtRes.status === 201 && !!createdEventId,
      `Event created: id=${createdEventId}, title="${createdEvent?.title}", capacity=${createdEvent?.capacity}`
    );

    // 6. Verify Event Persistence in PostgreSQL app_events table
    try {
      const pgEvt = await pool.query(
        'SELECT id, title, meeting_point, capacity, attendee_count, status FROM app_events WHERE id = $1',
        [createdEventId]
      );
      record(
        'Event Persisted in PostgreSQL app_events',
        pgEvt.rows.length === 1 && pgEvt.rows[0].title === eventCreatePayload.title,
        `PostgreSQL record found: id=${pgEvt.rows[0]?.id}, title="${pgEvt.rows[0]?.title}", capacity=${pgEvt.rows[0]?.capacity}, status=${pgEvt.rows[0]?.status}`
      );
    } catch (pgErr: any) {
      record('Event Persisted in PostgreSQL app_events', false, pgErr.message);
    }

    // 7. Attendee Event Discovery (GET /api/v1/events)
    const discoveryRes = await fetch(`${BASE_URL}/api/v1/events`);
    const discoveryJson = await discoveryRes.json();
    const discoveredEvents: any[] = discoveryJson?.data?.events || [];
    const foundInDiscovery = discoveredEvents.find((e) => e.id === createdEventId);
    record(
      'Attendee Event Discovery Propagation (GET /api/v1/events)',
      !!foundInDiscovery,
      `Event discovered by attendee: id=${foundInDiscovery?.id}, meetingPoint="${foundInDiscovery?.meetingPoint}", price=${foundInDiscovery?.eventPrice}`
    );

    // 8. Host Updates Event (PATCH /api/v1/events/:id)
    const updateRes = await fetch(`${BASE_URL}/api/v1/events/${createdEventId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${hostToken}`,
      },
      body: JSON.stringify({
        title: `E2E Live Run ${uniqueSuffix} [UPDATED]`,
        meetingPoint: 'Cubbon Park Main Pavilion',
        description: 'Updated meeting point and guidelines.',
      }),
    });
    const updateJson = await updateRes.json();
    const updatedEvt = updateJson?.data?.event;
    record(
      'Host Event Update (PATCH /api/v1/events/:id)',
      updateRes.status === 200 &&
        updatedEvt?.meetingPoint === 'Cubbon Park Main Pavilion',
      `Event updated: title="${updatedEvt?.title}", meetingPoint="${updatedEvt?.meetingPoint}"`
    );

    // Verify updated values in PostgreSQL
    try {
      const pgUpdated = await pool.query(
        'SELECT title, meeting_point FROM app_events WHERE id = $1',
        [createdEventId]
      );
      record(
        'Event Update Persisted in PostgreSQL',
        pgUpdated.rows[0]?.meeting_point === 'Cubbon Park Main Pavilion',
        `PostgreSQL confirmed: meeting_point="${pgUpdated.rows[0]?.meeting_point}"`
      );
    } catch (pgErr: any) {
      record('Event Update Persisted in PostgreSQL', false, pgErr.message);
    }

    // 9. Attendee Books Ticket (POST /api/v1/tickets/book)
    const bookRes = await fetch(`${BASE_URL}/api/v1/tickets/book`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${attendeeToken}`,
      },
      body: JSON.stringify({
        eventId: createdEventId,
        ticketTypeId: `tt_${uniqueSuffix}`,
        selectedLevel: '10K - 5:30 min/km',
        nameVisibility: true,
        userPhone: '+91 91234 56789',
        userName: 'Live Athlete Runner',
        waiverSigned: true,
        waiverVersion: '3.0',
      }),
    });
    const bookJson = await bookRes.json();
    const bookedTicket = bookJson?.data?.ticket;
    bookedTicketId = bookedTicket?.id || '';
    record(
      'Attendee Ticket Booking (POST /api/v1/tickets/book)',
      bookRes.status === 201 && !!bookedTicketId && !!bookedTicket?.qrSignature,
      `Ticket pass issued: id=${bookedTicketId}, eventId=${bookedTicket?.eventId}, qrSigLen=${bookedTicket?.qrSignature?.length}, status=${bookedTicket?.status}`
    );

    // 10. Verify Ticket Persistence & Capacity Decrement in PostgreSQL
    try {
      const pgTicket = await pool.query(
        'SELECT id, event_id, user_name, status, qr_signature FROM tickets WHERE id = $1',
        [bookedTicketId]
      );
      const pgEvtCount = await pool.query(
        'SELECT attendee_count, capacity FROM app_events WHERE id = $1',
        [createdEventId]
      );
      record(
        'Ticket Persisted in PostgreSQL tickets table',
        pgTicket.rows.length === 1 && pgTicket.rows[0].status === 'active',
        `PostgreSQL ticket verified: id=${pgTicket.rows[0]?.id}, attendee="${pgTicket.rows[0]?.user_name}", status=${pgTicket.rows[0]?.status}`
      );
      record(
        'Event attendee_count Synchronized in PostgreSQL',
        pgEvtCount.rows[0]?.attendee_count === 1,
        `PostgreSQL app_events attendee_count=${pgEvtCount.rows[0]?.attendee_count} / capacity=${pgEvtCount.rows[0]?.capacity}`
      );
    } catch (pgErr: any) {
      record('Ticket Persisted in PostgreSQL tickets table', false, pgErr.message);
    }

    // 11. Host Event Tickets / Guest List (GET /api/v1/tickets/event/:eventId)
    const hostRosterRes = await fetch(`${BASE_URL}/api/v1/tickets/event/${createdEventId}`, {
      headers: { Authorization: `Bearer ${hostToken}` },
    });
    const hostRosterJson = await hostRosterRes.json();
    const eventRoster: any[] = hostRosterJson?.data?.tickets || [];
    const attendeeInRoster = eventRoster.find((t) => t.id === bookedTicketId);
    record(
      'Host Event Guest List Propagation (GET /api/v1/tickets/event/:id)',
      hostRosterRes.status === 200 && !!attendeeInRoster,
      `Attendee found on host roster: ticketId=${attendeeInRoster?.id}, name="${attendeeInRoster?.userName}", waiverSigned=${attendeeInRoster?.waiverSigned}`
    );

    // 12. Host Gate Check-In (POST /api/v1/checkin/verify)
    const checkinRes = await fetch(`${BASE_URL}/api/v1/checkin/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${hostToken}`,
      },
      body: JSON.stringify({
        ticketId: bookedTicketId,
        eventId: createdEventId,
        scannerStaffName: 'Host Gate Scanner',
        scannerUserId: hostUser?.id,
        scannerRole: 'organiser',
      }),
    });
    const checkinJson = await checkinRes.json();
    const checkinResult = checkinJson?.data;
    record(
      'Host Gate Check-In Verification (POST /api/v1/checkin/verify)',
      checkinRes.status === 200 && checkinResult?.success === true && checkinResult?.status === 'checked_in',
      `Check-in result: success=${checkinResult?.success}, status=${checkinResult?.status}, message="${checkinResult?.message}"`
    );

    // 13. Verify Check-In Status in PostgreSQL
    try {
      const pgCheckedInTicket = await pool.query(
        'SELECT id, status, checked_in_at FROM tickets WHERE id = $1',
        [bookedTicketId]
      );
      record(
        'Check-In Status Persisted to PostgreSQL',
        pgCheckedInTicket.rows[0]?.status === 'checked_in' &&
          !!pgCheckedInTicket.rows[0]?.checked_in_at,
        `PostgreSQL confirmed ticket status=${pgCheckedInTicket.rows[0]?.status}, checked_in_at=${pgCheckedInTicket.rows[0]?.checked_in_at}`
      );
    } catch (pgErr: any) {
      record('Check-In Status Persisted to PostgreSQL', false, pgErr.message);
    }

    // 14. Anti-Duplicate Gate Scan (Second scan of the same ticket)
    const duplicateRes = await fetch(`${BASE_URL}/api/v1/checkin/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${hostToken}`,
      },
      body: JSON.stringify({
        ticketId: bookedTicketId,
        eventId: createdEventId,
        scannerStaffName: 'Host Gate Scanner',
        scannerUserId: hostUser?.id,
        scannerRole: 'organiser',
      }),
    });
    const duplicateJson = await duplicateRes.json();
    const duplicateResult = duplicateJson?.data;
    record(
      'Anti-Duplicate Gate Scan Enforcement',
      duplicateResult?.status === 'already_checked_in',
      `Duplicate scan prevented: status=${duplicateResult?.status}, message="${duplicateResult?.message}"`
    );

    // 15. Capacity Boundary & Sold Out Enforcement
    // Book ticket 2 (fills capacity 2/2)
    const bookRes2 = await fetch(`${BASE_URL}/api/v1/tickets/book`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${attendeeToken}`,
      },
      body: JSON.stringify({
        eventId: createdEventId,
        ticketTypeId: `tt_${uniqueSuffix}`,
        selectedLevel: '5K - 6:00 min/km',
        nameVisibility: false,
        userPhone: '+91 99999 88888',
        userName: 'Second Athlete',
      }),
    });
    const bookJson2 = await bookRes2.json();
    const secondTicketId = bookJson2?.data?.ticket?.id;

    // Now capacity is 2/2. Attempt ticket 3:
    const overbookRes = await fetch(`${BASE_URL}/api/v1/tickets/book`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${attendeeToken}`,
      },
      body: JSON.stringify({
        eventId: createdEventId,
        ticketTypeId: `tt_${uniqueSuffix}`,
        selectedLevel: '5K - 6:00 min/km',
        nameVisibility: true,
        userPhone: '+91 77777 66666',
        userName: 'Third Overbooked Athlete',
      }),
    });
    const overbookJson = await overbookRes.json();
    record(
      'Capacity & Sold-Out Enforcement (HTTP 400 EVENT_SOLD_OUT)',
      overbookRes.status === 400 &&
        (overbookJson?.error?.code === 'EVENT_SOLD_OUT' ||
          overbookJson?.error?.code === 'TIER_EXHAUSTED'),
      `Overbooking blocked: HTTP ${overbookRes.status}, error code=${overbookJson?.error?.code}, message="${overbookJson?.error?.message}"`
    );

    // 16. Host Cancels Event (POST /api/v1/events/:id/cancel)
    const cancelRes = await fetch(`${BASE_URL}/api/v1/events/${createdEventId}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${hostToken}`,
      },
      body: JSON.stringify({ reason: 'Severe tropical rainstorm weather alert' }),
    });
    const cancelJson = await cancelRes.json();
    const cancelledEvt = cancelJson?.data?.event;
    record(
      'Host Event Cancellation (POST /api/v1/events/:id/cancel)',
      cancelRes.status === 200 && cancelledEvt?.status === 'cancelled',
      `Event cancelled: status=${cancelledEvt?.status}, id=${cancelledEvt?.id}`
    );

    // Verify cancellation in PostgreSQL
    try {
      const pgCancelled = await pool.query(
        'SELECT id, status FROM app_events WHERE id = $1',
        [createdEventId]
      );
      record(
        'Event Cancellation Persisted to PostgreSQL',
        pgCancelled.rows[0]?.status === 'cancelled',
        `PostgreSQL confirmed event status=${pgCancelled.rows[0]?.status}`
      );
    } catch (pgErr: any) {
      record('Event Cancellation Persisted to PostgreSQL', false, pgErr.message);
    }

    // Verify cancellation in Attendee Discovery Feed
    const discoveryCancelledRes = await fetch(`${BASE_URL}/api/v1/events`);
    const discoveryCancelledJson = await discoveryCancelledRes.json();
    const foundCancelled = (discoveryCancelledJson?.data?.events || []).find(
      (e: any) => e.id === createdEventId
    );
    record(
      'Attendee Side Reflects Event Cancellation Status',
      foundCancelled?.status === 'cancelled',
      `Attendee view verified: event ${foundCancelled?.id} status="${foundCancelled?.status}"`
    );

    // Clean up test records
    await pool.query('DELETE FROM tickets WHERE event_id = $1', [createdEventId]);
    await pool.query('DELETE FROM app_events WHERE id = $1', [createdEventId]);
    console.log(`\n🧹 Cleaned up test event and tickets (${createdEventId}) from PostgreSQL.`);
  } catch (err: any) {
    record('Unexpected Test Suite Exception', false, err.message);
  } finally {
    await pool.end();
  }

  // Summary
  const passedCount = report.filter((r) => r.passed).length;
  const totalCount = report.length;

  console.log('\n====================================================');
  console.log(`  INTEGRATION TEST SUMMARY: ${passedCount}/${totalCount} TESTS PASSED  `);
  console.log('====================================================');

  if (passedCount === totalCount) {
    console.log('🎉 ALL INTEGRATION FLOWS VERIFIED WITH LIVE DATABASE & APIs!\n');
    process.exit(0);
  } else {
    console.error(`⚠️ ${totalCount - passedCount} TEST(S) FAILED.\n`);
    process.exit(1);
  }
}

runLiveIntegrationTest();
