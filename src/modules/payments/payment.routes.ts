import { Router } from 'express';
import { PaymentController } from './payment.controller';
import { optionalAuth, requireAuth } from '../../middlewares/auth.middleware';

const router = Router();

// Create Razorpay server order with anti-tamper amount (Authenticated)
router.post('/create-order', requireAuth, PaymentController.createOrder);

// Verify Razorpay HMAC signature and issue ticket directly to PostgreSQL (Authenticated or checkout-page HMAC proof)
router.post('/verify', optionalAuth, PaymentController.verifyPayment);

// Razorpay sends a signed raw JSON payload; no client authentication is used here.
router.post('/webhook', PaymentController.webhook);

// Public payment gateway configuration (public keyId only)
router.get('/config', PaymentController.getConfig);

// Razorpay interactive checkout page for mobile browser redirection
router.get('/checkout-page', PaymentController.renderCheckoutPage);

// Check payment & ticket status by order ID
router.get('/order-status/:orderId', PaymentController.checkOrderStatus);

// Host payment onboarding & verification endpoints
router.post('/host-onboarding', requireAuth, PaymentController.hostOnboarding);
router.get('/host-status/:hostPhone', requireAuth, PaymentController.getHostPaymentStatus);
router.post('/host-status-toggle', requireAuth, PaymentController.updateHostPaymentStatus);

export const paymentRoutes = router;
