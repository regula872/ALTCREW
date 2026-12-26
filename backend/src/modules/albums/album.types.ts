export interface FaceBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FaceTagRecord {
  faceId: string;
  confidence: number;
  boundingBox?: FaceBoundingBox;
  featuresHash?: string;
  personIdentifier?: string; // Associated attendee or runner tag
}

export interface AlbumPhotoRecord {
  id: string;
  eventId: string;
  uploaderId: string;
  uploaderName: string;
  uri: string;
  timestamp: string;
  expiresAt?: string; // ISO timestamp 24h after individual photo upload time
  uploadStatus: 'uploading' | 'completed' | 'failed';
  error?: string;
  faceCount?: number;
  faces?: FaceTagRecord[];
  matchedUserIds?: string[];
  tags?: string[];
}

export interface UploadPhotosDto {
  uris: string[];
  tags?: string[];
}

export interface FindMyPhotosDto {
  referenceImage: string; // Base64 data URL or URI
  sourceType?: 'gallery' | 'camera';
  similarityThreshold?: number; // Defaults to 0.75
}

export interface FindMyPhotosResult {
  eventId: string;
  totalAlbumPhotos: number;
  photosFound: number;
  matchedPhotos: AlbumPhotoRecord[];
  averageConfidence: number;
  processingTimeMs: number;
  referenceImageProcessed: boolean;
  privacyStatement: string;
}

export interface FlashAlbumMetadata {
  eventId: string;
  eventTitle: string;
  status: 'open' | 'closed';
  isPinned: boolean;
  expiresAt: string; // ISO timestamp 24h after event
  totalPhotos: number;
}

export interface PhotoRemovalRequestRecord {
  id: string;
  eventId: string;
  photoId: string;
  photoUri: string;
  reason: string;
  note?: string;
  addedBy: string;
  addedAtLabel: string;
  status: 'pending' | 'removed' | 'kept';
  createdAt: string;
}


