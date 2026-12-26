import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { PaymentService } from './payment.service';
import { PaymentBookingService } from './payment-booking.service';
import { AuthenticatedRequest } from '../../middlewares/auth.middleware';
import { AuthService } from '../auth/auth.service';
import { UserRecord } from '../auth/auth.types';
import { TicketService } from '../tickets/ticket.service';
import { TicketRecord } from '../tickets/ticket.types';
import { DatabaseService } from '../../database/db.service';
import { ENV } from '../../config/env.config';

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] || character);

export class PaymentController {
  private static computeCheckoutProof(orderId: string): string {
    return crypto
      .createHmac('sha256', ENV.JWT.ACCESS_SECRET)
      .update(`checkout:${orderId}`)
      .digest('hex');
  }

  private static verifyCheckoutProof(orderId: string, proof?: string): boolean {
    if (!orderId || !proof || typeof proof !== 'string' || !/^[a-f\d]{64}$/i.test(proof)) {
      return false;
    }
    const expected = Buffer.from(PaymentController.computeCheckoutProof(orderId), 'hex');
    const provided = Buffer.from(proof, 'hex');
    return expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
  }

  static async createOrder(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?.sub) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Missing or malformed Authorization header. Expected Bearer token.',
          },
        });
        return;
      }

      const user = await AuthService.getUserProfile(req.user.sub, req.user);
      const order = await PaymentService.createOrder(req.body, user);
      res.status(200).json({ success: true, data: order });
    } catch (error) {
      next(error);
    }
  }

  static async verifyPayment(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const orderId = String(req.body.razorpay_order_id || req.body.orderId || '');
      const hasValidCheckoutProof = PaymentController.verifyCheckoutProof(
        orderId,
        req.body.checkoutProof
      );

      if (!req.user?.sub && !hasValidCheckoutProof) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication is required to verify payment.',
          },
        });
        return;
      }

      if (req.user?.sub && orderId) {
        const booking = await PaymentService.getBookingByOrderId(orderId);
        if (booking && booking.userId !== req.user.sub) {
          res.status(403).json({
            success: false,
            error: {
              code: 'FORBIDDEN',
              message: 'You are not authorized to verify this payment order.',
            },
          });
          return;
        }
      }

      const ticket = await PaymentService.verifyPayment({
        orderId,
        paymentId: req.body.razorpay_payment_id || req.body.paymentId,
        signature: req.body.razorpay_signature || req.body.signature,
      });
      res.status(200).json({ success: true, data: { ticket } });
    } catch (error) {
      next(error);
    }
  }

  static async webhook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!Buffer.isBuffer(req.body)) {
        res.status(400).json({ success: false, error: { code: 'INVALID_WEBHOOK_BODY' } });
        return;
      }

      const signature = req.header('x-razorpay-signature') || '';
      if (!PaymentService.verifyWebhookSignature(req.body, signature)) {
        res.status(400).json({ success: false, error: { code: 'INVALID_WEBHOOK_SIGNATURE' } });
        return;
      }

      const event = JSON.parse(req.body.toString('utf8'));
      if (event.event !== 'payment.captured') {
        res.status(200).json({ success: true, ignored: true });
        return;
      }
      const ticket = await PaymentService.handleCapturedWebhook(event.payload?.payment?.entity);
      res.status(200).json({ success: true, ticketId: ticket.id });
    } catch (error) {
      next(error);
    }
  }

  static async getConfig(_req: Request, res: Response): Promise<void> {
    res.status(200).json({
      success: true,
      data: { keyId: ENV.RAZORPAY.KEY_ID, currency: 'INR' },
    });
  }

  static async checkOrderStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { orderId } = req.params;
      let ticket = TicketService.getTicketByOrderId(orderId);
      if (!ticket && DatabaseService.isConnected()) {
        try {
          const pgResult = await DatabaseService.query('SELECT * FROM public.tickets WHERE order_id = $1 LIMIT 1', [orderId]);
          if (pgResult.rows[0]) {
            const r = pgResult.rows[0];
            const fromDb: TicketRecord = {
              id: r.id,
              eventId: r.event_id,
              eventTitle: r.event_title || 'Alt Crew Athletics Event',
              userId: r.user_id,
              userName: r.user_name,
              userPhone: r.user_phone,
              status: r.status,
              ticketTypeId: r.ticket_type_id,
              ticketTypeName: r.ticket_type_name,
              price: Number(r.price),
              seats: Number(r.seats) || 1,
              selectedLevel: r.selected_level,
              nameVisibility: r.name_visibility,
              waiverSigned: true,
              orderId: r.order_id,
              qrCode: r.qr_code,
              eventDate: r.event_date,
              eventDateDisplay: r.event_date_display,
              eventTime: r.event_time,
              eventLocation: r.event_location,
              eventCoverImage: r.event_cover_image,
              qrSignature: r.qr_signature,
              purchaseDate: r.purchase_date,
            };
            ticket = fromDb;
            TicketService.cacheTicket(fromDb);
          }
        } catch {}
      }
      if (!ticket) {
        const allTickets = await DatabaseService.getCollection<any>('tickets', []);
        ticket = allTickets.find((record: any) => record.orderId === orderId);
        if (ticket) TicketService.cacheTicket(ticket);
      }

      res.status(200).json(ticket
        ? { success: true, status: 'paid', ticket }
        : { success: true, status: 'pending' });
    } catch (error) {
      next(error);
    }
  }

  static async renderCheckoutPage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const orderId = String(req.query.orderId || '');
      const booking = orderId ? await PaymentBookingService.getByOrderId(orderId) : undefined;
      if (!booking || booking.status !== 'PENDING') {
        res.status(404).send('This payment checkout could not be found or is no longer active.');
        return;
      }

      const isTestMode =
        PaymentService.isDevTestCheckoutAllowed() &&
        booking.razorpayOrderId.startsWith('order_test_');
      const nonce = crypto.randomBytes(18).toString('base64');
      const checkoutData = JSON.stringify({
        key: ENV.RAZORPAY.KEY_ID,
        amount: booking.amountPaise,
        currency: booking.currency,
        orderId: booking.razorpayOrderId,
        eventTitle: booking.eventTitle,
        userName: booking.userName,
        userPhone: booking.userPhone,
        userEmail: booking.userEmail,
        testMode: isTestMode,
        checkoutProof: PaymentController.computeCheckoutProof(booking.razorpayOrderId),
      }).replace(/</g, '\\u003c');

      res.setHeader(
        'Content-Security-Policy',
        `default-src 'self'; script-src 'self' 'nonce-${nonce}' https://checkout.razorpay.com https://*.razorpay.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://*.razorpay.com; frame-src https://*.razorpay.com; form-action 'self' https://*.razorpay.com; object-src 'none'; base-uri 'self'`
      );

      const title = escapeHtml(booking.eventTitle);
      const amount = booking.amount.toLocaleString('en-IN');
      res.type('html').send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Alt Crew · Secure Checkout</title>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: #08090c; color: #fff2dc; font-family: system-ui, sans-serif; text-align: center; }
    main { width: 100%; max-width: 440px; padding: 36px 28px; border: 1px solid #262936; border-radius: 24px; background: #12141a; }
    .badge { color: #ff5500; font-weight: 800; font-size: 12px; }
    h1 { margin: 18px 0 8px; font-size: 25px; }
    p { color: #9ca3af; line-height: 1.5; }
    .amount { margin: 28px 0; color: #ff5500; font-size: 42px; font-weight: 900; }
    button { width: 100%; min-height: 56px; border: 0; border-radius: 14px; background: #ff5500; color: #08090c; font-weight: 900; font-size: 15px; cursor: pointer; }
    button:disabled { opacity: .6; cursor: wait; }
    #status { min-height: 24px; margin-top: 18px; }
    #status.error { color: #ff7777; }
  </style>
</head>
<body>
  <main>
    <div class="badge">${isTestMode ? 'TEST CHECKOUT MODE (RAZORPAY KEYS PENDING)' : 'SECURE RAZORPAY CHECKOUT'}</div>
    <h1>ALT CREW ATHLETICS</h1>
    <p>${title}</p>
    <div class="amount">₹${amount}</div>
    <button id="payBtn" type="button">${isTestMode ? `COMPLETE TEST PAYMENT ₹${amount}` : `PAY ₹${amount} VIA RAZORPAY`}</button>
    <p id="status" role="status" aria-live="polite"></p>
  </main>
  <script nonce="${nonce}">
    const CFG = ${checkoutData};
    const button = document.getElementById('payBtn');
    const status = document.getElementById('status');
    const showError = (message) => {
      console.error('[RAZORPAY]', message);
      status.className = 'error';
      status.textContent = message;
      button.disabled = false;
      button.textContent = 'RETRY PAYMENT';
    };

    button.addEventListener('click', async () => {
      if (CFG.testMode) {
        button.disabled = true;
        button.textContent = 'CONFIRMING TEST PAYMENT…';
        status.className = '';
        status.textContent = 'Issuing ticket and updating event count…';
        try {
          const response = await fetch('/api/v1/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: CFG.orderId, checkoutProof: CFG.checkoutProof })
          });
          const result = await response.json();
          if (!response.ok || !result.success || !result.data?.ticket?.id) {
            throw new Error(result.error?.message || 'Test payment confirmation failed.');
          }
          window.location.assign('/api/v1/tickets/' + encodeURIComponent(result.data.ticket.id) + '/page');
        } catch (error) {
          showError(error.message || 'Could not confirm test payment.');
        }
        return;
      }

      if (typeof window.Razorpay !== 'function') {
        showError('Razorpay checkout did not load. Check your internet connection and retry.');
        return;
      }
      button.disabled = true;
      button.textContent = 'OPENING SECURE CHECKOUT…';
      status.className = '';
      status.textContent = '';
      try {
        const checkout = new window.Razorpay({
          key: CFG.key,
          amount: CFG.amount,
          currency: CFG.currency,
          order_id: CFG.orderId,
          name: 'Alt Crew Athletics',
          description: CFG.eventTitle,
          prefill: { name: CFG.userName, email: CFG.userEmail, contact: CFG.userPhone },
          theme: { color: '#FF5500' },
          handler: async (payment) => {
            button.textContent = 'VERIFYING PAYMENT…';
            status.textContent = 'Verifying payment and preparing your ticket…';
            try {
              const response = await fetch('/api/v1/payments/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...payment, checkoutProof: CFG.checkoutProof })
              });
              const result = await response.json();
              if (!response.ok || !result.success || !result.data?.ticket?.id) {
                throw new Error(result.error?.message || 'Payment verification failed.');
              }
              window.location.assign('/api/v1/tickets/' + encodeURIComponent(result.data.ticket.id) + '/page');
            } catch (error) {
              console.error('[RAZORPAY] Payment verification request failed:', error);
              showError(error.message || 'Could not verify payment. Please contact support.');
            }
          },
          modal: {
            ondismiss: () => {
              status.textContent = 'Checkout was closed. You can retry when ready.';
              button.disabled = false;
              button.textContent = 'RETRY PAYMENT';
            }
          }
        });
        checkout.on('payment.failed', (event) => {
          showError(event.error?.description || 'Payment failed. Please try another payment method.');
        });
        checkout.open();
      } catch (error) {
        console.error('[RAZORPAY] Failed to open checkout:', error);
        showError(error.message || 'Could not open Razorpay checkout.');
      }
    });

    window.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => {
        if (button && !button.disabled && !CFG.testMode) {
          button.click();
        }
      }, 400);
    });

    const checkoutScript = document.querySelector('script[src*="checkout.js"]');
    checkoutScript.addEventListener('error', () => showError('Razorpay checkout could not load.'));
  </script>
