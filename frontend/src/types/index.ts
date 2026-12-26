// AltCrew Core Domain Types

export type GenderOption = 'woman' | 'man' | 'non_binary' | 'prefer_not_to_say';

export type ActivityType =
  | 'Running'
  | 'Walking'
  | 'Cycling'
  | 'Trail Running'
  | 'Trekking'
  | 'Yoga'
  | 'Strength'
  | 'Lifting'
  | 'Pilates'
  | 'Swimming'
  | 'HIIT'
  | 'Pickleball'
  | 'Badminton'
  | 'Dance'
  | 'Breathwork'
  | 'Meditation'
  | 'Ice bath'
  | 'Food'
  | 'Social'
  | 'Women only'
  | 'Young professionals'
  | 'Cricket'
  | 'Tennis'
  | 'Volleyball'
  | 'Boxing'
  | 'Sober'
  | 'Climbing'
  | 'Football'
  | 'Hiking'
  | 'Triathlon'
  | 'Combat'
  | (string & {});

export type UserRole = 'attendee' | 'organiser';

export interface UserLocation {
  address: string;
  city: string;
  neighborhood?: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  isCurrentLocation: boolean;
}

export interface User {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  gender?: GenderOption;
  dateOfBirth?: string;
  preferredRadiusKm?: number;
  avatarUrl?: string;
  activityInterests: ActivityType[];
  joinedCommunityIds?: string[];
  savedEventIds?: string[];
  defaultNameVisibility: boolean;
  role: UserRole;
  createdAt: string;
  location?: UserLocation;
}

export interface EventLevel {
  id: string;
  name: string; // e.g., "Easy", "Moderate", "Fast", or event-specific terminology
  description?: string;
}

export interface TicketTypeOption {
  id: string;
  name: string; // e.g. "Standard", "Community Pass", "Free Entry"
  price: number;
  quantity: number;
  availableQuantity: number;
  description?: string;
}

export interface EventWaiver {
  id: string;
  title: string;
  content: string;
  version: string;
  required: boolean;
  isCustom?: boolean;
  requiresEmergencyContact?: boolean;
  under18Parent?: boolean;
}

export interface BulkDiscountRule {
  minQuantity: number;
  discountType: 'percentage' | 'flat';
  discountValue: number;
}

export interface AltEvent {
  id: string;
  title: string;
  communityId: string;
  communityName: string;
  hostName: string;
  hostAvatar?: string;
  coverImage: string; // 4:5 format recommended
  activity: ActivityType;
  date: string; // YYYY-MM-DD
  dateDisplay: string; // e.g. "Sat, 11 Oct"
  time: string; // e.g. "06:00 AM"
  duration?: string; // e.g. "1 HR", "2 HR", "3 HR", "HALF DAY"
  distanceKm: number; // Closest-first distance from attendee's location!
  meetingPoint: string;
  locationCity: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  description: string;
  ticketTypes: TicketTypeOption[];
  levels: EventLevel[];
  waiver: EventWaiver;
  capacity: number;
  attendeeCount: number;
  refundPolicy: string;
  isRecurring: boolean;
  recurrenceRule?: 'none' | 'weekly';
  seriesId?: string;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  albumStatus: 'open' | 'closed';
  isAlbumPinned: boolean;
  clubId?: string;
  clubName?: string;
  isPaidEvent?: boolean;
  eventPrice?: number;
  originalPrice?: number;
  discountEnabled?: boolean;
  discountType?: 'percentage' | 'flat';
  discountValue?: number;
  bulkDiscounts?: BulkDiscountRule[];
  googleMapsUrl?: string;
  placeId?: string;
  location?: string;
  locationName?: string;
  venue?: { name: string; address?: string };
  // Host customizations & attendee configuration:
  promoCodes?: PromoCode[];
  membershipDiscount?: MembershipDiscount;
  coHosts?: CoHost[];
  sponsors?: EventSponsor[];
  agenda?: { time: string; title: string; description?: string }[];
  questionnaire?: QuestionnaireItem[];
  assignedStaff?: CheckInStaff[];
  pacePals?: PacePal[];
  attendees?: AttendeeRsvp[];
  coverPageSettings?: EventCoverPageSettings;
}

