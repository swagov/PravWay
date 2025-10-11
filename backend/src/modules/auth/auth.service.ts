import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  TooManyRequestsException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { SmsService } from '../../integrations/sms/sms.service';
import * as crypto from 'crypto';
import { UserRole, UserStatus } from '@prisma/client';

interface JwtPayload {
  sub: string; // user id
  phone: string;
  role: UserRole;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private smsService: SmsService,
    private configService: ConfigService,
  ) {}

  /**
   * Step 1: Request OTP code by phone
   */
  async requestOtp(phone: string, ipAddress?: string): Promise<{ message: string }> {
    // Normalize phone number
    const normalizedPhone = this.normalizePhone(phone);

    // Check rate limiting (basic implementation - should use Redis in production)
    const recentOtps = await this.prisma.otpCode.count({
      where: {
        phone: normalizedPhone,
        createdAt: {
          gte: new Date(Date.now() - 15 * 60 * 1000), // Last 15 minutes
        },
      },
    });

    if (recentOtps >= 3) {
      throw new TooManyRequestsException(
        'Превышен лимит запросов. Попробуйте через 15 минут.',
      );
    }

    // Generate 6-digit OTP
    const code = this.generateOtpCode();
    const hashedCode = this.hashOtpCode(code);

    // Find or create user
    let user = await this.prisma.user.findUnique({
      where: { phone: normalizedPhone },
    });

    if (!user) {
      // Create new user with PENDING_VERIFICATION status
      user = await this.prisma.user.create({
        data: {
          phone: normalizedPhone,
          role: UserRole.CLIENT,
          status: UserStatus.PENDING_VERIFICATION,
        },
      });
    }

    // Save OTP code
    await this.prisma.otpCode.create({
      data: {
        userId: user.id,
        phone: normalizedPhone,
        code: hashedCode,
        expiresAt: new Date(
          Date.now() + this.configService.get<number>('otp.expiryMinutes') * 60 * 1000,
        ),
      },
    });

    // Send SMS (in development, log to console)
    if (this.configService.get('nodeEnv') === 'development') {
      console.log(`🔐 OTP Code for ${normalizedPhone}: ${code}`);
    } else {
      await this.smsService.sendSms(
        normalizedPhone,
        `Ваш код для входа: ${code}. Никому не сообщайте код! Правовой выход.`,
      );
    }

    return {
      message: 'Код подтверждения отправлен на указанный номер',
    };
  }

  /**
   * Step 2: Verify OTP and issue JWT tokens
   */
  async verifyOtp(
    phone: string,
    code: string,
    deviceInfo?: string,
    ipAddress?: string,
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    user: any;
  }> {
    const normalizedPhone = this.normalizePhone(phone);
    const hashedCode = this.hashOtpCode(code);

    // Find valid OTP
    const otpRecord = await this.prisma.otpCode.findFirst({
      where: {
        phone: normalizedPhone,
        code: hashedCode,
        verified: false,
        expiresAt: {
          gte: new Date(),
        },
      },
      include: {
        user: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!otpRecord) {
      // Increment failed attempts (simple approach)
      throw new UnauthorizedException('Неверный код или код истёк');
    }

    // Check max attempts
    if (otpRecord.attempts >= this.configService.get<number>('otp.maxAttempts')) {
      throw new UnauthorizedException('Превышено количество попыток. Запросите новый код.');
    }

    // Mark OTP as verified
    await this.prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { verified: true },
    });

    // Update user status if pending
    const user = await this.prisma.user.update({
      where: { id: otpRecord.userId },
      data: {
        status: UserStatus.ACTIVE,
        lastLogin: new Date(),
      },
      include: {
        client: true,
        settings: true,
      },
    });

    // Generate tokens
    const tokens = await this.generateTokens(user);

    // Create session
    await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshToken: tokens.refreshToken,
        deviceInfo,
        ipAddress,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
    });

    // Create audit log
    await this.prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'LOGIN',
        entityType: 'User',
        entityId: user.id,
        ipAddress,
        userAgent: deviceInfo,
      },
    });

    // Return sanitized user data
    const { ...userWithoutSensitive } = user;
    
    return {
      ...tokens,
      user: userWithoutSensitive,
    };
  }

  /**
   * Refresh access token
   */
  async refreshTokens(refreshToken: string): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    // Find session
    const session = await this.prisma.session.findUnique({
      where: { refreshToken },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Недействительная сессия');
    }

    // Generate new tokens
    const tokens = await this.generateTokens(session.user);

    // Update session with new refresh token
    await this.prisma.session.update({
      where: { id: session.id },
      data: {
        refreshToken: tokens.refreshToken,
        lastUsedAt: new Date(),
      },
    });

    return tokens;
  }

  /**
   * Logout
   */
  async logout(userId: string, refreshToken?: string): Promise<{ message: string }> {
    if (refreshToken) {
      // Delete specific session
      await this.prisma.session.deleteMany({
        where: {
          userId,
          refreshToken,
        },
      });
    } else {
      // Delete all sessions for user
      await this.prisma.session.deleteMany({
        where: { userId },
      });
    }

    // Audit log
    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'LOGOUT',
        entityType: 'User',
        entityId: userId,
      },
    });

    return { message: 'Успешный выход' };
  }

  /**
   * Validate user by id (for JWT strategy)
   */
  async validateUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        client: true,
        settings: true,
      },
    });

    if (!user || user.status !== UserStatus.ACTIVE) {
      return null;
    }

    return user;
  }

  // ============================================
  // Helper Methods
  // ============================================

  private normalizePhone(phone: string): string {
    // Remove all non-digit characters
    const digits = phone.replace(/\D/g, '');
    
    // Ensure it starts with +7
    if (digits.length === 10) {
      return `+7${digits}`;
    } else if (digits.length === 11 && digits.startsWith('8')) {
      return `+7${digits.slice(1)}`;
    } else if (digits.length === 11 && digits.startsWith('7')) {
      return `+${digits}`;
    }
    
    return `+${digits}`;
  }

  private generateOtpCode(): string {
    // Generate random 6-digit code
    return crypto.randomInt(100000, 999999).toString();
  }

  private hashOtpCode(code: string): string {
    // Hash OTP for security
    return crypto.createHash('sha256').update(code).digest('hex');
  }

  private async generateTokens(user: any): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    const payload: JwtPayload = {
      sub: user.id,
      phone: user.phone,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload);
    
    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: this.configService.get<string>('jwt.refreshTokenExpiration'),
    });

    return {
      accessToken,
      refreshToken,
    };
  }
}
