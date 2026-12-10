import type {
  CreateCommandRequest,
  CreateCommandResponse,
} from '@makido/contracts';

import { COMMAND_SERVICE } from '@makido/contracts';
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

import { CommandService } from '../../domain/command.service.js';
import { toRpcError } from './rpc-errors.js';

@Controller()
export class CommandController {
  constructor(private readonly service: CommandService) { }

  @GrpcMethod(COMMAND_SERVICE, 'CreateCommand')
  async createCommand(
    request: CreateCommandRequest,
  ): Promise<CreateCommandResponse> {
    try {
      const { shortReference } = await this.service.create(request);

      return { shortReference };
    } catch (error) {
      throw toRpcError(error);
    }
  }

}
