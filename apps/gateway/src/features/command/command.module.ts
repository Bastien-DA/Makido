import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';

import { commandProviders } from './di/command.provider.js';
import { CommandController } from './presentation/command.controller.js';

@Module({
  controllers: [CommandController],
  imports: [ScheduleModule.forRoot()],
  providers: commandProviders,
})
export class CommandModule {}
