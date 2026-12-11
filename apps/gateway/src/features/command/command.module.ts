import { Module } from '@nestjs/common';

import { commandProviders } from './di/command.provider.js';
import { CommandEventsController } from './presentation/command-events.controller.js';
import { CommandController } from './presentation/command.controller.js';

@Module({
  controllers: [CommandController, CommandEventsController],
  providers: commandProviders,
  exports: commandProviders,
})
export class CommandModule {}
