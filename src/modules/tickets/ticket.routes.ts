import { Router } from 'express';
import { TicketController } from './ticket.controller';
import { TicketValidator } from './ticket.validator';
import { requireAuth, optionalAuth } from '../../middlewares/auth.middleware';

const router = Router();

// Retrieve PacePals for an event (Page 09)
router.get(
  '/pacepals/:eventId',
  TicketController.getPacePals
);

// Book ticket pass with cryptographic QR code (Authenticated)
router.post(
  '/book',
  requireAuth,
  TicketValidator.validateBookTicket,
  TicketController.bookTicket
);

// Retrieve current user's tickets (Authenticated) (Page 11)
router.get(
  '/my-tickets',
  requireAuth,
  TicketController.getMyTickets
);

// Authenticated: Join a PacePal pace group (Page 09)
router.post(
  '/pacepals/join',
  requireAuth,
  TicketValidator.validateAssignPacePal,
  TicketController.assignPacePal
);

// Get all tickets for an event (Host/Co-host Gate scanner view only)
router.get(
  '/event/:eventId',
  requireAuth,
  TicketController.getEventTickets
);

// Gate scanner endpoints; QR payloads are signed and a successful scan is single-use.
router.get(
  '/verify/:ticketId',
  requireAuth,
  TicketController.verifyTicket
);

router.get(
  '/:id/page',
  requireAuth,
  TicketController.renderTicketPage
);

// Get single ticket pass by ID (Owner or Event Host only)
router.get(
  '/:id',
  requireAuth,
  TicketController.getTicketById
);

// Cancel & refund a booked ticket (Owner or Event Host only)
router.post(
  '/:id/cancel',
  requireAuth,
  TicketController.cancelTicket
);

// Transfer / pass a ticket to a friend (Owner only)
router.post(
  '/:id/transfer',
  requireAuth,
  TicketController.transferTicket
);

// Update selected pace level on a booked ticket (Owner only)
router.patch(
  '/:id/pace',
  requireAuth,
  TicketController.updateTicketPace
);

// Group ticket seats & friend invite endpoints (Owner only)
router.get(
  '/:id/seats',
  requireAuth,
  TicketController.getGroupSeats
);

router.post(
  '/:id/seats/invite',
  requireAuth,
  TicketController.inviteGroupSeat
);

router.patch(
  '/:id/seats/:seatNumber',
  requireAuth,
  TicketController.updateGroupSeatStatus
);

// WhatsApp ticket & waiver notification dispatch logging (Authenticated)
router.post(
  '/whatsapp-notify',
  requireAuth,
  TicketController.recordWhatsAppNotification
);

export const ticketRoutes = router;
