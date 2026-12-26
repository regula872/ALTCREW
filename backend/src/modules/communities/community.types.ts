export interface CommunityMembershipTierRecord {
  id: string;
  communityId: string;
  name: string;
  priceMonthly: number;
  priceAnnual: number;
  perks: string[];
  activeMembersCount: number;
  isFeatured?: boolean;
}

export interface CommunityAnnouncementRecord {
  id: string;
  communityId: string;
  title: string;
  content: string;
  createdAt: string;
  targetGroup: 'all' | 'members_only' | 'attendees';
  authorName?: string;
}

export interface CheckInStaffRecord {
  id: string;
  communityId: string;
  name: string;
  email: string;
  hashedPinCode: string;
  pinSalt: string;
  role: 'lead' | 'scanner' | 'support';
  assignedEventIds: string[];
  active: boolean;
  createdAt: string;
}

export interface CommunitySharedSettings {
  shareBank?: boolean;
  shareRules?: boolean;
  shareTeam?: boolean;
}

export interface CommunityRecord {
  id: string;
  name: string;
  handle: string;
  description: string;
  logoUrl: string;
  coverUrl: string;
  memberCount: number;
  memberIds?: string[];
  hostOwnerId: string;
  hostPhone?: string;
  locationCity: string;
  instagramHandle?: string;
  pageColor?: string;
  isHidden?: boolean;
  sharedSettings?: CommunitySharedSettings;
  membershipTiers: CommunityMembershipTierRecord[];
  announcements: CommunityAnnouncementRecord[];
  staffMembers: CheckInStaffRecord[];
  createdAt: string;
}

export interface CreateCommunityDto {
  name: string;
  handle: string;
  description: string;
  locationCity?: string;
  logoUrl?: string;
  coverUrl?: string;
  hostPhone?: string;
  instagramHandle?: string;
  pageColor?: string;
  isHidden?: boolean;
  sharedSettings?: CommunitySharedSettings;
}

export interface UpdateCommunityDto {
  name?: string;
  handle?: string;
  description?: string;
  locationCity?: string;
  logoUrl?: string;
  coverUrl?: string;
  instagramHandle?: string;
  pageColor?: string;
  isHidden?: boolean;
  sharedSettings?: CommunitySharedSettings;
}

export interface UpsertMembershipTierDto {
  id?: string;
  name: string;
  priceMonthly: number;
  priceAnnual?: number;
  perks?: string[];
  isFeatured?: boolean;
}

export interface AddStaffDto {
  name: string;
  email: string;
  pinCode: string; // 4 to 6 digits
  role: 'lead' | 'scanner' | 'support';
  assignedEventIds?: string[];
}

export interface VerifyStaffPinDto {
  communityId: string;
  pinCode: string;
}

export interface CreateAnnouncementDto {
  title: string;
  content: string;
  targetGroup?: 'all' | 'members_only' | 'attendees';
}

export interface MembershipSubscriptionRecord {
  id: string;
  communityId: string;
  planId: string;
  userId: string;
  userName: string;
  status: 'active' | 'cancelled';
  paymentMethod?: string;
  monthlyPrice: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelledAt?: string;
}

export interface CommunityMembershipMemberItem {
  id: string;
  name: string;
  subtitle: string;
  status: 'active' | 'cancelled';
  avatar?: string;
}