export interface PacePalParticipant {
  id: string;
  name: string;
  isVisible: boolean;
  avatarUrl?: string;
}

export interface PacePal {
  id: string;
  eventId: string;
  levelName: string; // Belongs to that event level
  pacerName: string;
  pacerRole: string;
  pacerAvatar?: string;
  description: string;
  targetPaceOrDescription: string; // Descriptive e.g. "5:30 min/km Conversational"
  currentParticipantCount: number;
  participants: PacePalParticipant[];
}

export interface Ticket {
  id: string;
  eventId: string;
  userId?: string;
  userName?: string;
  userPhone?: string;
  eventTitle: string;
  communityName?: string;
  eventDate: string;
  eventDateDisplay: string;
  eventTime: string;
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
  quantity?: number;
  selectedLevel: string; // Belonging to the ticket, NOT permanently to user profile
  pacePalId?: string;
  pacePalName?: string;
  nameVisibility: boolean; // Show my name to other attendees ON/OFF
  qrCode: string;
  purchaseDate: string;
  expiresAt?: number;
  duration?: string;
  createdAt?: string;
  status: 'active' | 'checked_in' | 'past';
  checkedInAt?: string;
  waiverSigned: boolean;
  waiverSignedAt?: string;
  waiverVersion?: string;
  waiverFingerprint?: string; // Cryptographic SHA-256 fingerprint of the exact terms signed
  signatureRecordId?: string;
  seats?: number;
  questionnaireAnswers?: Array<{ id?: string; question: string; answer: string }>;
  guestSeats?: Array<{
    seatNumber: number;
    guestName: string;
    guestPhone?: string;
    status: 'open' | 'invited' | 'claimed';
    inviteLink?: string;
  }>;
}

export interface OfflineCheckInQueueItem {
  id: string;
  ticketId: string;
  eventId: string;
  userId: string;
  userName: string;
  timestamp: string;
  synced: boolean;
  syncAttempts: number;
}

export interface SignedWaiverRecord {
  id: string;
  waiverId: string;
  eventId: string;
  ticketId?: string;
  userId: string;
  userName: string;
  userContact?: string;
  version: string;
  signedAt: string; // Server timestamp
  wordingFingerprint: string; // SHA-256 fingerprint of the exact wording signed
  exactWordingSigned?: string;
  isImmutable: true; // Signatures cannot be edited
  signatureSvg: string; // Mandatory electronic signature
  retentionStatus: 'retained_legal_hold' | 'purged';
  retentionPeriod: string; // 'pending_determination' (kept after account deletion)
  eventTitle?: string;
  eventDate?: string;
  eventLocation?: string;
}

export interface AlbumPhoto {
  id: string;
  eventId: string;
  uploaderId: string;
  uploaderName: string;
  uri: string;
  timestamp: string;
  expiresAt?: string;
  uploadStatus: 'uploading' | 'completed' | 'failed';
  error?: string;
}

export interface ShoeRunLog {
  id: string;
  date: string;
  distance: number;
  unit: 'KM' | 'Miles';
  notes?: string;
}

export interface Shoe {
  id: string;
  brand: string;
  model: string;
  nickname: string;
  distanceKm: number;
  wearThresholdKm: number;
  remindAtKm?: number;
  photoUrl?: string;
  todayPhotoUrl?: string;
  isCurrent: boolean;
  isRetired?: boolean;
  runs: ShoeRunLog[];
}

export interface CommunityMembershipTier {
  id: string;
  communityId: string;
  name: string;
  priceMonthly: number;
  priceAnnual: number;
  perks: string[];
  activeMembersCount: number;
  isFeatured?: boolean;
}

