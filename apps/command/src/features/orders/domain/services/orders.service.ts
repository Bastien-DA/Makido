import type { TicketReadyRequest } from '@makido/contracts';

import { status } from '@grpc/grpc-js';
import { rpcError } from '@makido/contracts/grpc';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { DataSource, type EntityManager, In } from 'typeorm';

import { isRecord } from '../../../../core/common/validation.js';
import { Article } from '../../../articles/entities/article.entity.js';
import { Order } from '../../entities/order.entity.js';
import { PaymentEventReceipt } from '../../entities/payment-event-receipt.entity.js';
import { priceLine, type RequestedLine } from '../order-pricing.js';
import { DownstreamService } from './downstream.service.js';
import { Order } from '../../entities/order.entity.js';
import { Article } from '../../../articles/entities/article.entity.js';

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
      await this.recordPaymentEventReceipt(manager, event);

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

    if (event.type === 'PaymentSucceeded') {
      await this.processSuccessfulPayment(order);
    }
  }

  async handleTicketReady(input: unknown): Promise<void> {
    const request = validateTicketReady(input);

    await this.dataSource.transaction(async (manager) => {
      const orders = manager.getRepository(Order);
      const order = await orders.findOne({
        where: { id: request.orderId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!order) throw new NotFoundException('Commande introuvable.');
      if (order.status === 'PAYMENT_FAILED') {
        throw new ConflictException(
          'Un ticket ne peut pas être associé à une commande dont le paiement a échoué.',
        );
      }
      if (!isTicketCompletionAllowed(order.status)) {
        throw new ConflictException("La commande n'attend pas de ticket.");
      }

      await orders.update(
        { id: order.id, status: order.status },
        { status: 'COMPLETED', ticketUrl: request.ticketUrl },
      );
    });
  }

  private async recordPaymentEventReceipt(
    manager: EntityManager,
    event: PaymentSettledEvent,
  ): Promise<void> {
    const receipts = manager.getRepository(PaymentEventReceipt);
    const insertResult = await receipts
      .createQueryBuilder()
      .insert()
      .values({
        eventId: event.eventId,
        eventType: event.type,
        paymentId: event.paymentId,
        orderId: event.orderId,
        occurredAt: new Date(event.occurredAt),
      })
      .orIgnore()
      .returning('eventId')
      .execute();
    if (hasReturnedRows(insertResult.raw)) return;

    const existing = await receipts.findOneByOrFail({
      eventId: event.eventId,
    });
    if (!matchesPaymentEvent(existing, event)) {
      throw new ConflictException(
        "L'identifiant d'événement est déjà associé à un contenu différent.",
      );
    }
  }

  private async processSuccessfulPayment(order: Order): Promise<void> {
    if (order.status === 'COMPLETED' || order.status === 'PAYMENT_FAILED') {
      return;
    }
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
  }
}

function validatePaymentSettledEvent(input: unknown): PaymentSettledEvent {
  if (!isPaymentSettledEvent(input)) {
    throw new BadRequestException('Événement de paiement invalide.');
  }

  if (!isValidUtcTimestamp(input.occurredAt)) {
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

function hasReturnedRows(result: unknown): boolean {
  return Array.isArray(result) && result.length > 0;
}

function validateTicketReady(input: unknown): TicketReadyRequest {
  if (!isTicketReadyRequest(input)) {
    throw new BadRequestException('Notification de ticket invalide.');
  }

  if (!hasValidTicketUrl(input.ticketUrl, input.orderId)) {
    throw new BadRequestException('Lien de ticket invalide.');
  }

  return { orderId: input.orderId, ticketUrl: input.ticketUrl };
}

function isPaymentSettledEvent(input: unknown): input is PaymentSettledEvent {
  if (!isRecord(input)) return false;

  return (
    isValidEventId(input.eventId) &&
    isPaymentEventType(input.type) &&
    isValidPaymentId(input.paymentId) &&
    isValidOrderReference(input.orderId) &&
    typeof input.occurredAt === 'string'
  );
}

function isValidEventId(value: unknown): value is string {
  return (
    typeof value === 'string' && value.trim().length > 0 && value.length <= 200
  );
}

function isPaymentEventType(
  value: unknown,
): value is PaymentSettledEvent['type'] {
  return value === 'PaymentSucceeded' || value === 'PaymentFailed';
}

function isValidPaymentId(value: unknown): value is string {
  return (
    typeof value === 'string' && value.trim().length > 0 && value.length <= 64
  );
}

function isValidOrderReference(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{9}$/.test(value);
}

function isValidUtcTimestamp(value: string): boolean {
  const date = new Date(value);

  return !Number.isNaN(date.getTime()) && date.toISOString() === value;
}

function isTicketReadyRequest(input: unknown): input is TicketReadyRequest {
  return (
    isRecord(input) &&
    typeof input.orderId === 'string' &&
    /^[\w-]{1,200}$/.test(input.orderId) &&
    typeof input.ticketUrl === 'string' &&
    input.ticketUrl.length <= 2048
  );
}

function hasValidTicketUrl(ticketUrl: string, orderId: string): boolean {
  let url: URL;
  try {
    url = new URL(ticketUrl);
  } catch {
    return false;
  }

  const token = url.searchParams.get('token');

  return (
    hasSecurePublicProtocol(url) &&
    url.pathname === `/tickets/${orderId}` &&
    token !== null &&
    token.length > 0 &&
    token.length <= 128
  );
}

function hasSecurePublicProtocol(url: URL): boolean {
  return (
    url.protocol === 'https:' ||
    (url.protocol === 'http:' && url.hostname === 'localhost')
  );
}

function isTicketCompletionAllowed(status: Order['status']): boolean {
  return status === 'TICKET_PENDING' || status === 'COMPLETED';
}

function matchesPaymentEvent(
  receipt: PaymentEventReceipt,
  event: PaymentSettledEvent,
): boolean {
  return (
    receipt.eventType === event.type &&
    receipt.paymentId === event.paymentId &&
    receipt.orderId === event.orderId &&
    receipt.occurredAt.toISOString() === event.occurredAt
  );
}
