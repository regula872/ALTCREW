import { ActivityType, UserRole } from '../auth/auth.types';

export interface EventLevel {
  id: string;
  name: string;
  description?: string;
}

export interface TicketTypeOption {
  id: string;
  name: string;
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

export interface EventSponsor {
  id?: string;
  name: string;
  logoUrl?: string;
  websiteUrl?: string;
  tier?: 'title' | 'gold' | 'partner' | 'hydration' | 'Community Partner';
}

export interface EventAgendaItem {
  time: string;
  title: string;
  description?: string;
}

export interface EventLogistics {
  parkingAvailable: boolean;
  hydrationPoints: number;
  bagDrop: boolean;
  medicalStation: boolean;
}

export interface AltEventRecord {
  id: string;
  title: string;
  communityId: string;
  communityName: string;
  hostName: string;
  hostOwnerId?: string;
  hostPhone?: string;
  hostAvatar?: string;
  cancelReason?: string;
  coverImage: string;
  activity: ActivityType;
  date: string; // YYYY-MM-DD
  dateDisplay: string;
  time: string;
  duration?: string;
  distanceKm: number; // Closest-first distance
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
  status: 'draft' | 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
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
  idempotencyKey?: string;
  // 8 Modular Sections Support
  sectionToggles?: Record<string, boolean>;
  sponsors?: EventSponsor[];
  agenda?: EventAgendaItem[];
  logistics?: EventLogistics;
  questionnaire?: Array<{ id: string; question: string; required?: boolean; type?: string; options?: string[] }>;
  coHosts?: Array<{
    id: string;
    name: string;
    role: string;
    phone?: string;
    canCheckIn?: boolean;
    canSendBroadcasts?: boolean;
    canEditEvent?: boolean;
    canManageAttendees?: boolean;
  }>;
}

export interface WaitlistEntryRecord {
  id: string;
  eventId: string;
  userId: string;
  userName: string;
  userPhone?: string;
  position: number;
  status: 'waiting' | 'offered' | 'left';
  createdAt: string;
}

export interface EventFeedbackRecord {
  id: string;
  eventId: string;
  userId: string;
  userName: string;
  rating: string;
  tags: string[];
  note: string;
  createdAt: string;
}

export interface EventFilterQueryDto {
  activity?: ActivityType;
  communityId?: string;
  city?: string;
  dateFilter?: 'all' | 'today' | 'tomorrow' | 'weekend';
  maxDistanceKm?: number;
  level?: string;
  search?: string;
  userLat?: number;
  userLng?: number;
}

export interface EventChatMessageRecord {
  id: string;
  eventId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt: string;
  timeDisplay: string;
}

export interface CreateChatMessageDto {
  text: string;
}

export interface CreateEventDto {
  title: string;
  communityId: string;
  communityName: string;
  activity: ActivityType;
  date: string;
  dateDisplay: string;
  time: string;
  duration?: string;
  coverImage?: string;
  meetingPoint: string;
  locationCity: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  description: string;
  hostName?: string;
  ticketTypes?: TicketTypeOption[];
  levels?: EventLevel[];
  waiver?: EventWaiver;
  capacity?: number;
  attendeeCount?: number;
  refundPolicy?: string;
  clubId?: string;
  clubName?: string;
  isPaidEvent?: boolean;
  eventPrice?: number;
  originalPrice?: number;
  discountEnabled?: boolean;
  discountType?: 'percentage' | 'flat';
  discountValue?: number;
  bulkDiscounts?: BulkDiscountRule[];
  isRecurring?: boolean;
  recurrenceRule?: 'none' | 'weekly';
  idempotencyKey?: string;
  // 8 Modular Sections
  sectionToggles?: Record<string, boolean>;
  sponsors?: EventSponsor[];
  agenda?: EventAgendaItem[];
  logistics?: EventLogistics;
  questionnaire?: Array<{ id: string; question: string; required?: boolean; type?: string; options?: string[] }>;
  coHosts?: Array<{
    id: string;
    name: string;
    role: string;
    phone?: string;
    canCheckIn?: boolean;
    canSendBroadcasts?: boolean;
    canEditEvent?: boolean;
    canManageAttendees?: boolean;
  }>;
}
