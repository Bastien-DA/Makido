import type { Metadata } from '@grpc/grpc-js';
import type {
  CreateTicketRequest,
  CreateTicketResponse,
  GetTicketRequest,
  GetTicketResponse,
} from '@makido/contracts';
import type { ClientGrpc } from '@nestjs/microservices';

import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, timeout } from 'rxjs';

import { TICKET_GRPC_CLIENT } from './grpc-clients.module.js';
import { handleGrpcError } from './grpc-errors.js';
import { ITicketGrpcService } from './grpc.types.js';

/**
 * Wrapper typé pour le service gRPC Ticket
 * Encapsule ClientGrpc et expose des méthodes async propres
 */
@Injectable()
export class TicketGrpcClient implements OnModuleInit {
  private ticketService: ITicketGrpcService;
  private readonly DEFAULT_TIMEOUT_MS = 5000;

  constructor(@Inject(TICKET_GRPC_CLIENT) private grpcClient: ClientGrpc) {}

  onModuleInit(): void {
    this.ticketService =
      this.grpcClient.getService<ITicketGrpcService>('TicketService');
  }

  /**
   * Crée un ticket via gRPC
   * @param request Les données du ticket
   * @param metadata Métadonnées optionnelles (ex: x-request-id)
   */
  async createTicket(
    request: CreateTicketRequest,
    metadata?: Metadata,
  ): Promise<CreateTicketResponse> {
    try {
      const response = await firstValueFrom(
        this.ticketService
          .createTicket(request, metadata)
          .pipe(timeout(this.DEFAULT_TIMEOUT_MS)),
      );

      return response;
    } catch (error) {
      handleGrpcError(error);
    }
  }

  async getTicket(request: GetTicketRequest): Promise<GetTicketResponse> {
    try {
      return await firstValueFrom(
        this.ticketService
          .getTicket(request)
          .pipe(timeout(this.DEFAULT_TIMEOUT_MS)),
      );
    } catch (error) {
      handleGrpcError(error);
    }
  }
}
