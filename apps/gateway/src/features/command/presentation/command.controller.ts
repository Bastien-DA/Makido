import type {
  FinalizeCommandRequest,
  FinalizeCommandResponse,
  RequestedCustomization,
  RequestedLine,
} from '@makido/contracts';
import {
  Body,
  Controller,
  Get,
  Logger,
  type MessageEvent,
  Param,
  Post,
  Sse,
} from '@nestjs/common';
import { interval, map, merge, Observable } from 'rxjs';

import { CommandService } from '../domain/services/command.service.js';
import {
  type KitchenCommandDto,
  toKitchenCommand,
  toKitchenCommandDto,
} from './dto/kitchen-command.dto.js';
import { GrpcMethod } from '@nestjs/microservices';
import { Interval } from '@nestjs/schedule';
import { randomInt } from 'node:crypto';
import { CreateCommandDto } from './dto/create-command.dto.js';
import { toFinalizeCommandRequest } from './mappers/create-command.mapper.js';

const SSE_KEEP_ALIVE_MS = 25_000;

@Controller('command')
export class CommandController {
  private readonly logger = new Logger(CommandController.name);

  constructor(private readonly commandService: CommandService) {}

  @Get('kitchen')
  findToday(): { commands: KitchenCommandDto[] } {
    return {
      commands: this.commandService
        .findTodayKitchenCommands()
        .map(toKitchenCommandDto),
    };
  }

  @Post()
  create(@Body() body: CreateCommandDto): Promise<FinalizeCommandResponse> {
    return this.commandService.create(toFinalizeCommandRequest(body));
  }

  @Post(':reference/ready')
  markReady(@Param('reference') reference: string): KitchenCommandDto {
    return toKitchenCommandDto(
      this.commandService.markKitchenCommandReady(reference),
    );
  }

  @Post(':reference/collected')
  markCollected(@Param('reference') reference: string): KitchenCommandDto {
    return toKitchenCommandDto(
      this.commandService.markKitchenCommandCollected(reference),
    );
  }

  @GrpcMethod('CommandService', 'ReadyToCook')
  readyToCook(_data: FinalizeCommandRequest) {
    return this.commandService.readyToCook(this.createKitchenCommand());
  }

  @Interval(30_000)
  triggerReadyToCookEveryMinute() {
    this.logger.debug('Test SSE : déclenchement automatique de readyToCook');
    this.commandService.readyToCook(this.createKitchenCommand());
  }

  /// Expose new command for kitchen
  @Sse('kitchen/events')
  newCommandEvent(): Observable<MessageEvent> {
    const commands = this.commandService.getKitchenCommands().pipe(
      map((command): MessageEvent => ({
        type: 'command',
        data: toKitchenCommandDto(command),
      })),
    );
    const keepAlive = interval(SSE_KEEP_ALIVE_MS).pipe(
      map((): MessageEvent => ({ comment: 'keep-alive' })),
    );

    return merge(commands, keepAlive);
  }

  /// Group command live cycle (PAYMENT_PENDING and TICKET_READY)
  @Sse(':reference/events')
  commandEvent(
    @Param('reference') reference: string,
  ): Observable<MessageEvent> {
    const commands = this.commandService.getCommandEvents(reference).pipe(
      map((event): MessageEvent => ({
        type: event.type,
        data: event.data,
      })),
    );
    const keepAlive = interval(SSE_KEEP_ALIVE_MS).pipe(
      map((): MessageEvent => ({ comment: 'keep-alive' })),
    );

    return merge(commands, keepAlive);
  }

  private createKitchenCommand() {
    const dto: KitchenCommandDto = {
      reference: 'CMD-' + randomInt(1000).toString(),
      status: 'PREPARING',
      serviceMode: null,
      items: [],
      createdAt: new Date().toISOString(),
      readyAt: null,
      collectedAt: null,
    };

    return toKitchenCommand(dto);
  }
}
