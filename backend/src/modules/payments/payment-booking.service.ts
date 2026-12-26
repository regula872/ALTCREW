import { DatabaseService } from '../../database/db.service';

export type PaymentBookingStatus = 'PENDING' | 'CONFIRMED' | 'FAILED';

export interface PaymentBookingRecord {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventDateDisplay: string;
  ticketTypeId: string;
  ticketTypeName: string;
  userId: string;
  userName: string;
  userPhone: string;
  userEmail: string;
  amount: number;
  amountPaise: number;
  currency: string;
  seats: number;
  selectedLevel: string;
  nameVisibility: boolean;
  signatureRecordId?: string;
  signatureSvg?: string;
  waiverFingerprint?: string;
  waiverVersion?: string;
  questionnaireAnswers?: Array<{ id?: string; question: string; answer: string }>;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  ticketId?: string;
  status: PaymentBookingStatus;
  createdAt: string;
  updatedAt: string;
}

export class PaymentBookingService {
  private static mapRow(row: any): PaymentBookingRecord {
    return {
      id: row.id,
      eventId: row.event_id,
      eventTitle: row.event_title,
      eventDate: row.event_date,
      eventDateDisplay: row.event_date_display,
      ticketTypeId: row.ticket_type_id,
      ticketTypeName: row.ticket_type_name,
      userId: row.user_id,
      userName: row.user_name,
      userPhone: row.user_phone || '',
      userEmail: row.user_email || '',
      amount: Number(row.amount_paise) / 100,
      amountPaise: Number(row.amount_paise),
      currency: row.currency,
      seats: Number(row.seats),
      selectedLevel: row.selected_level || 'default',
      nameVisibility: row.name_visibility,
      signatureRecordId: row.signature_record_id || undefined,
      signatureSvg: row.signature_svg || undefined,
      waiverFingerprint: row.waiver_fingerprint || undefined,
      waiverVersion: row.waiver_version || undefined,
      questionnaireAnswers: Array.isArray(row.questionnaire_answers) ? row.questionnaire_answers : undefined,
      razorpayOrderId: row.razorpay_order_id,
      razorpayPaymentId: row.razorpay_payment_id || undefined,
      ticketId: row.ticket_id || undefined,
      status: row.status,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    };
  }

  static async create(booking: PaymentBookingRecord): Promise<void> {
    await DatabaseService.init();
    if (DatabaseService.isConnected()) {
      await DatabaseService.query(
        `INSERT INTO payment_bookings (
          id, event_id, event_title, event_date, event_date_display, ticket_type_id,
          ticket_type_name, user_id, user_name, user_phone, user_email, amount_paise,
          currency, seats, selected_level, name_visibility, signature_record_id,
          signature_svg, waiver_fingerprint, waiver_version, questionnaire_answers, razorpay_order_id, status,
          created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16,
          $17, $18, $19, $20, $21::jsonb, $22, $23, $24, $25
        )`,
        [
          booking.id, booking.eventId, booking.eventTitle, booking.eventDate,
          booking.eventDateDisplay, booking.ticketTypeId, booking.ticketTypeName,
          booking.userId, booking.userName, booking.userPhone || null,
          booking.userEmail || null, booking.amountPaise, booking.currency,
          booking.seats, booking.selectedLevel, booking.nameVisibility,
          booking.signatureRecordId || null, booking.signatureSvg || null,
          booking.waiverFingerprint || null, booking.waiverVersion || null,
          JSON.stringify(booking.questionnaireAnswers || []),
          booking.razorpayOrderId, booking.status, booking.createdAt, booking.updatedAt,
        ]
      );
      return;
    }

    await DatabaseService.upsert('payment_bookings', booking);
  }

  static async getByOrderId(orderId: string): Promise<PaymentBookingRecord | undefined> {
    await DatabaseService.init();
    if (DatabaseService.isConnected()) {
      const result = await DatabaseService.query(
        'SELECT * FROM payment_bookings WHERE razorpay_order_id = $1 LIMIT 1',
        [orderId]
      );
      return result.rows[0] ? this.mapRow(result.rows[0]) : undefined;
    }

    const bookings = await DatabaseService.getCollection<PaymentBookingRecord>('payment_bookings');
    return bookings.find((booking) => booking.razorpayOrderId === orderId);
  }

  static async update(booking: PaymentBookingRecord): Promise<void> {
    booking.updatedAt = new Date().toISOString();
    await DatabaseService.init();
    if (DatabaseService.isConnected()) {
      await DatabaseService.query(
        `UPDATE payment_bookings
         SET status = $2, razorpay_payment_id = $3, ticket_id = $4, updated_at = $5
         WHERE id = $1`,
        [
          booking.id, booking.status, booking.razorpayPaymentId || null,
          booking.ticketId || null, booking.updatedAt,
        ]
      );
      return;
    }

    await DatabaseService.upsert('payment_bookings', booking);
  }
}
