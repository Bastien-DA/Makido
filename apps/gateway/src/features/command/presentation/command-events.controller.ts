import { status } from '@grpc/grpc-js';
import {
  type CommandPaidRequest,
  type CommandPaidResponse,
  GATEWAY_SERVICE,
  type GatewayTicketAvailableRequest,
  type GatewayTicketAvailableResponse,
} from '@makido/contracts';
import { rpcError } from '@makido/contracts/grpc';
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

import { CommandService } from '../domain/services/command.service.js';

/** Called by the command service over gRPC */
@Controller()
export class CommandEventsController {
  constructor(private readonly commandService: CommandService) {}

  @GrpcMethod(GATEWAY_SERVICE, 'CommandPaid')
  commandPaid(request: CommandPaidRequest): CommandPaidResponse {
    if (!request.reference || !request.shortReference) {
      throw rpcError(status.INVALID_ARGUMENT, 'Invalid paid command.');
    }
    this.commandService.commandPaid(request);

    return {};
  }

  @GrpcMethod(GATEWAY_SERVICE, 'TicketAvailable')
  ticketAvailable({
    reference,
    ticketUrl,
  }: GatewayTicketAvailableRequest): GatewayTicketAvailableResponse {
    if (!reference || !ticketUrl) {
      throw rpcError(status.INVALID_ARGUMENT, 'Invalid ticket.');
    }
    this.commandService.recordCommandEvent(reference, {
      type: 'ticket',
      data: { ticketUrl },
    });

    return {};
  }
}
