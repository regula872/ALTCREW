export interface TicketRecord {
  id: string;
  eventId: string;
  userId: string;
  userName: string;
  userPhone?: string;
  eventTitle: string;
  eventDate: string;
  eventDateDisplay: string;
  eventTime: string;
  duration?: string;
  eventLocation: string;
  eventCoordinates?: {
    latitude: number;
    longitude: number;
  };
  googleMapsUrl?: string;
  eventCoverImage: string;
  ticketTypeId: string;
  ticketTypeName: string;
  price: number;
  selectedLevel: string;
  pacePalId?: string;
  pacePalName?: string;
  nameVisibility: boolean;
  qrCode: string;
  qrSignature: string; // HMAC-SHA256 signature for anti-counterfeit verification
  purchaseDate: string;
  expiresAt?: number; // Expiration timestamp based on event date & time
  status: 'active' | 'checked_in' | 'past' | 'cancelled';
  checkedInAt?: string;
  waiverSigned: boolean;
  waiverSignedAt?: string;
  waiverVersion?: string;
  signatureRecordId?: string;
  waiverFingerprint?: string; // SHA-256 fingerprint of the exact terms signed
  paymentId?: string;
  orderId?: string;
  paymentSignature?: string;
  paymentStatus?: string;
  seats?: number;
  questionnaireAnswers?: Array<{ id?: string; question: string; answer: string }>;
  guestSeats?: TicketGuestSeatRecord[];
}

export interface TicketGuestSeatRecord {
  seatNumber: number;
  guestName: string;
  guestPhone?: string;
  status: 'open' | 'invited' | 'claimed';
  inviteLink?: string;
  updatedAt?: string;
}

export interface BookTicketDto {
  eventId: string;
  ticketTypeId: string;
  selectedLevel: string;
  price?: number;
  seats?: number;
  pacePalId?: string;
  pacePalName?: string;
  nameVisibility?: boolean;
  signatureRecordId?: string; // Mandatory pre-booking electronic signature record ID
  signatureSvg?: string; // Optional raw SVG path data
  waiverFingerprint?: string; // Cryptographic SHA-256 fingerprint
  waiverVersion?: string;
  userPhone?: string;
  paymentId?: string;
  orderId?: string;
  paymentSignature?: string;
  paymentStatus?: string;
  questionnaireAnswers?: Array<{ id?: string; question: string; answer: string }>;
  guestSeats?: TicketGuestSeatRecord[];
}

export interface PacePalParticipantRecord {
  id: string;
  name: string;
  isVisible: boolean;
  avatarUrl?: string;
}

export interface PacePalRecord {
  id: string;
  eventId: string;
  levelName: string;
  pacerName: string;
  pacerRole: string;
  pacerAvatar?: string;
  description: string;
  targetPaceOrDescription: string;
  currentParticipantCount: number;
  participants: PacePalParticipantRecord[];
}

export interface AssignPacePalDto {
  ticketId: string;
  pacePalId: string;
}
