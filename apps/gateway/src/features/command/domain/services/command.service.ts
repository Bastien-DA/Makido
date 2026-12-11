import { status } from '@grpc/grpc-js';
import {
  COMMAND_SERVICE,
  type CommandPaidRequest,
  type CommandServiceClient,
  type CreateCommandRequest,
  type CreateCommandResponse,
  type KitchenCommand as StoredKitchenCommand,
} from '@makido/contracts';
import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import {
  firstValueFrom,
  Observable,
  ReplaySubject,
  retry,
  Subject,
  timeout,
} from 'rxjs';

import type { KitchenCommand } from '../kitchen-command.js';

const RELOAD_ATTEMPTS = 20;
const RELOAD_DELAY_MS = 3000;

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
export class CommandService implements OnApplicationBootstrap, OnModuleInit {
  private readonly logger = new Logger(CommandService.name);
  private GrpcCommandService!: CommandServiceClient;
  private readonly kitchenCommands$ = new Subject<KitchenCommand>();
  private readonly kitchenCommands = new Map<string, KitchenCommand>();
  /** Short reference shown in the kitchen -> full reference known by Command */
  private readonly fullReferences = new Map<string, string>();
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

  /** The board lives in memory: it is rebuilt from Command after a restart */
  onApplicationBootstrap() {
    void this.reloadKitchen();
  }

  private async reloadKitchen(): Promise<void> {
    try {
      const { commands } = await firstValueFrom(
        this.GrpcCommandService.listTodayCommands({}).pipe(
          timeout(10_000),
          retry({ count: RELOAD_ATTEMPTS, delay: RELOAD_DELAY_MS }),
        ),
      );
      for (const command of commands) this.showInKitchen(command);
      this.logger.log(`Kitchen reloaded: ${String(commands.length)} commands`);
    } catch (error: unknown) {
      this.logger.error('Kitchen reload failed', error);
    }
  }

  private showInKitchen(stored: StoredKitchenCommand): void {
    if (this.kitchenCommands.has(stored.shortReference)) return;

    const command: KitchenCommand = {
      reference: stored.shortReference,
      status:
        stored.status === 'KITCHEN_STATUS_UNSPECIFIED'
          ? 'PREPARING'
          : stored.status,
      serviceMode: null,
      items: stored.items,
      createdAt: stored.createdAt,
      readyAt: stored.readyAt || null,
      collectedAt: stored.collectedAt || null,
    };
    this.fullReferences.set(command.reference, stored.reference);
    this.kitchenCommands.set(command.reference, command);
    this.kitchenCommands$.next(command);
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

  markKitchenCommandReady(reference: string): Promise<KitchenCommand> {
    return this.updateKitchenCommandStatus(reference, 'READY');
  }

  markKitchenCommandCollected(reference: string): Promise<KitchenCommand> {
    return this.updateKitchenCommandStatus(reference, 'COLLECTED');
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
          case status.RESOURCE_EXHAUSTED:
            throw new ConflictException({
              code: 'OUT_OF_STOCK',
              message: 'Some articles are no longer available.',
              statusCode: 409,
            });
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
    // The kitchen only shows today's commands: the short reference is unique there
    this.showInKitchen({
      ...request,
      collectedAt: '',
      readyAt: '',
      status: 'PREPARING',
    });
  }

  /** Command stores the time and checks the move: the board follows its answer */
  private async updateKitchenCommandStatus(
    reference: string,
    nextStatus: 'COLLECTED' | 'READY',
  ): Promise<KitchenCommand> {
    const command = this.kitchenCommands.get(reference);
    const fullReference = this.fullReferences.get(reference);
    if (!command || !fullReference) {
      throw new NotFoundException('Command not found.');
    }
    if (command.status === nextStatus) return command;

    try {
      const times = await firstValueFrom(
        this.GrpcCommandService.updateKitchenStatus({
          reference: fullReference,
          status: nextStatus,
        }).pipe(timeout(10_000)),
      );
      const updated: KitchenCommand = {
        ...command,
        status: nextStatus,
        readyAt: times.readyAt || null,
        collectedAt: times.collectedAt || null,
      };
      this.kitchenCommands.set(reference, updated);
      this.kitchenCommands$.next(updated);

      return updated;
    } catch (error: unknown) {
      this.logger.error(`Kitchen status of ${fullReference} not saved`, error);
      throw toHttpError(error, command.status, nextStatus);
    }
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

function toHttpError(error: unknown, from: string, to: string): Error {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? error.code
      : undefined;
  switch (code) {
    case status.NOT_FOUND:
      return new NotFoundException('Command not found.');
    case status.FAILED_PRECONDITION:
      return new ConflictException(
        `The command cannot go from ${from} to ${to}.`,
      );
    case status.UNAVAILABLE:
    case status.DEADLINE_EXCEEDED:
    case undefined:
      return new ServiceUnavailableException(
        'The command service is unavailable.',
      );
    default:
      return new BadGatewayException('The kitchen status was not saved.');
  }
}
