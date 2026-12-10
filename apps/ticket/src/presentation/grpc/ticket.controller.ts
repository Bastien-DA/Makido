import { status } from '@grpc/grpc-js';
import {
  type CreatePaymentReceiptRequest,
  type CreatePaymentReceiptResponse,
  type CreateTicketRequest,
  type CreateTicketResponse,
  type GetTicketRequest,
  type GetTicketResponse,
  TICKET_SERVICE,
  type Ticket as TicketDto,
} from '@makido/contracts';
import { rpcError } from '@makido/contracts/grpc';
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

import type { Ticket } from '../../domain/ticket.js';

import {
  InvalidTicketError,
  TicketNotFoundError,
} from '../../domain/ticket.errors.js';
import { TicketService } from '../../domain/ticket.service.js';

@Controller()
export class TicketController {
  constructor(private readonly service: TicketService) {}

  @GrpcMethod(TICKET_SERVICE, 'CreateTicket')
  async createTicket(
    request: CreateTicketRequest,
  ): Promise<CreateTicketResponse> {
    try {
      return { ticket: toDto(await this.service.createTicket(request)) };
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(TICKET_SERVICE, 'GetTicket')
  async getTicket({ id }: GetTicketRequest): Promise<GetTicketResponse> {
    try {
      const ticket = await this.service.getTicket(id);

      return { ticket: toDto(ticket) };
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(TICKET_SERVICE, 'CreatePaymentReceipt')
  async createPaymentReceipt(
    request: CreatePaymentReceiptRequest,
  ): Promise<CreatePaymentReceiptResponse> {
    try {
      return { receiptUrl: await this.service.createPaymentReceipt(request) };
    } catch (error) {
      throw toRpcError(error);
    }
  }
}

function toDto(ticket: Ticket): TicketDto {
  return { ...ticket, createdAt: ticket.createdAt.toISOString() };
}

function toRpcError(error: unknown): unknown {
  if (error instanceof InvalidTicketError) {
    return rpcError(status.INVALID_ARGUMENT, error.message);
  }
  if (error instanceof TicketNotFoundError) {
    return rpcError(status.NOT_FOUND, error.message);
  }

  return error;
}
