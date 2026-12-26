import { Platform } from 'react-native';
import { ApiClient, getDevBackendUrl } from './apiClient';
import { AltEvent, TicketTypeOption } from '../types';

export interface RazorpayOrder {
  orderId: string;
  amount: number; // in paise (e.g. 29900)
  amountInRupees: number; // in INR (e.g. 299)
  currency: string;
  keyId: string;
  receipt: string;
}

export interface PaymentSuccessPayload {
  orderId: string;
  paymentId: string;
  signature: string;
  verifiedTicket?: any;
}

export class RazorpayService {
  private static scriptLoaded = false;
  private static scriptPromise: Promise<boolean> | null = null;
  private static activePollCancel: (() => void) | null = null;

  /**
   * Dynamically loads the Razorpay Standard Checkout SDK in Web environments.
   */
  static async loadScript(): Promise<boolean> {
    if (this.scriptLoaded && typeof (window as any).Razorpay !== 'undefined') {
      return true;
    }
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return false;
    }

    if (this.scriptPromise) {
      return this.scriptPromise;
    }

    this.scriptPromise = new Promise((resolve) => {
      const existingScript = document.getElementById('razorpay-checkout-script');
      if (existingScript && (existingScript as HTMLScriptElement).dataset.rzpLoadState !== 'error') {
        const script = existingScript as HTMLScriptElement;
        if (typeof (window as any).Razorpay !== 'undefined') {
          this.scriptLoaded = true;
          resolve(true);
        } else {
          if (script.dataset.rzpLoadState === 'loaded') {
            console.error('[RAZORPAY] checkout.js loaded without exposing the Razorpay SDK');
            resolve(false);
            return;
          }
          script.addEventListener('load', () => {
            this.scriptLoaded = true;
            script.dataset.rzpLoadState = 'loaded';
            resolve(true);
          }, { once: true });
          script.addEventListener('error', () => {
            console.error('[RAZORPAY] Existing checkout.js script failed to load');
            this.scriptPromise = null;
            resolve(false);
          }, { once: true });
        }
        return;
      }
      existingScript?.remove();

      const script = document.createElement('script');
      script.id = 'razorpay-checkout-script';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.dataset.rzpLoadState = 'loading';
      script.onload = () => {
        this.scriptLoaded = true;
        script.dataset.rzpLoadState = 'loaded';
        resolve(true);
      };
      script.onerror = () => {
        console.error('[RAZORPAY] Failed to load Razorpay checkout.js script');
        script.dataset.rzpLoadState = 'error';
        script.remove();
        this.scriptPromise = null;
        resolve(false);
      };
      document.body.appendChild(script);
    });
    return this.scriptPromise;
  }

  /**
   * Creates a payment order using the backend's authoritative event ticket price.
   * CONFIDENTIALITY: RAZORPAY_KEY_SECRET is strictly kept on the server.
   */
  static async createOrder(params: {
    eventId: string;
    ticketTypeId: string;
    amount?: number;
    currency?: string;
    eventTitle?: string;
    userId?: string;
    userName?: string;
    userPhone?: string;
    userEmail?: string;
    selectedLevel?: string;
    signatureRecordId?: string;
    signatureSvg?: string;
    waiverFingerprint?: string;
    waiverVersion?: string;
    nameVisibility?: boolean;
    seats?: number;
    questionnaireAnswers?: Array<{ id?: string; question: string; answer: string }>;
  }): Promise<RazorpayOrder> {
    let res: { data: RazorpayOrder } | RazorpayOrder;
    try {
      res = await ApiClient.request<{ data: RazorpayOrder } | RazorpayOrder>('/api/v1/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({
          eventId: params.eventId,
          ticketTypeId: params.ticketTypeId,
          userId: params.userId,
          userName: params.userName,
          userPhone: params.userPhone,
          userEmail: params.userEmail,
          selectedLevel: params.selectedLevel,
          signatureRecordId: params.signatureRecordId,
          signatureSvg: params.signatureSvg,
          waiverFingerprint: params.waiverFingerprint,
          waiverVersion: params.waiverVersion,
          nameVisibility: params.nameVisibility,
          seats: params.seats,
          questionnaireAnswers: params.questionnaireAnswers,
        }),
      });
    } catch (error) {
      console.error('[RAZORPAY] Failed to create payment order:', error);
      throw error;
    }

    const orderData = (res as any)?.data || res;
    if (!orderData?.orderId) {
      throw new Error('Failed to generate secure Razorpay order ID.');
    }
    return orderData;
  }

  static createCheckoutPageUrl(order: RazorpayOrder): string {
    const query = new URLSearchParams({ orderId: order.orderId });
    return `${getDevBackendUrl()}/api/v1/payments/checkout-page?${query.toString()}`;
  }

  /**
   * Polls the backend to check if an order has been paid and verified in PostgreSQL.
   */
  static pollForPaymentStatus(
    orderId: string,
    onSuccessCallback: (ticket: any) => void,
    maxAttempts = 60,
    intervalMs = 2500
  ): () => void {
    if (this.activePollCancel) {
      this.activePollCancel();
      this.activePollCancel = null;
    }

    let attempts = 0;
    let stopped = false;

    const intervalId = setInterval(async () => {
      if (stopped) return;
      attempts++;
      try {
        const res = await ApiClient.request<{ success: boolean; status: string; ticket?: any }>(
          `/api/v1/payments/order-status/${orderId}`,
          { method: 'GET' }
        );

        if (res?.status === 'paid' && res?.ticket) {
          stopped = true;
          clearInterval(intervalId);
          this.activePollCancel = null;
          onSuccessCallback(res.ticket);
        }
      } catch (err) {
        // Silently retry
      }

      if (attempts >= maxAttempts) {
        stopped = true;
        clearInterval(intervalId);
        this.activePollCancel = null;
      }
    }, intervalMs);

    const cancelFn = () => {
      stopped = true;
      clearInterval(intervalId);
    };

    this.activePollCancel = cancelFn;
    return cancelFn;
  }

  /**
   * Opens the Razorpay Standard Checkout gateway modal or redirects on mobile.
   */
  static async openCheckout(options: {
    order: RazorpayOrder;
    event: AltEvent;
    tier: TicketTypeOption;
    userName: string;
    userPhone: string;
    userEmail?: string;
    bookingData?: any;
    onSuccess: (payment: PaymentSuccessPayload) => void;
    onError: (error: any) => void;
    onDismiss?: () => void;
  }): Promise<void> {
    const { order, event, tier, userName, userPhone, userEmail, bookingData, onSuccess, onError, onDismiss } = options;

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const loaded = await this.loadScript();
      if (!loaded || typeof (window as any).Razorpay === 'undefined') {
        onError(new Error('Razorpay checkout could not be loaded. Please check internet connection.'));
        return;
      }

      const rzpOptions = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'Alt Crew Athletic Club',
        description: `${event.title} · ${tier.name}`,
        image: event.coverImage || 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=200',
        order_id: order.orderId,
        prefill: {
          name: userName || 'Athlete',
          contact: userPhone || '',
          email: userEmail || '',
        },
        theme: {
          color: '#FF5500',
        },
        handler: (response: any) => {
          onSuccess({
            orderId: response.razorpay_order_id || order.orderId,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature,
          });
        },
        modal: {
          ondismiss: () => {
            if (onDismiss) onDismiss();
          },
        },
      };

      const razorpayModal = new (window as any).Razorpay(rzpOptions);
      razorpayModal.on('payment.failed', (resp: any) => {
        console.error('[RAZORPAY] Payment failed:', resp?.error);
        onError(new Error(resp?.error?.description || 'Payment was cancelled or unsuccessful.'));
      });
      razorpayModal.open();
    } else {
      // Mobile native (Expo Go / Android / iOS):
      // Signals the caller to display the native in-app Razorpay modal (Cards, UPI, Netbanking)
      throw { code: 'USE_NATIVE_MODAL', message: 'Trigger in-app Razorpay modal for mobile.' };
    }
  }

  /**
   * Cryptographically verifies HMAC payment signature with the backend
   * and issues confirmed ticket into PostgreSQL database.
   */
  static async verifyPaymentAndBook(params: {
    payment: PaymentSuccessPayload;
    bookingData: any;
  }): Promise<any> {
    const res = await ApiClient.request<any>('/api/v1/payments/verify', {
      method: 'POST',
      body: JSON.stringify({
        orderId: params.payment.orderId,
        paymentId: params.payment.paymentId,
        signature: params.payment.signature,
        ...params.bookingData,
      }),
    });

    return (res as any)?.data?.ticket || (res as any)?.ticket || res;
  }
}
