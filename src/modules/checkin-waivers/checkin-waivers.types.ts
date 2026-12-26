export interface PreBookingSignWaiverDto {
  waiverId?: string;
  eventId: string;
  version: string;
  signatureSvg: string; // Captured vector path from HandDrawnSignatureCard
  wordingFingerprint: string; // Cryptographic SHA-256 fingerprint of the exact wording signed
  exactWording: string; // Verbatim wording of the legal terms agreed to
  eventTitle?: string;
  eventDate?: string;
  eventLocation?: string;
  userContact?: string;
}

export interface SignWaiverDto {
  waiverId: string;
  eventId: string;
  ticketId: string;
  version: string;
  signatureSvg: string; // Captured vector path from HandDrawnSignatureCard
  eventTitle?: string;
  eventDate?: string;
  eventLocation?: string;
}

export interface SignedWaiverAuditRecord {
  id: string;
  waiverId: string;
  eventId: string;
  ticketId?: string;
  userId: string;
  userName: string;
  userContact?: string;
  version: string;
  signedAt: string; // Server ISO timestamp
  isImmutable: true; // Mandatory: Signatures cannot be edited
  signatureSvg: string;
  wordingFingerprint: string; // SHA-256 fingerprint of the exact wording signed
  exactWordingSigned: string; // The verbatim wording signed by the attendee
  auditHashDigest: string; // SHA-256 hash sealing terms, signature, and metadata
  retentionStatus: 'retained_legal_hold' | 'archived'; // Mandatory: Kept after account deletion
  retentionPeriod: 'pending_determination'; // Retention period still to be decided
  eventTitle?: string;
  eventDate?: string;
  eventLocation?: string;
}

export interface GateCheckInDto {
  ticketId: string;
  eventId: string;
  scannerStaffId?: string;
  scannerStaffName?: string;
  scannerUserId?: string;
  scannerRole?: string;
  offlineScannedAt?: string;
}

export interface GateCheckInResult {
  success: boolean;
  message: string;
  ticketId: string;
  attendeeName: string;
  status: 'checked_in' | 'already_checked_in' | 'waiver_required' | 'invalid_ticket' | 'unauthorized';
  checkedInAt: string;
  verifiedBy: string;
}

export interface OfflineSyncQueueItemDto {
  id: string;
  ticketId: string;
  eventId: string;
  userId: string;
  userName: string;
  timestamp: string;
}

export interface BatchSyncResult {
  totalSubmitted: number;
  syncedCount: number;
  duplicateCount: number;
  failedCount: number;
}
