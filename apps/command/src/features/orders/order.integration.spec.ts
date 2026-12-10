import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { seedArticles } from '../../fixtures/articles.js';
import { InitialOrders1760000000000 } from '../../migrations/initial-orders.js';
import { PaymentEventReceipts1765000000000 } from '../../migrations/payment-event-receipts.js';
import { TicketUrl1766000000000 } from '../../migrations/ticket-url.js';
import { Article } from '../articles/entities/article.entity.js';
import { DownstreamService } from './domain/services/downstream.service.js';
import { OrdersService } from './domain/services/orders.service.js';
import { OrderCounter } from './entities/order-counter.entity.js';
import { Order } from './entities/order.entity.js';
import { PaymentEventReceipt } from './entities/payment-event-receipt.entity.js';

const port = process.env.COMMAND_TEST_DB_PORT;
const request = () => ({
  idempotencyKey: randomUUID(),
  items: [
    {
      articleId: '11111111-1111-4111-8111-111111111101',
      quantity: 1,
      customizations: [],
    },
  ],
  totalCents: '750',
});

describe.skipIf(!port)('order persistence against isolated PostgreSQL', () => {
  const downstream = {
    createTicket: vi.fn().mockImplementation(() => Promise.resolve()),
  };
  const database = new DataSource({
    type: 'postgres',
    host: '127.0.0.1',
    port: Number(port),
    username: 'isolated_test',
    password: 'isolated_test',
    database: 'isolated_test',
    entities: [Article, Order, OrderCounter, PaymentEventReceipt],
    migrations: [
      InitialOrders1760000000000,
      PaymentEventReceipts1765000000000,
      TicketUrl1766000000000,
    ],
  });
  let service: OrdersService;

  beforeAll(async () => {
    await database.initialize();
    await database.runMigrations();
    await database.getRepository(Article).save(seedArticles);
    const module = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: DataSource, useValue: database },
        { provide: DownstreamService, useValue: downstream },
      ],
    }).compile();
    service = module.get(OrdersService);
  });

  afterAll(async () => {
    if (database.isInitialized) await database.destroy();
  });

  it('validates prices and deduplicates concurrent retries without reusing the key for another order', async () => {
    await expect(
      service.finalize({ ...request(), totalCents: '1' }),
    ).rejects.toThrow();
    const input = request();
    const results = await Promise.all(
      Array.from({ length: 5 }, () => service.finalize(input)),
    );
    expect(new Set(results.map((result) => result.shortReference)).size).toBe(
      1,
    );
    expect(
      await database
        .getRepository(Order)
        .countBy({ idempotencyKey: input.idempotencyKey }),
    ).toBe(1);
    await expect(
      service.finalize({ ...input, totalCents: '751' }),
    ).rejects.toThrow();
  });

  it('keeps an order pending until its asynchronous ticket callback arrives', async () => {
    downstream.createTicket.mockClear();
    const input = request();
    await service.finalize(input);
    const stored = await database
      .getRepository(Order)
      .findOneByOrFail({ idempotencyKey: input.idempotencyKey });
    const event = {
      eventId: `payment:${randomUUID()}:PaymentSucceeded`,
      type: 'PaymentSucceeded',
      paymentId: randomUUID(),
      orderId: stored.reference,
      occurredAt: new Date().toISOString(),
    };

    await service.handlePaymentSettled(event);
    await service.handlePaymentSettled(event);
    await expect(
      service.handlePaymentSettled({ ...event, paymentId: randomUUID() }),
    ).rejects.toThrow(
      "L'identifiant d'événement est déjà associé à un contenu différent.",
    );

    const queued = await database
      .getRepository(Order)
      .findOneByOrFail({ id: stored.id });
    expect(queued.status).toBe('TICKET_PENDING');
    await service.handleTicketReady({
      orderId: stored.id,
      ticketUrl: `https://tickets.example.test/tickets/${stored.id}?token=signed`,
    });
    const completed = await database
      .getRepository(Order)
      .findOneByOrFail({ id: stored.id });
    expect(completed.status).toBe('COMPLETED');
    expect(completed.ticketUrl).toContain(`/tickets/${stored.id}?token=`);
    expect(
      await database
        .getRepository(PaymentEventReceipt)
        .countBy({ eventId: event.eventId }),
    ).toBe(1);
    expect(downstream.createTicket).toHaveBeenCalledTimes(2);
  });

  it('keeps a failed ticket in TICKET_PENDING and retries it on event redelivery', async () => {
    downstream.createTicket.mockClear();
    downstream.createTicket.mockRejectedValueOnce(new Error('Ticket offline'));
    const input = request();
    await service.finalize(input);
    const stored = await database
      .getRepository(Order)
      .findOneByOrFail({ idempotencyKey: input.idempotencyKey });
    const event = {
      eventId: `payment:${randomUUID()}:PaymentSucceeded`,
      type: 'PaymentSucceeded',
      paymentId: randomUUID(),
      orderId: stored.reference,
      occurredAt: new Date().toISOString(),
    };

    await expect(service.handlePaymentSettled(event)).rejects.toThrow(
      'Ticket offline',
    );
    const pending = await database
      .getRepository(Order)
      .findOneByOrFail({ id: stored.id });
    expect(pending.status).toBe('TICKET_PENDING');

    await service.handlePaymentSettled(event);

    const queued = await database
      .getRepository(Order)
      .findOneByOrFail({ id: stored.id });
    expect(queued.status).toBe('TICKET_PENDING');
    await service.handleTicketReady({
      orderId: stored.id,
      ticketUrl: `https://tickets.example.test/tickets/${stored.id}?token=signed`,
    });
    const completed = await database
      .getRepository(Order)
      .findOneByOrFail({ id: stored.id });
    expect(completed.status).toBe('COMPLETED');
    expect(downstream.createTicket).toHaveBeenCalledTimes(2);
  });

  it('transitions failed payments once without creating a ticket', async () => {
    downstream.createTicket.mockClear();
    const input = request();
    await service.finalize(input);
    const stored = await database
      .getRepository(Order)
      .findOneByOrFail({ idempotencyKey: input.idempotencyKey });
    const event = {
      eventId: `payment:${randomUUID()}:PaymentFailed`,
      type: 'PaymentFailed',
      paymentId: randomUUID(),
      orderId: stored.reference,
      occurredAt: new Date().toISOString(),
    };

    await service.handlePaymentSettled(event);
    await service.handlePaymentSettled(event);

    const failed = await database
      .getRepository(Order)
      .findOneByOrFail({ id: stored.id });
    expect(failed.status).toBe('PAYMENT_FAILED');
    expect(downstream.createTicket).not.toHaveBeenCalled();
  });

  it('allocates distinct references concurrently and wraps the daily counter', async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => service.finalize(request())),
    );
    expect(new Set(results.map((result) => result.shortReference)).size).toBe(
      10,
    );
    const day = new Date().toISOString().slice(0, 10);
    await database
      .getRepository(OrderCounter)
      .update({ day }, { value: 999_999_999 });
    const wrapped = await service.finalize(request());
    expect(wrapped.shortReference).toBe('000000001');
  });
});
