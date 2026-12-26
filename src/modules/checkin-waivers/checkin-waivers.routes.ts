import { Router } from 'express';
import { CheckInWaiverController } from './checkin-waivers.controller';
import { CheckInWaiverValidator } from './checkin-waivers.validator';
import { requireAuth } from '../../middlewares/auth.middleware';

const waiverRouter = Router();
const checkinRouter = Router();

/**
 * Digital Waiver Routes (Page 09b & 13)
 */
waiverRouter.post(
  '/pre-booking-sign',
  requireAuth,
  CheckInWaiverValidator.validatePreBookingSignWaiver,
  CheckInWaiverController.signPreBookingWaiver
);

waiverRouter.post(
  '/sign',
  requireAuth,
  CheckInWaiverValidator.validateSignWaiver,
  CheckInWaiverController.signWaiver
);

waiverRouter.get(
  '/records/:ticketId',
  requireAuth,
  CheckInWaiverController.getWaiverRecord
);

waiverRouter.get(
  '/records/:ticketId/certificate',
  requireAuth,
  CheckInWaiverController.getWaiverCertificate
);

waiverRouter.get(
  '/events/:eventId/stats',
  requireAuth,
  CheckInWaiverController.getEventWaiverStats
);

/**
 * Gate Check-In & Offline Queue Routes (Page 12 & 23)
 */
checkinRouter.post(
  '/verify',
  requireAuth,
  CheckInWaiverValidator.validateCheckIn,
  CheckInWaiverController.performGateCheckIn
);

checkinRouter.post(
  '/sync-queue',
  requireAuth,
  CheckInWaiverValidator.validateSyncQueue,
  CheckInWaiverController.syncOfflineQueue
);

export { waiverRouter, checkinRouter };
