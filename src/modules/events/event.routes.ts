import { Router } from 'express';
import { EventController } from './event.controller';
import { EventValidator } from './event.validator';
import { requireAuth, optionalAuth } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';

const router = Router();

/**
 * Public Discovery Routes (Pages 04, 05, 06)
 */

// Discover & search events with closest-first Haversine sorting
router.get(
  '/',
  EventValidator.validateFilterQuery,
  EventController.getEvents
);

// Get event details, waivers, tiers, meeting coordinates
router.get(
  '/:id',
  EventController.getEventById
);

// Get event chat messages
router.get(
  '/:id/chat',
  EventController.getEventChat
);

/**
 * Authenticated Community Chat & Management Routes (Pages 07, 22)
 */

// Post a verified attendee chat message
router.post(
  '/:id/chat',
  requireAuth,
  EventValidator.validateChatMessage,
  EventController.postChatMessage
);

// Create new event (Authenticated organisers / hosts)
router.post(
  '/',
  requireAuth,
  requireRole('organiser'),
  EventValidator.validateCreateEvent,
  EventController.createEvent
);

// Update event details, date, time, location, pricing, capacity, or status
router.patch(
  '/:id',
  requireAuth,
  requireRole('organiser'),
  EventController.updateEvent
);

// Cancel event
router.post(
  '/:id/cancel',
  requireAuth,
  requireRole('organiser'),
  EventController.cancelEvent
);

// Waitlist endpoints for sold-out events
router.get(
  '/:id/waitlist',
  optionalAuth,
  EventController.getWaitlistStatus
);

router.post(
  '/:id/waitlist',
  requireAuth,
  EventController.joinWaitlist
);

router.delete(
  '/:id/waitlist',
  requireAuth,
  EventController.leaveWaitlist
);

// Private post-event athlete feedback
router.post(
  '/:id/feedback',
  requireAuth,
  EventController.submitFeedback
);

router.get(
  '/:id/feedback',
  requireAuth,
  requireRole('organiser'),
  EventController.getEventFeedback
);

// Delete event
router.delete(
  '/:id',
  requireAuth,
  requireRole('organiser'),
  EventController.deleteEvent
);

export const eventRoutes = router;
