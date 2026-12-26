import { Request, Response, NextFunction } from 'express';
import { TicketService } from './ticket.service';
import { AuthenticatedRequest } from '../../middlewares/auth.middleware';
import { AuthService } from '../auth/auth.service';
import { EventService } from '../events/event.service';
import { WhatsAppBackendService } from './whatsapp.service';
import QRCode from 'qrcode';
import crypto from 'crypto';
import { verifySafeTicketQrPayload } from '../../utils/ticket-qr.util';

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] || character);

const safeJson = (value: string): string =>
  JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export class TicketController {
  /**
   * POST /api/v1/tickets/book
   * Books pass and generates cryptographic QR token (Page 08 & 10)
   */
  static async bookTicket(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const ticket = await TicketService.bookTicket(req.body, user, { requirePaymentForPaid: true });
      res.status(201).json({
        success: true,
        data: { ticket },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/tickets/my-tickets
   * Retrieves athlete's upcoming and past passes (Page 11)
   */
  static async getMyTickets(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.sub;
      const tickets = await TicketService.getUserTickets(userId);
      res.status(200).json({
        success: true,
        data: { tickets, count: tickets.length },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/tickets/:id
   * Single pass details & verified QR code (Owner or Event Host only)
   */
  static async getTicketById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const ticket = await TicketService.getTicketById(id);
      if (ticket.userId !== user.id) {
        const event = await EventService.getEventById(ticket.eventId);
        await EventService.assertEventAuthorized(event, user);
      }
      const qrDataUrl = await QRCode.toDataURL(ticket.qrCode, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 360,
      });
      res.status(200).json({
        success: true,
        data: { ticket: { ...ticket, qrDataUrl } },
      });
    } catch (error) {
      next(error);
    }
  }

  static async verifyTicket(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (req.user?.role !== 'organiser') {
        res.status(403).json({
          success: false,
          error: { code: 'ORGANISER_REQUIRED', message: 'Only event organizers can check in tickets.' },
        });
        return;
      }
      const ticket = await TicketService.getTicketById(req.params.ticketId);
      const event = await EventService.getEventById(ticket.eventId);
      const authorizedHost = await EventService.isEventAuthorized(event, await AuthService.getUserProfile(req.user!.sub, req.user));
      if (!authorizedHost) {
        res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Only the event host or authorized staff can verify tickets for this event.' },
        });
        return;
      }
      const verification = verifySafeTicketQrPayload(ticket.qrCode);
      if (
        !verification.valid ||
        verification.expired ||
        verification.payload?.tid !== ticket.id ||
        verification.payload?.eid !== ticket.eventId ||
        (verification.payload?.uid && verification.payload.uid !== ticket.userId)
      ) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_TICKET_QR', message: verification.reason || 'Ticket QR verification failed.' },
        });
        return;
      }

      const checkedInTicket = await TicketService.markCheckedIn(ticket.id);
      res.status(200).json({
        success: true,
        message: 'Ticket verified and checked in.',
        data: { ticketId: checkedInTicket.id, status: 'CHECKED_IN' },
      });
    } catch (error) {
      next(error);
    }
  }

  static async renderTicketPage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ticket = await TicketService.getTicketById(req.params.id);
      const qrDataUrl = await QRCode.toDataURL(ticket.qrCode, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 420,
      });
      const nonce = crypto.randomBytes(18).toString('base64');
      res.setHeader(
        'Content-Security-Policy',
        `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'`
      );

      const name = escapeHtml(ticket.userName);
      const title = escapeHtml(ticket.eventTitle);
      const date = escapeHtml(ticket.eventDateDisplay || ticket.eventDate);
      const id = escapeHtml(ticket.id);
      const amount = Number(ticket.price || 0).toLocaleString('en-IN');
      res.type('html').send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Alt Crew · Ticket ${id}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 28px; min-height: 100vh; background: #08090c; color: #fff2dc; font-family: system-ui, sans-serif; }
    main { width: 100%; max-width: 520px; margin: 24px auto; padding: 30px; background: #12141a; border: 1px solid #343743; border-radius: 24px; text-align: center; }
    .brand { color: #ff5500; font-size: 12px; font-weight: 900; letter-spacing: 1px; }
    h1 { margin: 14px 0; font-size: 26px; }
    .detail { margin: 10px 0; color: #c3c3c3; }
    .qr { display: block; width: min(100%, 340px); margin: 24px auto; padding: 12px; background: white; border-radius: 12px; }
    .ticket-id { color: #ff5500; font-weight: 800; overflow-wrap: anywhere; }
    .actions { display: flex; gap: 12px; flex-wrap: wrap; }
    button { flex: 1; min-width: 180px; min-height: 50px; border: 0; border-radius: 12px; background: #ff5500; color: #08090c; font-weight: 900; cursor: pointer; }
    @media print { body { padding: 0; background: white; color: #111; } main { margin: 0 auto; border: 0; color: #111; } .actions { display: none; } .detail { color: #333; } }
  </style>
</head>
<body>
  <main id="ticket">
    <div class="brand">ALT CREW ATHLETICS · CONFIRMED PASS</div>
    <h1>${title}</h1>
    <p class="detail">Event date: ${date}${ticket.eventTime ? ` · ${escapeHtml(ticket.eventTime)}` : ''}</p>
    <p class="detail">Athlete: <strong>${name}</strong></p>
    <p class="detail">Ticket ID: <span class="ticket-id">${id}</span></p>
    <p class="detail">Paid: <strong>₹${amount}</strong></p>
    <img id="qr" class="qr" src="${qrDataUrl}" alt="Signed ticket QR code">
    <div class="actions">
      <button id="download" type="button">DOWNLOAD TICKET PNG</button>
      <button id="print" type="button">SAVE AS PDF</button>
    </div>
  </main>
  <script nonce="${nonce}">
    document.getElementById('print').addEventListener('click', () => window.print());
    document.getElementById('download').addEventListener('click', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1120;
      const ctx = canvas.getContext('2d');
      const qr = document.getElementById('qr');
      if (!ctx || !qr.complete) {
        console.error('[TICKET] Ticket image is not ready for download.');
        return;
      }
      ctx.fillStyle = '#08090c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#ff5500';
      ctx.font = 'bold 26px system-ui';
      ctx.fillText('ALT CREW ATHLETICS · CONFIRMED PASS', 60, 80);
      ctx.fillStyle = '#fff2dc';
      ctx.font = 'bold 38px system-ui';
      ctx.fillText(${safeJson(ticket.eventTitle.slice(0, 38))}, 60, 160, 780);
      ctx.fillStyle = '#c3c3c3';
      ctx.font = '26px system-ui';
      ctx.fillText('Event date: ' + ${safeJson(ticket.eventDateDisplay || ticket.eventDate)}, 60, 225);
      ctx.fillText('Athlete: ' + ${safeJson(ticket.userName)}, 60, 275);
      ctx.fillText('Ticket ID: ' + ${safeJson(ticket.id)}, 60, 325, 780);
      ctx.fillText('Paid: ₹' + ${safeJson(amount)}, 60, 375);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(225, 420, 450, 450);
      ctx.drawImage(qr, 240, 435, 420, 420);
      ctx.fillStyle = '#fff2dc';
      ctx.font = '22px system-ui';
      ctx.fillText('Present this QR code at event check-in', 60, 950);
      const link = document.createElement('a');
      link.download = 'alt-crew-ticket-${id}.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    });
  </script>
</body>
</html>`);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/tickets/pacepals/:eventId
   * Retrieves PacePal pace groups with roster privacy filtering (Page 09)
   */
  static async getPacePals(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eventId } = req.params;
      const pacePals = await TicketService.getEventPacePals(eventId);
      res.status(200).json({
        success: true,
        data: { pacePals },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/tickets/pacepals/join
   * Assigns user's pass to a selected pace group (Page 09)
   */
  static async assignPacePal(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const ticket = await TicketService.assignPacePal(req.body, user);
      res.status(200).json({
        success: true,
        data: { ticket },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/tickets/whatsapp-notify
   * Records & logs WhatsApp ticket pass + waiver report notification dispatch from Alt Crew Official
   */
  static async recordWhatsAppNotification(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        ticketId,
        recipientPhone,
        attendeeName,
        eventTitle,
        eventDate,
        eventTime,
        eventLocation,
        selectedPace,
        dispatchedFrom,
      } = req.body;

      const result = await WhatsAppBackendService.sendTicketDispatch({
        ticketId: ticketId || '',
        recipientPhone: recipientPhone || '',
        attendeeName: attendeeName || '',
        eventTitle: eventTitle || '',
        eventDate: eventDate || '',
        eventTime: eventTime || '',
        eventLocation: eventLocation || '',
        selectedPace: selectedPace || '',
        dispatchedFrom,
      });

      res.status(200).json({
        success: true,
        data: {
          notification: {
            id: result.messageId,
            ticketId: ticketId || '',
            recipientPhone: result.targetPhone,
            attendeeName: attendeeName || '',
            status: 'dispatched',
            provider: result.provider,
            dispatchedFrom: dispatchedFrom || 'Alt Crew',
            dispatchedAt: new Date().toISOString(),
            draftText: result.messageText,
            whatsappDeepLink: result.whatsappDeepLink,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/tickets/event/:eventId
   * Retrieves all tickets booked for an event (Host/Gate scanner view)
   */
  static async getEventTickets(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eventId } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const event = await EventService.getEventById(eventId);
      await EventService.assertEventAuthorized(event, user);
      const tickets = await TicketService.getEventTickets(eventId);
      res.status(200).json({
        success: true,
        data: { tickets },
      });
    } catch (error) {
      next(error);
    }
  }

  static async cancelTicket(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const reason = typeof req.body?.reason === 'string' ? req.body.reason : undefined;
      const ticket = await TicketService.cancelTicket(id, reason, user);
      res.status(200).json({ success: true, data: { ticket } });
    } catch (error) {
      next(error);
    }
  }

  static async transferTicket(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const recipientName = String(req.body?.name || req.body?.recipientName || '').trim();
      const recipientPhone = String(req.body?.phone || req.body?.recipientPhone || '').trim();
      if (!recipientName || !recipientPhone) {
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_INPUT', message: 'Recipient name and phone are required.' },
        });
        return;
      }
      const ticket = await TicketService.transferTicket(id, recipientName, recipientPhone, user);
      res.status(200).json({ success: true, data: { ticket } });
    } catch (error) {
      next(error);
    }
  }

  static async updateTicketPace(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const selectedLevel = String(req.body?.selectedLevel || req.body?.pace || '').trim();
      const ticket = await TicketService.updateTicketPace(id, selectedLevel, user);
      res.status(200).json({ success: true, data: { ticket } });
    } catch (error) {
      next(error);
    }
  }

  static async getGroupSeats(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const data = await TicketService.getGroupSeats(id, user);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  static async inviteGroupSeat(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const seatNumber = Math.max(2, Number(req.body?.seatNumber) || 2);
      const guestName = String(req.body?.name || req.body?.guestName || '').trim();
      const guestPhone = String(req.body?.phone || req.body?.guestPhone || '').trim();
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const result = await TicketService.inviteGroupSeat(id, seatNumber, guestName, guestPhone, user);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }

  static async updateGroupSeatStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id, seatNumber } = req.params;
      const user = await AuthService.getUserProfile(req.user!.sub, req.user);
      const seatNum = Math.max(2, Number(seatNumber) || 2);
      const status = req.body?.status === 'claimed' ? 'claimed' : req.body?.status === 'invited' ? 'invited' : 'open';
      const guestName = typeof req.body?.guestName === 'string' ? req.body.guestName : undefined;
      const seats = await TicketService.updateGroupSeatStatus(id, seatNum, status, guestName, user);
      res.status(200).json({ success: true, data: { seats } });
    } catch (error) {
      next(error);
    }
  }
}
