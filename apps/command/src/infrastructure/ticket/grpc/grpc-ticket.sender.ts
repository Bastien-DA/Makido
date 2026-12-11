import type {
  CreateTicketRequest,
  CreateTicketResponse,
  TicketLine,
} from '@makido/contracts';
import type { ClientGrpc } from '@nestjs/microservices';

import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, type Observable, timeout } from 'rxjs';

import type { Command, CommandLine } from '../../../domain/command.js';

import { ServiceUnavailableError } from '../../../domain/command.errors.js';
import { TicketSender } from '../../../domain/ports/ticket-sender.js';
import { TICKET_GRPC_CLIENT } from '../../grpc/grpc-clients.js';

interface TicketGrpcService {
  createTicket(request: CreateTicketRequest): Observable<CreateTicketResponse>;
}

const TIMEOUT_MS = 5000;
/** unit_price is an int32 in ticket.proto */
const MAX_INT32 = 2_147_483_647;

@Injectable()
export class GrpcTicketSender extends TicketSender implements OnModuleInit {
  private ticketService!: TicketGrpcService;

  constructor(@Inject(TICKET_GRPC_CLIENT) private readonly client: ClientGrpc) {
    super();
  }

  onModuleInit(): void {
    this.ticketService =
      this.client.getService<TicketGrpcService>('TicketService');
  }

  async send(command: Command): Promise<void> {
    const request: CreateTicketRequest = {
      reference: command.reference,
      createdAtUtc: command.createdAt.toISOString(),
      shortReference: command.shortReference,
      items: command.items.map((line) => toTicketLine(line)),
      // Stable identity used for the ticket job and callback.
      commandId: command.id,
    };

    try {
      await firstValueFrom(
        this.ticketService.createTicket(request).pipe(timeout(TIMEOUT_MS)),
      );
    } catch (error) {
      throw new ServiceUnavailableError(
        `Ticket service failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}

function toTicketLine({
  customizations,
  name,
  quantity,
  unitPrice,
}: CommandLine): TicketLine {
  if (!Number.isInteger(unitPrice) || unitPrice < 0 || unitPrice > MAX_INT32) {
    throw new Error(
      `Command line "${name}" has no valid int32 unit price for the ticket contract`,
    );
  }

  return { customizations, name, quantity, unitPrice };
}
