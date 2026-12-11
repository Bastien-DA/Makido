import type {
  CreateCommandRequest,
  CreateCommandResponse,
  PaymentConfirmedRequest,
  PaymentConfirmedResponse,
  TicketAvailableRequest,
  TicketAvailableResponse,
} from '@makido/contracts';

import { COMMAND_SERVICE } from '@makido/contracts';
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

import { CommandService } from '../../domain/command.service.js';
import { toRpcError } from './rpc-errors.js';

@Controller()
export class CommandController {
  constructor(private readonly service: CommandService) {}

  @GrpcMethod(COMMAND_SERVICE, 'CreateCommand')
  async createCommand(
    request: CreateCommandRequest,
  ): Promise<CreateCommandResponse> {
    try {
      const { reference, shortReference } = await this.service.create(request);

      return { reference, shortReference };
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(COMMAND_SERVICE, 'PaymentConfirmed')
  async paymentConfirmed({
    amount,
    reference,
  }: PaymentConfirmedRequest): Promise<PaymentConfirmedResponse> {
    try {
      await this.service.confirmPayment(reference, amount);

      return {};
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(COMMAND_SERVICE, 'TicketAvailable')
  async ticketAvailable({
    commandId,
    ticketUrl,
  }: TicketAvailableRequest): Promise<TicketAvailableResponse> {
    try {
      await this.service.ticketAvailable(commandId, ticketUrl);

      return {};
    } catch (error) {
      throw toRpcError(error);
    }
  }
}
