import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * SMS Service for sending OTP codes and notifications
 * Integrates with SMS.RU or similar provider
 * 
 * TODO: Implement actual SMS provider integration in production
 */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  constructor(private configService: ConfigService) {}

  async sendSms(phone: string, message: string): Promise<boolean> {
    const provider = this.configService.get<string>('sms.provider');
    const apiKey = this.configService.get<string>('sms.apiKey');

    // In development, just log
    if (this.configService.get('nodeEnv') !== 'production') {
      this.logger.log(`📱 SMS to ${phone}: ${message}`);
      return true;
    }

    // TODO: Implement actual SMS API integration
    // Example for SMS.RU:
    // const url = `https://sms.ru/sms/send`;
    // const params = {
    //   api_id: apiKey,
    //   to: phone,
    //   msg: message,
    //   json: 1,
    // };
    
    this.logger.warn('SMS sending not implemented in production. Configure SMS provider.');
    return false;
  }
}
