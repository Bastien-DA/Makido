import type { CreateCommandResponse } from '@makido/contracts';
import {
  Body,
  Controller,
  Get,
  type MessageEvent,
  Param,
  Post,
  Sse,
} from '@nestjs/common';
import { interval, map, merge, Observable } from 'rxjs';

import { CommandService } from '../domain/services/command.service.js';
import {
  type KitchenCommandDto,
  toKitchenCommandDto,
} from './dto/kitchen-command.dto.js';
import { CreateCommandDto } from './dto/create-command.dto.js';
import { toFinalizeCommandRequest } from './mappers/create-command.mapper.js';

const SSE_KEEP_ALIVE_MS = 25_000;

@Controller('command')
export class CommandController {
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
  create(@Body() body: CreateCommandDto): Promise<CreateCommandResponse> {
    return this.commandService.create(toFinalizeCommandRequest(body));
  }

  @Post(':reference/ready')
  async markReady(
    @Param('reference') reference: string,
  ): Promise<KitchenCommandDto> {
    return toKitchenCommandDto(
      await this.commandService.markKitchenCommandReady(reference),
    );
  }

  @Post(':reference/collected')
  async markCollected(
    @Param('reference') reference: string,
  ): Promise<KitchenCommandDto> {
    return toKitchenCommandDto(
      await this.commandService.markKitchenCommandCollected(reference),
    );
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
}
