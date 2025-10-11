import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SmsService } from '../../integrations/sms/sms.service';
import { NotificationChannel, NotificationStatus } from '@prisma/client';

@Processor('notifications')
export class NotificationsProcessor {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(
    private prisma: PrismaService,
    private smsService: SmsService,
    // private emailService: EmailService, // TODO: Implement
    // private telegramService: TelegramService, // TODO: Implement
  ) {}

  @Process('send')
  async handleSend(job: Job) {
    const { notificationId } = job.data;

    this.logger.log(`Processing notification ${notificationId}`);

    try {
      const notification = await this.prisma.notification.findUnique({
        where: { id: notificationId },
        include: {
          user: {
            include: {
              settings: true,
            },
          },
        },
      });

      if (!notification) {
        throw new Error('Notification not found');
      }

      // Send via appropriate channel
      switch (notification.channel) {
        case NotificationChannel.EMAIL:
          await this.sendEmail(notification);
          break;

        case NotificationChannel.SMS:
          await this.sendSms(notification);
          break;

        case NotificationChannel.TELEGRAM:
          await this.sendTelegram(notification);
          break;

        case NotificationChannel.IN_APP:
          // Already stored in DB
          await this.prisma.notification.update({
            where: { id: notificationId },
            data: {
              status: NotificationStatus.DELIVERED,
              deliveredAt: new Date(),
            },
          });
          break;
      }

      this.logger.log(`Notification ${notificationId} sent successfully`);
    } catch (error) {
      this.logger.error(`Failed to send notification ${notificationId}:`, error);

      // Update notification status
      await this.prisma.notification.update({
        where: { id: notificationId },
        data: {
          status: NotificationStatus.FAILED,
          failureReason: error.message,
          attempts: { increment: 1 },
        },
      });

      // Retry logic
      if (job.attemptsMade < 3) {
        throw error; // Let Bull retry
      }
    }
  }

  private async sendEmail(notification: any) {
    // TODO: Implement email sending
    this.logger.log(`📧 Email to ${notification.user.email}: ${notification.title}`);

    await this.prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: NotificationStatus.SENT,
        sentAt: new Date(),
      },
    });
  }

  private async sendSms(notification: any) {
    const phone = notification.user.phone;
    const message = `${notification.title}: ${notification.content}`;

    await this.smsService.sendSms(phone, message);

    await this.prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: NotificationStatus.SENT,
        sentAt: new Date(),
      },
    });
  }

  private async sendTelegram(notification: any) {
    // TODO: Implement Telegram sending
    this.logger.log(`📱 Telegram: ${notification.title}`);

    await this.prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: NotificationStatus.SENT,
        sentAt: new Date(),
      },
    });
  }
}
