import type {
  CreateCommandRequest,
  CreateCommandResponse,
  KitchenCommand,
  ListTodayCommandsResponse,
  PaymentConfirmedRequest,
  PaymentConfirmedResponse,
  PaymentFailedRequest,
  PaymentFailedResponse,
  TicketAvailableRequest,
  TicketAvailableResponse,
  UpdateKitchenStatusRequest,
  UpdateKitchenStatusResponse,
} from '@makido/contracts';

import { COMMAND_SERVICE } from '@makido/contracts';
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

import {
  type Command,
  kitchenStatus,
  type KitchenStatus,
} from '../../domain/command.js';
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
    createdAtUtc,
    reference,
  }: PaymentConfirmedRequest): Promise<PaymentConfirmedResponse> {
    try {
      await this.service.confirmPayment(reference, amount, createdAtUtc);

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

  @GrpcMethod(COMMAND_SERVICE, 'PaymentFailed')
  async paymentFailed({
    reference,
  }: PaymentFailedRequest): Promise<PaymentFailedResponse> {
    try {
      await this.service.paymentFailed(reference);

      return {};
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(COMMAND_SERVICE, 'UpdateKitchenStatus')
  async updateKitchenStatus({
    reference,
    status,
  }: UpdateKitchenStatusRequest): Promise<UpdateKitchenStatusResponse> {
    try {
      const { stats } = await this.service.updateKitchenStatus(
        reference,
        status as KitchenStatus,
      );

      return {
        collectedAt: stats.collectedAt?.toISOString() ?? '',
        readyAt: stats.readyAt?.toISOString() ?? '',
      };
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(COMMAND_SERVICE, 'ListTodayCommands')
  async listTodayCommands(): Promise<ListTodayCommandsResponse> {
    try {
      const commands = await this.service.listTodayCommands();

      return { commands: commands.map((command) => toKitchenCommand(command)) };
    } catch (error) {
      throw toRpcError(error);
    }
  }
}

function toKitchenCommand(command: Command): KitchenCommand {
  return {
    collectedAt: command.stats.collectedAt?.toISOString() ?? '',
    createdAt: command.createdAt.toISOString(),
    items: command.items.map(
      ({ customizations, ingredients, name, quantity }) => ({
        customizations: customizations.map(({ optionName, quantity }) => ({
          optionName,
          quantity,
        })),
        ingredients,
        name,
        quantity,
      }),
    ),
    readyAt: command.stats.readyAt?.toISOString() ?? '',
    reference: command.reference,
    shortReference: command.shortReference,
    status: kitchenStatus(command),
  };
}
