import { status } from '@grpc/grpc-js';
import {
  COMMAND_SERVICE,
  type CommandPaidRequest,
  type CommandServiceClient,
  type CreateCommandRequest,
  type CreateCommandResponse,
} from '@makido/contracts';
import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import {
  firstValueFrom,
  Observable,
  ReplaySubject,
  Subject,
  timeout,
} from 'rxjs';

import type { CommandStatus, KitchenCommand } from '../kitchen-command.js';

export type CommandEvent =
  | {
      type: 'payment';
      data: {
        status: 'FAILED' | 'PENDING' | 'SUCCEEDED';
      };
    }
  | {
      type: 'ticket';
      data: { ticketUrl: string };
    }
  | {
      type: 'receipt';
      data: { receiptUrl: string };
    };

@Injectable()
export class CommandService implements OnModuleInit {
  private readonly logger = new Logger(CommandService.name);
  private GrpcCommandService!: CommandServiceClient;
  private readonly kitchenCommands$ = new Subject<KitchenCommand>();
  private readonly kitchenCommands = new Map<string, KitchenCommand>();
  private readonly commandEvents = new Map<
    string,
    ReplaySubject<CommandEvent>
  >();

  constructor(
    @Inject('COMMAND_SERVICE') private readonly grpcClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.GrpcCommandService =
      this.grpcClient.getService<CommandServiceClient>(COMMAND_SERVICE);
  }

  getKitchenCommands(): Observable<KitchenCommand> {
    return this.kitchenCommands$.asObservable();
  }

  getCommandEvents(reference: string): Observable<CommandEvent> {
    return this.getOrCreateCommandEvents(reference).asObservable();
  }

  recordCommandEvent(reference: string, event: CommandEvent): void {
    this.getOrCreateCommandEvents(reference).next(event);
  }

  findTodayKitchenCommands(): KitchenCommand[] {
    const today = new Date().toISOString().slice(0, 10);

    return [...this.kitchenCommands.values()]
      .filter((command) => command.createdAt.slice(0, 10) === today)
      .toSorted(
        (left, right) =>
          Date.parse(left.createdAt) - Date.parse(right.createdAt),
      );
  }

  markKitchenCommandReady(reference: string): KitchenCommand {
    return this.updateKitchenCommandStatus(
      reference,
      'PREPARING',
      'READY',
      'readyAt',
    );
  }

  markKitchenCommandCollected(reference: string): KitchenCommand {
    return this.updateKitchenCommandStatus(
      reference,
      'READY',
      'COLLECTED',
      'collectedAt',
    );
  }

  async create(request: CreateCommandRequest): Promise<CreateCommandResponse> {
    try {
      const response = await firstValueFrom(
        this.GrpcCommandService.createCommand(request).pipe(timeout(10_000)),
      );
      this.getOrCreateCommandEvents(response.reference);

      return response;
    } catch (error: unknown) {
      this.logger.error('Échec de la finalisation de la commande', error);
      if (typeof error === 'object' && error !== null && 'code' in error) {
        switch (error.code) {
          case status.INVALID_ARGUMENT:
            throw new BadRequestException('La commande est invalide.');
          case status.NOT_FOUND:
            throw new NotFoundException('Un article est introuvable.');
          case status.FAILED_PRECONDITION:
          case status.ALREADY_EXISTS:
            throw new ConflictException(
              'La commande ne correspond plus au catalogue.',
            );
          case status.UNAVAILABLE:
          case status.DEADLINE_EXCEEDED:
            throw new ServiceUnavailableException(
              'Le service de commande est indisponible.',
            );
        }
      }
      throw new BadGatewayException('La finalisation de la commande a échoué.');
    }
  }

  /** Replayed until the command service gets an answer: cooked once */
  commandPaid(request: CommandPaidRequest): void {
    this.recordCommandEvent(request.reference, {
      type: 'payment',
      data: { status: 'SUCCEEDED' },
    });
    if (this.kitchenCommands.has(request.shortReference)) return;

    const command: KitchenCommand = {
      // The kitchen only shows today's commands: the short reference is unique there
      reference: request.shortReference,
      status: 'PREPARING',
      serviceMode: null,
      items: request.items,
      createdAt: request.createdAt,
      readyAt: null,
      collectedAt: null,
    };
    this.kitchenCommands.set(command.reference, command);
    this.kitchenCommands$.next(command);
  }

  private updateKitchenCommandStatus(
    reference: string,
    expectedStatus: CommandStatus,
    nextStatus: CommandStatus,
    timestampField: 'readyAt' | 'collectedAt',
  ): KitchenCommand {
    const command = this.kitchenCommands.get(reference);
    if (!command) {
      throw new NotFoundException('Commande introuvable.');
    }

    if (command.status === nextStatus) {
      return command;
    }
    if (command.status !== expectedStatus) {
      throw new ConflictException(
        `La commande ne peut pas passer de ${command.status} à ${nextStatus}.`,
      );
    }

    const updated: KitchenCommand = {
      ...command,
      status: nextStatus,
      [timestampField]: new Date().toISOString(),
    };
    this.kitchenCommands.set(reference, updated);
    this.kitchenCommands$.next(updated);

    return updated;
  }

  private getOrCreateCommandEvents(
    reference: string,
  ): ReplaySubject<CommandEvent> {
    let events = this.commandEvents.get(reference);
    if (!events) {
      events = new ReplaySubject<CommandEvent>();
      events.next({
        type: 'payment',
        data: { status: 'PENDING' },
      });
      this.commandEvents.set(reference, events);
    }

    return events;
  }
}
