import { status } from '@grpc/grpc-js';
import { rpcError } from '@makido/contracts/grpc';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { DataSource, In } from 'typeorm';

import { isRecord } from '../../../../core/common/validation.js';
import { Article } from '../../../articles/entities/article.entity.js';
import { Order } from '../../entities/order.entity.js';
import { priceLine, type RequestedLine } from '../order-pricing.js';
import { DownstreamService } from './downstream.service.js';

export interface FinalizeCommandRequest {
  idempotencyKey: string;
  items: RequestedLine[];
  totalCents: string;
}

export interface PaymentSettledEvent {
  eventId: string;
  type: 'PaymentFailed' | 'PaymentSucceeded';
  paymentId: string;
  orderId: string;
  occurredAt: string;
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly downstream: DownstreamService,
  ) {}

  async finalize(
    request: FinalizeCommandRequest,
  ): Promise<{ shortReference: string }> {
    if (
      typeof request.idempotencyKey !== 'string' ||
      request.idempotencyKey.trim().length === 0 ||
      request.idempotencyKey.length > 200 ||
      !Array.isArray(request.items) ||
      request.items.length === 0 ||
      typeof request.totalCents !== 'string' ||
      !/^(0|[1-9]\d*)$/.test(request.totalCents)
    ) {
      throw rpcError(status.INVALID_ARGUMENT, 'Commande invalide.');
    }
    for (const item of request.items) {
      if (
        !isRecord(item) ||
        typeof item.articleId !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          item.articleId,
        ) ||
        !Array.isArray(item.customizations)
      ) {
        throw rpcError(status.INVALID_ARGUMENT, 'Ligne de commande invalide.');
      }
    }
    const requestHash = createHash('sha256')
      .update(JSON.stringify(request))
      .digest('hex');
    const order = await this.dataSource.transaction(async (manager) => {
      await manager.query(
        'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [request.idempotencyKey],
      );
      const orders = manager.getRepository(Order);
      const existing = await orders.findOneBy({
        idempotencyKey: request.idempotencyKey,
      });
      if (existing) {
        if (existing.requestHash !== requestHash) {
          throw rpcError(
            status.ALREADY_EXISTS,
            "Clé d'idempotence déjà utilisée pour une autre commande.",
          );
        }

        return existing;
      }

      const articles = await manager.getRepository(Article).find({
        where: { id: In(request.items.map((item) => item.articleId)) },
        lock: { mode: 'pessimistic_read' },
      });
      const byId = new Map(articles.map((article) => [article.id, article]));
      let total = 0;
      const items = request.items.map((item) => {
        const article = byId.get(item.articleId.toLowerCase());
        if (!article) throw rpcError(status.NOT_FOUND, 'Article introuvable.');
        const priced = priceLine(article, item);
        total += priced.totalCents;
        if (!Number.isSafeInteger(total)) {
          throw rpcError(
            status.INVALID_ARGUMENT,
            'Montant de la commande trop élevé.',
          );
        }

        return priced.snapshot;
      });
      if (String(total) !== request.totalCents) {
        throw rpcError(
          status.FAILED_PRECONDITION,
          'Le prix de la commande ne correspond pas au catalogue.',
        );
      }

      const createdAt = new Date();
      const day = createdAt.toISOString().slice(0, 10);
      const counters: { value: number }[] = await manager.query(
        'INSERT INTO order_counters (day, value) VALUES ($1, 1) ON CONFLICT (day) DO UPDATE SET value = CASE WHEN order_counters.value = 999999999 THEN 1 ELSE order_counters.value + 1 END RETURNING value',
        [day],
      );
      const shortReference = String(counters[0].value).padStart(9, '0');

      return orders.save(
        orders.create({
          idempotencyKey: request.idempotencyKey,
          requestHash,
          reference: `${day}-${shortReference}`,
          shortReference,
          createdAt,
          totalCents: String(total),
          items,
        }),
      );
    });

    return { shortReference: order.shortReference };
  }

  async handlePaymentSettled(input: unknown): Promise<void> {
    const event = validatePaymentSettledEvent(input);
    const order = await this.dataSource.transaction(async (manager) => {
      const receipts: { eventId: string }[] = await manager.query(
        `INSERT INTO payment_event_receipts
          ("eventId", "eventType", "paymentId", "orderId", "occurredAt")
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT ("eventId") DO NOTHING
         RETURNING "eventId"`,
        [
          event.eventId,
          event.type,
          event.paymentId,
          event.orderId,
          new Date(event.occurredAt),
        ],
      );
      if (receipts.length === 0) {
        const existing: {
          eventType: string;
          paymentId: string;
          orderId: string;
          occurredAt: Date | string;
        }[] = await manager.query(
          `SELECT "eventType", "paymentId", "orderId", "occurredAt"
           FROM payment_event_receipts WHERE "eventId" = $1`,
          [event.eventId],
        );
        const existingReceipt = existing[0];
        const existingDate = new Date(existingReceipt.occurredAt);
        const existingTimestamp = Number.isNaN(existingDate.getTime())
          ? ''
          : existingDate.toISOString();
        const eventIdempodency = existingReceipt.eventType !== event.type ||
          existingReceipt.paymentId !== event.paymentId ||
          existingReceipt.orderId !== event.orderId ||
          existingTimestamp !== event.occurredAt;
          
        if (eventIdempodency) {
          throw new ConflictException(
            "L'identifiant d'événement est déjà associé à un contenu différent.",
          );
        }
      }

      const orders = manager.getRepository(Order);
      const current = await orders.findOne({
        where: { reference: event.orderId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!current) {
        throw new NotFoundException('Commande introuvable.');
      }

      const nextStatus =
        event.type === 'PaymentSucceeded' ? 'PAID' : 'PAYMENT_FAILED';
      if (current.status === 'PENDING_PAYMENT') {
        await orders.update(
          { id: current.id, status: 'PENDING_PAYMENT' },
          { status: nextStatus },
        );
      }

      return orders.findOneByOrFail({ id: current.id });
    });

    if (event.type !== 'PaymentSucceeded') return;
    if (['COMPLETED', 'PAYMENT_FAILED'].includes(order.status))
      return;

    if (order.status === 'PAID') {
      await this.dataSource.transaction(async (manager) => {
        await manager
          .getRepository(Order)
          .update(
            { id: order.id, status: 'PAID' },
            { status: 'TICKET_PENDING' },
          );
      });
    }

    const ticketOrder = await this.dataSource
      .getRepository(Order)
      .findOneByOrFail({ id: order.id });
    if (ticketOrder.status === 'COMPLETED') return;
    if (ticketOrder.status !== 'TICKET_PENDING') {
      throw new ConflictException(
        'La commande ne peut pas être traitée pour la création du ticket.',
      );
    }

    await this.downstream.createTicket(ticketOrder);
    await this.dataSource
      .getRepository(Order)
      .update(
        { id: ticketOrder.id, status: 'TICKET_PENDING' },
        { status: 'COMPLETED' },
      );
  }
}

function validatePaymentSettledEvent(input: unknown): PaymentSettledEvent {
  if (
    !isRecord(input) ||
    typeof input.eventId !== 'string' ||
    input.eventId.trim().length === 0 ||
    input.eventId.length > 200 ||
    (input.type !== 'PaymentSucceeded' && input.type !== 'PaymentFailed') ||
    typeof input.paymentId !== 'string' ||
    input.paymentId.trim().length === 0 ||
    input.paymentId.length > 64 ||
    typeof input.orderId !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}-\d{9}$/.test(input.orderId) ||
    typeof input.occurredAt !== 'string'
  ) {
    throw new BadRequestException('Événement de paiement invalide.');
  }

  const occurredAt = new Date(input.occurredAt);
  if (
    Number.isNaN(occurredAt.getTime()) ||
    occurredAt.toISOString() !== input.occurredAt
  ) {
    throw new BadRequestException("Horodatage d'événement invalide.");
  }

  return {
    eventId: input.eventId,
    type: input.type,
    paymentId: input.paymentId,
    orderId: input.orderId,
    occurredAt: input.occurredAt,
  };
}
