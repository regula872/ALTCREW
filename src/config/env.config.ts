import dotenv from 'dotenv';
import crypto from 'crypto';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

function sanitizeDatabaseUrl(rawUrl?: string): string {
  let url = rawUrl?.trim() || 'postgresql://postgres:12345@localhost:5432/postgres';

  // Rectify placeholder password
  if (url.includes('YOUR_PASSWORD')) {
    url = url.replace('YOUR_PASSWORD', '12345');
  }

  return url;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const developmentSecret = () => crypto.randomBytes(32).toString('hex');

if (
  nodeEnv === 'production' &&
  (!(process.env.JWT_SECRET || process.env.JWT_ACCESS_SECRET) ||
    !(process.env.REFRESH_SECRET || process.env.JWT_REFRESH_SECRET))
) {
  throw new Error('JWT_SECRET and REFRESH_SECRET must be configured in production.');
}

export const ENV = {
  PORT: parseInt(process.env.PORT || '4000', 10),
  NODE_ENV: nodeEnv,
  JWT: {
    ACCESS_SECRET:
      process.env.JWT_SECRET ||
      process.env.JWT_ACCESS_SECRET ||
      (nodeEnv === 'development' ? developmentSecret() : ''),
    REFRESH_SECRET:
      process.env.REFRESH_SECRET ||
      process.env.JWT_REFRESH_SECRET ||
      (nodeEnv === 'development' ? developmentSecret() : ''),
    ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    ISSUER: 'altcrew-auth-service',
    AUDIENCE: 'altcrew-app',
  },
  OTP: {
    EXPIRY_SECONDS: 300, // 5 minutes
    MAX_VERIFY_ATTEMPTS: 3,
    RESEND_COOLDOWN_SECONDS: 30,
  },
  CORS: {
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(',')
      : ['http://localhost:8081', 'http://localhost:19006', 'http://localhost:3000', 'exp://*'],
  },
  RATE_LIMIT: {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_REQUESTS: process.env.NODE_ENV === 'development' ? 5000 : 100, // General endpoint limit
    OTP_WINDOW_MS: 10 * 60 * 1000, // 10 minutes
    OTP_MAX_REQUESTS: process.env.NODE_ENV === 'development' ? 50 : 5, // OTP requests per 10 minutes
  },
  SMTP: {
    HOST: process.env.SMTP_HOST || '',
    PORT: parseInt(process.env.SMTP_PORT || '587', 10),
    SECURE: process.env.SMTP_SECURE === 'true', // true for port 465, false for 587
    USER: process.env.SMTP_USER || '',
    PASS: process.env.SMTP_PASS || '',
    FROM: process.env.SMTP_FROM || 'Alt Crew <auth@altcrew.app>',
  },
  SMS: {
    PROVIDER: process.env.SMS_PROVIDER || 'mock', // 'fast2sms' | 'msg91' | 'twilio' | 'mock'
    API_KEY: process.env.SMS_API_KEY || '',
    SENDER_ID: process.env.SMS_SENDER_ID || 'ALTCRW',
    MSG91_TEMPLATE_ID: process.env.MSG91_TEMPLATE_ID || '',
    TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || '',
    TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || '',
    TWILIO_FROM_NUMBER: process.env.TWILIO_FROM_NUMBER || '',
  },
  PUSH: {
    EXPO_API_URL: 'https://exp.host/--/api/v2/push/send',
  },
  STORAGE: {
    // 'local' = disk under UPLOAD_DIR (default) | 's3' = any S3-compatible store (MinIO, AWS S3, GCS interop)
    DRIVER: (process.env.STORAGE_DRIVER || 'local') as 'local' | 's3',
    S3: {
      ENDPOINT: process.env.S3_ENDPOINT || '', // internal endpoint, e.g. http://minio:9000 (empty for AWS)
      // Endpoint embedded in signed URLs; must be reachable by clients. Defaults to ENDPOINT.
      PUBLIC_ENDPOINT: process.env.S3_PUBLIC_ENDPOINT || process.env.S3_ENDPOINT || '',
      REGION: process.env.S3_REGION || 'us-east-1',
      BUCKET: process.env.S3_BUCKET || 'altcrew-media',
      ACCESS_KEY: process.env.S3_ACCESS_KEY || '',
      SECRET_KEY: process.env.S3_SECRET_KEY || '',
      FORCE_PATH_STYLE: process.env.S3_FORCE_PATH_STYLE
        ? process.env.S3_FORCE_PATH_STYLE === 'true'
        : !!process.env.S3_ENDPOINT, // MinIO needs path-style
      // Auto-expire objects after N days (S3 granularity is whole days); 0 disables the lifecycle rule.
      EXPIRE_DAYS: parseInt(process.env.S3_EXPIRE_DAYS || '2', 10),
      SIGNED_URL_TTL_SECONDS: parseInt(process.env.S3_SIGNED_URL_TTL_SECONDS || '900', 10),
    },
    DATA_DIR: path.resolve(__dirname, '../../../data'),
    UPLOAD_DIR: path.resolve(__dirname, '../../../uploads'),
  },
  DATABASE: {
    URL: sanitizeDatabaseUrl(process.env.DATABASE_URL),
    MAX_POOL: parseInt(process.env.DB_MAX_POOL || '20', 10),
    IDLE_TIMEOUT_MS: parseInt(process.env.DB_IDLE_TIMEOUT_MS || '30000', 10),
    CONNECTION_TIMEOUT_MS: parseInt(process.env.DB_CONNECTION_TIMEOUT_MS || '5000', 10),
  },
  WHATSAPP: {
    OFFICIAL_NUMBER: process.env.OFFICIAL_WHATSAPP_NUMBER || '',
  },
  RAZORPAY: {
    KEY_ID: process.env.RAZORPAY_KEY_ID || '',
    KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || '',
    WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
};
