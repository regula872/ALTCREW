import { Router } from 'express';
import { AuthController } from './auth.controller';
import { AuthValidator } from './auth.validator';
import { otpRequestLimiter, otpVerifyLimiter } from '../../middlewares/rateLimiter';
import { requireAuth } from '../../middlewares/auth.middleware';

const router = Router();

/**
 * Public Authentication Routes
 */

// Request OTP (Throttled with anti-brute force limiter)
router.post(
  '/request-otp',
  otpRequestLimiter,
  AuthValidator.validateRequestOtp,
  AuthController.requestOtp
);

// Verify OTP & Exchange for JWT
router.post(
  '/verify-otp',
  otpVerifyLimiter,
  AuthValidator.validateVerifyOtp,
  AuthController.verifyOtp
);

// Refresh Access Token
router.post(
  '/refresh-token',
  AuthValidator.validateRefreshToken,
  AuthController.refreshToken
);

// Get Host Portal info across any device by authenticated user's contact/phone
router.get(
  '/host-portal/:contact',
  requireAuth,
  AuthController.getHostPortal
);

/**
 * Authenticated User Profile Routes
 */

// Get current user session
router.get(
  '/me',
  requireAuth,
  AuthController.getMe
);

// Update user profile / settings
router.put(
  '/profile',
  requireAuth,
  AuthController.updateProfile
);

// Save / unsave events in PostgreSQL profile
router.post(
  '/saved-events/:eventId',
  requireAuth,
  AuthController.saveEvent
);

router.delete(
  '/saved-events/:eventId',
  requireAuth,
  AuthController.removeSavedEvent
);

// Sign out (revokes session token)
router.post(
  '/logout',
  requireAuth,
  AuthController.logout
);

// Delete account & purge data
router.delete(
  '/account',
  requireAuth,
  AuthController.deleteAccount
);

export const authRoutes = router;
