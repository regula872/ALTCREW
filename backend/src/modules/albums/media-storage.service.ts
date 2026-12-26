import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadBucketCommand,
  CreateBucketCommand,
  PutBucketLifecycleConfigurationCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ENV } from '../../config/env.config';

export interface StoredPhotoResult {
  id: string;
  /** Opaque reference persisted in the DB. Pass it to MediaStorageService.resolveUrl() before returning to clients. */
  url: string;
  filename: string;
  sizeBytes: number;
  uploadedAt: string;
  bibNumbersDetected?: string[];
}

/** Persisted reference scheme for objects held in the bucket: storage://photos/<file> */
const STORAGE_SCHEME = 'storage://';
const PHOTO_PREFIX = 'photos/';

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.heic': 'image/heic',
  '.gif': 'image/gif',
};

/**
 * Media Storage Service
 * Stores Flash Album photos either on local disk (dev fallback) or in an S3-compatible bucket
 * (MinIO today; AWS S3 later by config only). Bucket objects are private and are only exposed
 * to clients through short-lived pre-signed URLs.
 */
export class MediaStorageService {
  private static photosDir = path.join(ENV.STORAGE.UPLOAD_DIR, 'photos');
  private static initialized = false;
  private static initPromise: Promise<void> | null = null;
  private static internalClient: S3Client | null = null;
  private static signingClient: S3Client | null = null;

  static get isS3(): boolean {
    return ENV.STORAGE.DRIVER === 's3';
  }

  private static buildClient(endpoint: string): S3Client {
    const c = ENV.STORAGE.S3;
    return new S3Client({
      region: c.REGION,
      endpoint: endpoint || undefined,
      forcePathStyle: c.FORCE_PATH_STYLE,
      maxAttempts: 1,
      credentials: c.ACCESS_KEY ? { accessKeyId: c.ACCESS_KEY, secretAccessKey: c.SECRET_KEY } : undefined,
    });
  }

  private static get s3(): S3Client {
    return (this.internalClient ??= this.buildClient(ENV.STORAGE.S3.ENDPOINT));
  }

  /** Client used only to sign URLs (no network calls) against the client-reachable endpoint. */
  private static get signer(): S3Client {
    return (this.signingClient ??= this.buildClient(ENV.STORAGE.S3.PUBLIC_ENDPOINT));
  }

