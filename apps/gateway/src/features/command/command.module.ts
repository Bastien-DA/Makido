import { Module } from '@nestjs/common';

import { commandProviders } from './di/command.provider.js';
import { CommandController } from './presentation/command.controller.js';

@Module({
  controllers: [CommandController],
  providers: commandProviders,
})
export class CommandModule {}