export interface CommunityAnnouncement {
  id: string;
  communityId: string;
  title: string;
  content: string;
  createdAt: string;
  targetGroup: 'all' | 'members_only' | 'attendees';
  authorName?: string;
}

export interface CheckInStaff {
  id: string;
  name: string;
  email: string;
  pinCode: string;
  role: 'lead' | 'scanner' | 'support';
  assignedEventIds: string[];
  active: boolean;
}

export interface CommunityClub {
  id: string;
  communityId: string;
  name: string;
  activity: ActivityType;
  description: string;
  memberCount: number;
  leadName?: string;
  meetingLocation?: string;
  regularSchedule?: string;
  city?: string;
  badgeColor?: string;
  coverImage?: string;
  createdAt?: string;
}

export interface Community {
  id: string;
  name: string;
  handle: string;
  description: string;
  logoUrl: string;
  coverUrl: string;
  memberCount: number;
  isJoined: boolean;
  isHost: boolean;
  hostOwnerId?: string;
  locationCity?: string;
  primaryActivity?: ActivityType;
  whatsappGroupUrl?: string;
  clubs?: CommunityClub[];
  membershipTiers?: CommunityMembershipTier[];
  announcements?: CommunityAnnouncement[];
  staffMembers?: CheckInStaff[];
}

export interface PromoCode {
  id: string;
  code: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  maxUses?: number;
  usedCount: number;
  expiryDate?: string;
}

export interface MembershipDiscount {
  enabled: boolean;
  tierName?: string;
  discountPercent: number;
  freePassAllowance?: number;
}

export interface CoHost {
  id: string;
  name: string;
  role: string;
  avatarUrl?: string;
  email?: string;
  phone?: string;
  canManageAttendees?: boolean;
  canCheckIn?: boolean;
  canSendBroadcasts?: boolean;
  canEditEvent?: boolean;
}

export interface EventSponsor {
  id: string;
  name: string;
  tier: 'Title' | 'Nutrition' | 'Apparel' | 'Hydration' | 'Community Partner';
  logoUrl?: string;
  websiteUrl?: string;
  perkDescription?: string;
}

export interface QuestionnaireItem {
  id: string;
  question: string;
  type: 'text' | 'choice' | 'boolean' | 'phone';
  required: boolean;
  options?: string[];
}

export interface AttendeeRsvp {
  id: string;
  ticketId: string;
  athleteName: string;
  athleteEmail: string;
  athletePhone?: string;
  ticketTier: string;
  status: 'confirmed' | 'checked_in' | 'waitlist' | 'cancelled';
  answers?: Record<string, string>;
  waiverSigned: boolean;
  checkInTime?: string;
  checkedInByStaffName?: string;
}

export interface EventCoverPageSettings {
  headline?: string;
  subtitle?: string;
  rules?: string[];
  schedule?: { time: string; item: string }[];
  coverMediaUrl?: string;
  coverTheme?: string;
  meetingTips?: string;
}

export interface DiscoveryFilterState {
  activity?: ActivityType;
  city?: string;
  dateFilter?: 'all' | 'today' | 'tomorrow' | 'weekend';
  maxDistanceKm?: number; // 1, 5, 10, 25
  level?: string;
}

export type NotificationCategory =
  | 'ticket'
  | 'whatsapp'
  | 'waiver'
  | 'album'
  | 'reminder'
  | 'checkin'
  | 'community';

export interface AppNotification {
  id: string;
  title: string;
  subtitle: string;
  message?: string;
  category: NotificationCategory;
  timestamp: string;
  timeDisplay: string;
  read: boolean;
  actionScreen?: string;
  metadata?: {
    ticketId?: string;
    eventId?: string;
    communityId?: string;
    phone?: string;
    recipientPhone?: string;
    url?: string;
    waiverVersion?: string;
  };
}