</body>
</html>`);
    } catch (error) {
      next(error);
    }
  }

  private static hostBankCache = new Map<string, any>();

  private static async saveHostPayoutToPg(cleanPhone: string, data: any): Promise<void> {
    if (!DatabaseService.isConnected() || !cleanPhone) return;
    try {
      const e164 = cleanPhone.length === 10 ? `+91${cleanPhone}` : cleanPhone;
      await DatabaseService.query(
        `UPDATE profiles p
         SET host_payout = $1::jsonb, updated_at = NOW()
         FROM app_users u
         WHERE p.id = u.id
           AND (u.phone_e164 = $2 OR u.phone_e164 = $3 OR RIGHT(REGEXP_REPLACE(COALESCE(u.phone_e164, ''), '[^0-9]', '', 'g'), 10) = $4);`,
        [JSON.stringify(data), e164, cleanPhone, cleanPhone.slice(-10)]
      );
    } catch (err: any) {
      console.warn('[PAYMENT_PG] Failed saving host payout to PG:', err?.message);
    }
  }

  private static async loadHostPayoutFromPg(cleanPhone: string): Promise<any | null> {
    if (!DatabaseService.isConnected() || !cleanPhone) return null;
    try {
      const res = await DatabaseService.query(
        `SELECT p.host_payout
         FROM profiles p
         JOIN app_users u ON p.id = u.id
         WHERE p.host_payout IS NOT NULL
           AND RIGHT(REGEXP_REPLACE(COALESCE(u.phone_e164, ''), '[^0-9]', '', 'g'), 10) = $1
         LIMIT 1;`,
        [cleanPhone.slice(-10)]
      );
      return res.rows[0]?.host_payout || null;
    } catch {
      return null;
    }
  }

  private static assertHostPhoneAccess(req: AuthenticatedRequest, targetPhone10: string): void {
    const callerPhone10 =
      req.user?.contactType === 'phone'
        ? String(req.user.contact || '').replace(/\D/g, '').slice(-10)
        : '';
    if (callerPhone10 && targetPhone10 && callerPhone10 !== targetPhone10) {
      throw {
        statusCode: 403,
        code: 'FORBIDDEN',
        message: 'You are not authorized to view or modify another host payout account.',
      };
    }
  }

  static async hostOnboarding(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { hostPhone, pan, accountNumber, ifsc, accountHolderName, bankName, simulateMismatch } = req.body;
      const cleanPhone = String(hostPhone || '').replace(/\D/g, '').slice(-10);
      if (!cleanPhone) {
        res.status(400).json({ success: false, message: 'Host phone is required' });
        return;
      }
      PaymentController.assertHostPhoneAccess(req, cleanPhone);
      const maskedAccount = accountNumber ? `••••••••${String(accountNumber).slice(-4)}` : '';
      const data = {
        hostPhone: cleanPhone,
        pan: pan || '',
        accountNumber: maskedAccount,
        ifsc: ifsc || '',
        accountHolderName: accountHolderName || '',
        bankName: bankName || '',
        status: simulateMismatch === true ? 'mismatch' : 'verified',
        verifiedAt: new Date().toISOString(),
        razorpayAccountId: `acc_rzp_${cleanPhone}`,
      };
      PaymentController.hostBankCache.set(cleanPhone, data);
      await PaymentController.saveHostPayoutToPg(cleanPhone, data);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async getHostPaymentStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const cleanPhone = String(req.params.hostPhone || '').replace(/\D/g, '').slice(-10);
      PaymentController.assertHostPhoneAccess(req, cleanPhone);
      let cached = cleanPhone ? PaymentController.hostBankCache.get(cleanPhone) : null;
      if (!cached && cleanPhone) {
        cached = await PaymentController.loadHostPayoutFromPg(cleanPhone);
        if (cached) {
          PaymentController.hostBankCache.set(cleanPhone, cached);
        }
      }
      const data = cached || {
        hostPhone: cleanPhone,
        status: 'not_setup',
        pan: '',
        accountNumber: '',
        ifsc: '',
        accountHolderName: '',
        bankName: '',
        razorpayAccountId: '',
        verifiedAt: null,
      };
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async updateHostPaymentStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { hostPhone, status } = req.body;
      const cleanPhone = String(hostPhone || '').replace(/\D/g, '').slice(-10);
      if (!cleanPhone) {
        res.status(400).json({ success: false, message: 'Host phone is required' });
        return;
      }
      PaymentController.assertHostPhoneAccess(req, cleanPhone);
      let existing = PaymentController.hostBankCache.get(cleanPhone);
      if (!existing) {
        existing = await PaymentController.loadHostPayoutFromPg(cleanPhone);
      }
      const data = existing || {
        hostPhone: cleanPhone,
        pan: '',
        accountNumber: '',
        ifsc: '',
        accountHolderName: '',
        bankName: '',
      };
      data.status = status || 'not_setup';
      data.updatedAt = new Date().toISOString();
      PaymentController.hostBankCache.set(cleanPhone, data);
      await PaymentController.saveHostPayoutToPg(cleanPhone, data);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}
