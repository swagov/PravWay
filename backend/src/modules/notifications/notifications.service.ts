import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { PrismaService } from '../prisma/prisma.service';
import {
  NotificationType,
  NotificationChannel,
  NotificationStatus,
} from '@prisma/client';

interface CreateNotificationDto {
  userId: string;
  type: NotificationType;
  title: string;
  content: string;
  metadata?: any;
  channels?: NotificationChannel[];
}

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('notifications') private notificationsQueue: Queue,
  ) {}

  /**
   * Create and send notification
   */
  async create(dto: CreateNotificationDto) {
    // Get user settings to determine which channels to use
    const userSettings = await this.prisma.userSettings.findUnique({
      where: { userId: dto.userId },
    });

    // Determine channels
    const channels: NotificationChannel[] = dto.channels || this.getDefaultChannels(userSettings);

    // Create notification records for each channel
    const notifications = await Promise.all(
      channels.map((channel) =>
        this.prisma.notification.create({
          data: {
            userId: dto.userId,
            type: dto.type,
            channel,
            title: dto.title,
            content: dto.content,
            metadata: dto.metadata || {},
            status: NotificationStatus.PENDING,
          },
        }),
      ),
    );

    // Add to queue for processing
    for (const notification of notifications) {
      await this.notificationsQueue.add('send', {
        notificationId: notification.id,
      });
    }

    return notifications;
  }

  /**
   * Send notification via specific channel
   */
  async send(notificationId: string) {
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

    try {
      switch (notification.channel) {
        case NotificationChannel.EMAIL:
          // Email sending implemented in processor
          break;
        case NotificationChannel.SMS:
          // SMS sending implemented in processor
          break;
        case NotificationChannel.TELEGRAM:
          // Telegram sending implemented in processor
          break;
        case NotificationChannel.IN_APP:
          // In-app notifications are just stored in DB
          await this.prisma.notification.update({
            where: { id: notificationId },
            data: {
              status: NotificationStatus.DELIVERED,
              deliveredAt: new Date(),
            },
          });
          break;
      }
    } catch (error) {
      await this.prisma.notification.update({
        where: { id: notificationId },
        data: {
          status: NotificationStatus.FAILED,
          failureReason: error.message,
          attempts: { increment: 1 },
        },
      });
      throw error;
    }
  }

  /**
   * Get user notifications
   */
  async findByUser(
    userId: string,
    options?: {
      channel?: NotificationChannel;
      unreadOnly?: boolean;
      page?: number;
      limit?: number;
    },
  ) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = { userId };
    if (options?.channel) where.channel = options.channel;
    if (options?.unreadOnly) where.readAt = null;

    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return {
      data: notifications,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        unreadCount: await this.prisma.notification.count({
          where: { userId, readAt: null },
        }),
      },
    };
  }

  /**
   * Mark notification as read
   */
  async markAsRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, userId },
    });

    if (!notification) {
      throw new Error('Notification not found');
    }

    return this.prisma.notification.update({
      where: { id },
      data: { readAt: new Date() },
    });
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: {
        userId,
        readAt: null,
      },
      data: {
        readAt: new Date(),
      },
    });
  }

  /**
   * Get default notification channels based on user settings
   */
  private getDefaultChannels(settings: any): NotificationChannel[] {
    const channels: NotificationChannel[] = [NotificationChannel.IN_APP];

    if (settings?.emailNotifications) {
      channels.push(NotificationChannel.EMAIL);
    }

    if (settings?.smsNotifications) {
      channels.push(NotificationChannel.SMS);
    }

    if (settings?.telegramNotifications && settings?.telegramChatId) {
      channels.push(NotificationChannel.TELEGRAM);
    }

    return channels;
  }
}
