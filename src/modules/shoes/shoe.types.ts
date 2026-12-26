export interface ShoeRunLogRecord {
  id: string;
  date: string;
  distance: number;
  unit: 'KM' | 'Miles';
  notes?: string;
}

export interface ShoeRecord {
  id: string;
  userId: string;
  brand: string;
  model: string;
  nickname: string;
  distanceKm: number;
  wearThresholdKm: number;
  remindAtKm?: number;
  isCurrent: boolean;
  isRetired?: boolean;
  photoUrl?: string;
  todayPhotoUrl?: string;
  runs: ShoeRunLogRecord[];
  createdAt: string;
}

export interface AddShoeDto {
  brand: string;
  model: string;
  nickname: string;
  distanceKm?: number;
  wearThresholdKm: number;
  remindAtKm?: number;
  isCurrent?: boolean;
  photoUrl?: string;
}

export interface LogRunDto {
  date: string;
  distance: number;
  unit: 'KM' | 'Miles';
  notes?: string;
}
