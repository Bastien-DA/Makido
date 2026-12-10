import type { TicketLine } from '@makido/contracts';

import { Injectable, Logger } from '@nestjs/common';

import type { Order } from '../../entities/order.entity.js';

import { TicketGrpcClient } from '../../../../core/grpc/index.js';

/**
 * Service orchestrant les appels aux services externes (Ticket, etc.)
 * Utilise des wrappers typés pour encapsuler la complexité gRPC
 */
@Injectable()
export class DownstreamService {
  private readonly logger = new Logger(DownstreamService.name);

  constructor(private readonly ticketClient: TicketGrpcClient) {}

  /**
   * Crée un ticket pour une commande via gRPC
   * @param order La commande pour laquelle créer un ticket
   */
  async createTicket(order: Order): Promise<void> {
    try {
      const items = order.items.map(
        ({ name, quantity, unitPrice, customizations }): TicketLine => {
          if (
            !Number.isInteger(unitPrice) ||
            unitPrice < 0 ||
            unitPrice > 2 ** 31 - 1
          ) {
            throw new Error(
              `Order line "${name}" has no valid int32 unit price for the ticket contract`,
            );
          }

          return {
            name,
            quantity,
            unitPrice,
            customizations,
          };
        },
      );

      const response = await this.ticketClient.createTicket({
        reference: order.reference,
        createdAtUtc: order.createdAt.toISOString(),
        shortReference: order.shortReference,
        items,
        idempotencyKey: order.id,
      });
      if (!response.accepted || !response.jobId) {
        throw new Error('Ticket service did not accept the ticket job');
      }
    } catch (error) {
      this.logger.error('Failed to create ticket for order', {
        orderId: order.id,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }
}
