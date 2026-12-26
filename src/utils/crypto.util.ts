import crypto from 'crypto';

export class CryptoUtil {
  /**
   * Generates a cryptographically strong 6-digit numeric OTP (000000 - 999999).
   */
  static generateSecureOtp(): string {
    const min = 100000;
    const max = 999999;
    const code = crypto.randomInt(min, max + 1);
    return code.toString();
  }

  /**
   * Hashes a sensitive input using SHA-256 with an optional salt.
   * Useful for storing OTPs in memory without exposing cleartext.
   */
  static hashSha256(value: string, salt: string = ''): string {
    return crypto
      .createHash('sha256')
      .update(`${value}:${salt}`)
      .digest('hex');
  }

  /**
   * Performs a timing-safe equality check to protect against timing attacks.
   */
  static timingSafeEqual(strA: string, strB: string): boolean {
    const bufA = Buffer.from(strA, 'utf8');
    const bufB = Buffer.from(strB, 'utf8');

    if (bufA.length !== bufB.length) {
      return false;
    }

    return crypto.timingSafeEqual(bufA, bufB);
  }

  /**
   * Generates a cryptographically secure random hexadecimal token.
   */
  static generateSecureToken(bytes: number = 32): string {
    return crypto.randomBytes(bytes).toString('hex');
  }
}
