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

export interface UserRecord {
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
  updatedAt: string;
  location?: UserLocation;
}

export interface RequestOtpDto {
  contact: string; // phone or email
  type: 'phone' | 'email';
}

export interface VerifyOtpDto {
  contact: string;
  type: 'phone' | 'email';
  otp: string;
  name?: string;
  role?: UserRole;
  interests?: ActivityType[];
  gender?: GenderOption;
  dateOfBirth?: string;
  preferredRadiusKm?: number;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface UpdateProfileDto {
  name?: string;
  email?: string;
  gender?: GenderOption;
  dateOfBirth?: string;
  preferredRadiusKm?: number;
  avatarUrl?: string;
  activityInterests?: ActivityType[];
  savedEventIds?: string[];
  defaultNameVisibility?: boolean;
  role?: UserRole;
  location?: UserLocation;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
}

export interface AuthResponse {
  user: UserRecord;
  tokens: AuthTokens;
  isNewUser: boolean;
  hostPortal?: any;
}

export interface OtpSession {
  hashedOtp: string;
  salt: string;
  expiresAt: number; // unix timestamp in ms
  attempts: number;
  lastSentAt: number;
}
