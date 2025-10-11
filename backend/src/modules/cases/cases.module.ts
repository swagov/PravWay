import { Module } from '@nestjs/common';
import { CasesController } from './cases.controller';
import { CasesService } from './cases.service';
import { StagesService } from './stages.service';
import { CreditorsService } from './creditors.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [CasesController],
  providers: [CasesService, StagesService, CreditorsService],
  exports: [CasesService],
})
export class CasesModule {}
