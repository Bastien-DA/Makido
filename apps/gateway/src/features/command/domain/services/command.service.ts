import { status } from '@grpc/grpc-js';
import {
  COMMAND_SERVICE,
  type CommandServiceClient,
  type FinalizeCommandRequest,
  type FinalizeCommandResponse,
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
import { firstValueFrom, timeout } from 'rxjs';

@Injectable()
export class CommandService implements OnModuleInit {
  private readonly logger = new Logger(CommandService.name);
  private commandService!: CommandServiceClient;

  constructor(
    @Inject('COMMAND_SERVICE') private readonly grpcClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.commandService =
      this.grpcClient.getService<CommandServiceClient>(COMMAND_SERVICE);
  }

  async finalize(
    request: FinalizeCommandRequest,
  ): Promise<FinalizeCommandResponse> {
    try {
      return await firstValueFrom(
        this.commandService.finalizeCommand(request).pipe(timeout(10_000)),
      );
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
}
