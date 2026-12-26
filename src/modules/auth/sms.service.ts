import { ENV } from '../../config/env.config';

export interface SendSmsResult {
  success: boolean;
  messageId?: string;
  provider: string;
  error?: string;
}

/**
 * Telecom SMS Gateway Service
 * Handles phone verification OTP delivery with support for multiple providers
 * (Fast2SMS, MSG91, Twilio) and local developer fallback.
 */
export class SmsService {
  /**
   * Dispatches an OTP verification message to the user's mobile number.
   */
  static async sendOtp(phone: string, otp: string): Promise<SendSmsResult> {
    const cleanPhone = phone.replace(/\s+/g, '');
    const message = `<#> Your Alt Crew athletic verification code is: ${otp}. Valid for 5 minutes. Do not share this code.`;

    const provider = ENV.SMS.PROVIDER.toLowerCase();

    if (provider === 'fast2sms' && ENV.SMS.API_KEY) {
      const rawNumbers = cleanPhone.replace('+91', '');
      const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: ENV.SMS.API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: otp,
          numbers: rawNumbers,
        }),
      });
      const data = await response.json() as { return?: boolean; request_id?: string; message?: string };
      if (!response.ok || !data.return) {
        throw new Error(data.message || `Fast2SMS returned HTTP ${response.status}.`);
      }
      return { success: true, messageId: data.request_id, provider: 'fast2sms' };
    }

    if (provider === 'msg91' && ENV.SMS.API_KEY && ENV.SMS.MSG91_TEMPLATE_ID) {
      const url = new URL('https://control.msg91.com/api/v5/otp');
      url.searchParams.set('template_id', ENV.SMS.MSG91_TEMPLATE_ID);
      url.searchParams.set('mobile', cleanPhone.replace('+', ''));
      const response = await fetch(url, {
        method: 'POST',
        headers: { authkey: ENV.SMS.API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ OTP: otp }),
      });
      const data = await response.json() as { type?: string; request_id?: string; message?: string };
      if (!response.ok || data.type !== 'success') {
        throw new Error(data.message || `MSG91 returned HTTP ${response.status}.`);
      }
      return { success: true, messageId: data.request_id, provider: 'msg91' };
    }

    if (
      provider === 'twilio' &&
      ENV.SMS.TWILIO_ACCOUNT_SID &&
      ENV.SMS.TWILIO_AUTH_TOKEN &&
      ENV.SMS.TWILIO_FROM_NUMBER
    ) {
      const form = new URLSearchParams({
        To: cleanPhone,
        From: ENV.SMS.TWILIO_FROM_NUMBER,
        Body: message,
      });
      const credentials = Buffer.from(
        `${ENV.SMS.TWILIO_ACCOUNT_SID}:${ENV.SMS.TWILIO_AUTH_TOKEN}`,
      ).toString('base64');
      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${ENV.SMS.TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form,
        },
      );
      const data = await response.json() as { sid?: string; message?: string };
      if (!response.ok) throw new Error(data.message || `Twilio returned HTTP ${response.status}.`);
      return { success: true, messageId: data.sid, provider: 'twilio' };
    }

    if (ENV.NODE_ENV === 'development' && provider === 'mock') {
      console.log(`[SMS-SERVICE-DISPATCH] Target Phone: ${cleanPhone}`);
      console.log(`[SMS-SERVICE-DISPATCH] Generated OTP: ${otp}`);
      return {
        success: true,
        messageId: `sim_${Date.now()}`,
        provider: 'mock-logger',
      };
    }

    throw new Error(`SMS provider "${provider}" is unavailable or missing credentials.`);
  }

  /**
   * Dispatches a general SMS notification (e.g. co-host invite, waitlist hold).
   */
  static async sendNotificationSms(phone: string, body: string): Promise<SendSmsResult> {
    const cleanPhone = phone.replace(/\s+/g, '');
    const provider = ENV.SMS.PROVIDER.toLowerCase();

    if (
      provider === 'twilio' &&
      ENV.SMS.TWILIO_ACCOUNT_SID &&
      ENV.SMS.TWILIO_AUTH_TOKEN &&
      ENV.SMS.TWILIO_FROM_NUMBER
    ) {
      const form = new URLSearchParams({
        To: cleanPhone,
        From: ENV.SMS.TWILIO_FROM_NUMBER,
        Body: body,
      });
      const credentials = Buffer.from(
        `${ENV.SMS.TWILIO_ACCOUNT_SID}:${ENV.SMS.TWILIO_AUTH_TOKEN}`,
      ).toString('base64');
      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${ENV.SMS.TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form,
        },
      );
      const data = await response.json() as { sid?: string; message?: string };
      if (!response.ok) throw new Error(data.message || `Twilio returned HTTP ${response.status}.`);
      return { success: true, messageId: data.sid, provider: 'twilio' };
    }

    console.log(`[SMS-SERVICE-DISPATCH] Target Phone: ${cleanPhone}`);
    console.log(`[SMS-SERVICE-DISPATCH] Message: ${body}`);
    return {
      success: true,
      messageId: `sms_${Date.now()}`,
      provider: provider === 'mock' ? 'mock-logger' : `${provider}-log-fallback`,
    };
  }
}
