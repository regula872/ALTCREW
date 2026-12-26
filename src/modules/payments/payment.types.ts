export interface CreateOrderDto {
  eventId: string;
  ticketTypeId: string;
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
}

export interface VerifyPaymentDto {
  orderId: string;
  paymentId: string;
  signature: string;
}

export interface RazorpayOrderResponse {
  orderId: string;
  amount: number; // in paise
  amountInRupees: number;
  currency: string;
  keyId: string; // Public key ID for client checkout
  receipt: string;
  testMode?: boolean;
}
