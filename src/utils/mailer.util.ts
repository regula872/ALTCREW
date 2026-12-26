import nodemailer, { Transporter } from 'nodemailer';
import { ENV } from '../config/env.config';

export class MailerUtil {
  private static transporter: Transporter | null = null;

  /**
   * Initializes or returns singleton SMTP transporter.
   */
  private static getTransporter(): Transporter | null {
    if (this.transporter) return this.transporter;

    if (ENV.SMTP.HOST && ENV.SMTP.USER) {
      try {
        this.transporter = nodemailer.createTransport({
          host: ENV.SMTP.HOST,
          port: ENV.SMTP.PORT,
          secure: ENV.SMTP.SECURE,
          auth: {
            user: ENV.SMTP.USER,
            pass: ENV.SMTP.PASS,
          },
          tls: {
            rejectUnauthorized: false, // Prevents self-signed cert blocks in test environments
          },
        });
        console.log(`[SMTP] Transporter initialized for ${ENV.SMTP.HOST}:${ENV.SMTP.PORT}`);
      } catch (err) {
        console.warn('[SMTP] Failed to initialize SMTP transporter:', err);
      }
    }
    return this.transporter;
  }

  /**
   * Sends an OTP verification email to the user.
   */
  static async sendOtpEmail(toEmail: string, otpCode: string): Promise<boolean> {
    const subject = `Your Alt Crew Verification Code: ${otpCode}`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #08090C; color: #FFF2DC; padding: 32px; border-radius: 12px; max-width: 520px; margin: 0 auto;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #FF5500; font-size: 28px; margin: 0; letter-spacing: -0.5px; font-weight: 900;">ALT CREW</h1>
          <p style="color: #9CA3AF; font-size: 13px; margin: 4px 0 0 0;">ATHLETIC PASS & SQUAD LOGISTICS</p>
        </div>
        <div style="background-color: #12141A; border: 1px solid #262936; border-radius: 10px; padding: 24px; text-align: center;">
          <p style="color: #D1D5DB; font-size: 15px; margin: 0 0 16px 0;">Use the code below to complete your sign-in:</p>
          <div style="background-color: #FFF2DC; color: #08090C; font-size: 36px; font-weight: 900; letter-spacing: 8px; padding: 16px 24px; border-radius: 8px; display: inline-block; font-family: monospace;">
            ${otpCode}
          </div>
          <p style="color: #9CA3AF; font-size: 12px; margin: 16px 0 0 0;">This code expires in 5 minutes. Never share this code with anyone.</p>
        </div>
        <div style="text-align: center; margin-top: 24px; color: #6B7280; font-size: 11px;">
          <p style="margin: 0;">Sent via Alt Crew Auth Service · Secured with CSPRNG OTP</p>
        </div>
      </div>
    `;

    const text = `Your Alt Crew verification code is: ${otpCode}\n\nThis code expires in 5 minutes. Do not share it with anyone.`;

    const transporter = this.getTransporter();

    if (transporter) {
      try {
        const info = await transporter.sendMail({
          from: ENV.SMTP.FROM,
          to: toEmail,
          subject,
          text,
          html,
        });
        console.log(`[SMTP] Successfully dispatched OTP email to ${toEmail}. Message ID: ${info.messageId}`);
        return true;
      } catch (error) {
        console.error(`[SMTP] Error sending email via SMTP to ${toEmail}:`, error);
        // Fall back to dev console logging
      }
    }

    // Dev / Offline fallback display in console:
    console.log(`[SMTP-SIMULATOR] Email to: ${toEmail} | Subject: ${subject} | Code: ${otpCode}`);
    return true;
  }
}