  static async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        if (this.isS3) {
          await this.ensureBucket();
          console.log(`[MEDIA] Using S3 bucket '${ENV.STORAGE.S3.BUCKET}' (${ENV.STORAGE.S3.ENDPOINT || 'aws'})`);
        } else {
          await fs.mkdir(this.photosDir, { recursive: true });
        }
        this.initialized = true;
      } catch (e) {
        console.error('[MEDIA] Failed to initialize media storage:', e);
      } finally {
        this.initPromise = null;
      }
    })();

    return this.initPromise;
  }

  /** Creates the (private) bucket if missing and applies the expiry rule. Safe to run on every start. */
  private static async ensureBucket(): Promise<void> {
    const { BUCKET, EXPIRE_DAYS } = ENV.STORAGE.S3;
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: BUCKET }));
    } catch (e: any) {
      if (e?.$metadata?.httpStatusCode !== 404 && e?.name !== 'NotFound' && e?.name !== 'NoSuchBucket') throw e;
      await this.s3.send(new CreateBucketCommand({ Bucket: BUCKET }));
      console.log(`[MEDIA] Created bucket '${BUCKET}'`);
    }
    if (EXPIRE_DAYS > 0) {
      try {
        await this.s3.send(
          new PutBucketLifecycleConfigurationCommand({
            Bucket: BUCKET,
            LifecycleConfiguration: {
              Rules: [
                {
                  ID: 'expire-flash-album-photos',
                  Status: 'Enabled',
                  Filter: { Prefix: PHOTO_PREFIX },
                  Expiration: { Days: EXPIRE_DAYS },
                },
              ],
            },
          })
        );
      } catch (e: any) {
        console.warn('[MEDIA] Could not apply lifecycle rule (needs bucket-policy permission):', e.message);
      }
    }
  }

  /**
   * Saves a base64 encoded photo or image buffer.
   */
  static async savePhoto(
    base64Data: string,
    originalName: string = 'athlete_run.jpg',
    bibNumbers: string[] = []
  ): Promise<StoredPhotoResult> {
    await this.init();

    const trimmedInput = (base64Data || '').trim();
    const internalUploadMatch = trimmedInput.match(/^(?:storage:\/\/|https?:\/\/[^/]+\/uploads\/|\/?uploads\/)(photos\/[^?#]+)/i);
    if (internalUploadMatch?.[1]) {
      const storageRef = `${STORAGE_SCHEME}${internalUploadMatch[1]}`;
      return {
        id: path.basename(internalUploadMatch[1], path.extname(internalUploadMatch[1])),
        url: storageRef,
        filename: path.basename(internalUploadMatch[1]),
        sizeBytes: 0,
        uploadedAt: new Date().toISOString(),
        bibNumbersDetected: bibNumbers,
      };
    }

    // Preserve external HTTPS or local blob/file URIs untouched
    if (/^(blob:|file:|https?:\/\/)/i.test(trimmedInput)) {
      return {
        id: `ph_ext_${Date.now()}`,
        url: trimmedInput,
        filename: originalName,
        sizeBytes: 0,
        uploadedAt: new Date().toISOString(),
        bibNumbersDetected: bibNumbers,
      };
    }
    const cleanBase64 = base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');

    const ext = (path.extname(originalName) || '.jpg').toLowerCase();
    const fileId = `ph_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
    const filename = `${fileId}${ext}`;

    let url: string;
    if (this.isS3) {
      try {
        await this.s3.send(
          new PutObjectCommand({
            Bucket: ENV.STORAGE.S3.BUCKET,
            Key: `${PHOTO_PREFIX}${filename}`,
            Body: buffer,
            ContentType: MIME_BY_EXT[ext] || 'application/octet-stream',
          })
        );
        url = `${STORAGE_SCHEME}${PHOTO_PREFIX}${filename}`;
      } catch (s3Err) {
        console.warn('[MEDIA] S3 upload failed, falling back to local /uploads/photos:', (s3Err as any)?.message || s3Err);
        await fs.mkdir(this.photosDir, { recursive: true });
        await fs.writeFile(path.join(this.photosDir, filename), buffer);
        url = `/uploads/photos/${filename}`;
      }
    } else {
      await fs.mkdir(this.photosDir, { recursive: true });
      await fs.writeFile(path.join(this.photosDir, filename), buffer);
      // Public URL served by express.static on /uploads
      url = `/uploads/photos/${filename}`;
    }

    return {
      id: fileId,
      url,
      filename,
      sizeBytes: buffer.length,
      uploadedAt: new Date().toISOString(),
      bibNumbersDetected: bibNumbers,
    };
  }

  /**
   * Turns a persisted reference into a URL the client can fetch.
   * For local/MinIO dev environments, maps storage://photos/<file> -> /uploads/photos/<file>
   * so clients on any Wi-Fi IP or tunnel resolve via the API host cleanly.
   */
  static async resolveUrl(ref: string): Promise<string> {
    if (!ref || !ref.startsWith(STORAGE_SCHEME)) return ref;
    const key = ref.slice(STORAGE_SCHEME.length);
    const pub = (ENV.STORAGE.S3.PUBLIC_ENDPOINT || '').toLowerCase();
    const internal = (ENV.STORAGE.S3.ENDPOINT || '').toLowerCase();
    const isLocalOrMinio =
      !this.isS3 ||
      !pub ||
      internal.includes('minio') ||
      pub.includes('localhost') ||
      pub.includes('127.0.0.1') ||
      /https?:\/\/(192\.168\.|10\.|172\.)/.test(pub);

    if (isLocalOrMinio) {
      return `/uploads/${key}`;
    }

    try {
      return await getSignedUrl(this.signer, new GetObjectCommand({ Bucket: ENV.STORAGE.S3.BUCKET, Key: key }), {
        expiresIn: ENV.STORAGE.S3.SIGNED_URL_TTL_SECONDS,
      });
    } catch {
      return `/uploads/${key}`;
    }
  }

  /**
   * Reads a photo buffer from MinIO/S3 when served via /uploads/photos/:filename.
   */
  static async readStoredPhoto(filename: string): Promise<{ body: Buffer; contentType: string } | null> {
    if (!filename || filename.includes('..') || filename.includes('/')) return null;
    if (!this.isS3) return null;
    try {
      const resp = await this.s3.send(
        new GetObjectCommand({ Bucket: ENV.STORAGE.S3.BUCKET, Key: `${PHOTO_PREFIX}${filename}` })
      );
      if (!resp.Body) return null;
      const bytes = await resp.Body.transformToByteArray();
      const ext = path.extname(filename).toLowerCase();
      return {
        body: Buffer.from(bytes),
        contentType: resp.ContentType || MIME_BY_EXT[ext] || 'image/jpeg',
      };
    } catch {
      return null;
    }
  }

  /**
   * Deletes a stored photo given its persisted reference (or bare filename).
   */
  static async deletePhoto(refOrFilename: string): Promise<boolean> {
    try {
      if (refOrFilename.startsWith(STORAGE_SCHEME)) {
        await this.s3.send(
          new DeleteObjectCommand({ Bucket: ENV.STORAGE.S3.BUCKET, Key: refOrFilename.slice(STORAGE_SCHEME.length) })
        );
        return true;
      }
      const filename = path.basename(refOrFilename);
      if (this.isS3) {
        await this.s3.send(new DeleteObjectCommand({ Bucket: ENV.STORAGE.S3.BUCKET, Key: `${PHOTO_PREFIX}${filename}` }));
      } else {
        await fs.unlink(path.join(this.photosDir, filename));
      }
      return true;
    } catch {
      return false;
    }
  }
}
