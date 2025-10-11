import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsProcessor } from './notifications.processor';
import { EmailModule } from '../../integrations/email/email.module';
import { SmsModule } from '../../integrations/sms/sms.module';
import { TelegramModule } from '../../integrations/telegram/telegram.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'notifications',
    }),
    EmailModule,
    SmsModule,
    TelegramModule,
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsProcessor],
  exports: [NotificationsService],
})
export class NotificationsModule {}
