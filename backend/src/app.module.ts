import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { BullModule } from '@nestjs/bull';

// Configuration
import configuration from './config/configuration';

// Core modules
import { PrismaModule } from './modules/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { CasesModule } from './modules/cases/cases.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { MessagesModule } from './modules/messages/messages.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { HearingsModule } from './modules/hearings/hearings.module';
import { HealthModule } from './modules/health/health.module';

// Integrations
import { OneCModule } from './integrations/onec/onec.module';
import { Bitrix24Module } from './integrations/bitrix24/bitrix24.module';
import { TelegramModule } from './integrations/telegram/telegram.module';
import { SmsModule } from './integrations/sms/sms.module';
import { EmailModule } from './integrations/email/email.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: ['.env.local', '.env'],
    }),

    // Rate limiting
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60000, // 60 seconds
        limit: 10,
      },
      {
        name: 'auth',
        ttl: 900000, // 15 minutes
        limit: 5,
      },
    ]),

    // Task scheduling
    ScheduleModule.forRoot(),

    // Bull queues (Redis-based)
    BullModule.forRootAsync({
      useFactory: () => ({
        redis: {
          host: process.env.REDIS_HOST || 'redis',
          port: parseInt(process.env.REDIS_PORT || '6379'),
          password: process.env.REDIS_PASSWORD,
        },
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 1000,
          },
          removeOnComplete: true,
          removeOnFail: false,
        },
      }),
    }),

    // Core modules
    PrismaModule,
    AuthModule,
    UsersModule,
    CasesModule,
    DocumentsModule,
    MessagesModule,
    NotificationsModule,
    PaymentsModule,
    TasksModule,
    HearingsModule,
    HealthModule,

    // Integration modules
    OneCModule,
    Bitrix24Module,
    TelegramModule,
    SmsModule,
    EmailModule,
  ],
})
export class AppModule {}
