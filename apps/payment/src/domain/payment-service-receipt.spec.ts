import assert from 'node:assert/strict';
import test from 'node:test';

import type { Payment } from './payment.js';

import { PaymentService } from './payment.service.js';
import { GatewayReceiptNotifier } from './ports/gateway-receipt-notifier.js';
import { PaymentNotifier } from './ports/payment-notifier.js';
import { PaymentProvider } from './ports/payment-provider.js';
import { PaymentReceiptProvider } from './ports/payment-receipt-provider.js';
import { PaymentRepository } from './ports/payment.repository.js';

const payment: Payment = {
  amount: 1250,
  createdAt: new Date('2026-01-02T03:00:00.000Z'),
  currency: 'eur',
  id: '507f1f77bcf86cd799439011',
  commandId: '2026-01-02-000000001',
  status: 'SUCCEEDED',
  updatedAt: new Date('2026-01-02T03:04:05.000Z'),
};

class MockPaymentRepository extends PaymentRepository {
  finalized?: string;

  constructor(
    private readonly result: Payment,
    private readonly pending?: Payment,
  ) {
    super();
  }

  create(): Promise<Payment> {
    return Promise.resolve(this.result);
  }

  findById(): Promise<Payment> {
    return Promise.resolve(this.result);
  }

  findPendingByCommandId(): Promise<Payment | undefined> {
    return Promise.resolve(this.pending);
  }

  finalize(_id: string, status: string): Promise<Payment> {
    this.finalized = status;

    return Promise.resolve(this.result);
  }

  setExternalId(): Promise<Payment> {
    return Promise.resolve(this.result);
  }
}

class MockPaymentProvider extends PaymentProvider {
  canceled: string[] = [];

  constructor(
    private readonly status: 'FAILED' | 'SUCCEEDED',
    private readonly isPaid = false,
  ) {
    super();
  }

  cancel(externalId: string): Promise<boolean> {
    this.canceled.push(externalId);

    return Promise.resolve(!this.isPaid);
  }

  findRedirectUrl(): Promise<string | undefined> {
    return Promise.resolve(undefined);
  }

  initiatePayment(): Promise<never> {
    return Promise.reject(new Error('not used'));
  }

  parseCallback() {
    return {
      externalId: 'cs_test',
      paymentId: payment.id,
      status: this.status,
    };
  }
}

class MockNotifier extends PaymentNotifier {
  settled: Payment[] = [];

  paymentSettled(settled: Payment): Promise<void> {
    this.settled.push(settled);

    return Promise.resolve();
  }
}

class MockReceiptProvider extends PaymentReceiptProvider {
  requested = false;

  requestReceipt(): Promise<void> {
    this.requested = true;

    return Promise.resolve();
  }
}

class MockGatewayNotifier extends GatewayReceiptNotifier {
  received?: { payment: Payment; receiptUrl: string };

  receiptReady(payment: Payment, receiptUrl: string): Promise<void> {
    this.received = { payment, receiptUrl };

    return Promise.resolve();
  }
}

function createService(status: 'FAILED' | 'SUCCEEDED') {
  const settledPayment = { ...payment, status };
  const receipts = new MockReceiptProvider();
  const gateway = new MockGatewayNotifier();
  const service = new PaymentService(
    new MockPaymentRepository(settledPayment),
    new MockPaymentProvider(status),
    new MockNotifier(),
    receipts,
    gateway,
  );

  return { gateway, receipts, service, settledPayment };
}

await test('creates a receipt and notifies Gateway only for a successful payment', async () => {
  const { gateway, receipts, service, settledPayment } =
    createService('SUCCEEDED');

  await service.handleCallback(Buffer.from('{}'), 'signature');

  assert.equal(receipts.requested, true);
  assert.equal(gateway.received, undefined);
  await service.handleReceiptReady({
    paymentId: settledPayment.id,
    receiptUrl: `https://tickets.example.test/receipts/${settledPayment.id}?token=signed`,
  });
  assert.deepEqual(gateway.received, {
    payment: settledPayment,
    receiptUrl: `https://tickets.example.test/receipts/${settledPayment.id}?token=signed`,
  });
});

await test('does not create or send a receipt for a failed payment', async () => {
  const { gateway, receipts, service } = createService('FAILED');

  await service.handleCallback(Buffer.from('{}'), 'signature');

  assert.equal(receipts.requested, false);
  assert.equal(gateway.received, undefined);
});

function createCanceledService(pending?: Payment, isPaid = false) {
  const failed: Payment = { ...payment, status: 'FAILED' };
  const repository = new MockPaymentRepository(failed, pending);
  const provider = new MockPaymentProvider('FAILED', isPaid);
  const notifier = new MockNotifier();
  const service = new PaymentService(
    repository,
    provider,
    notifier,
    new MockReceiptProvider(),
    new MockGatewayNotifier(),
  );

  return { failed, notifier, provider, repository, service };
}

const pendingPayment: Payment = {
  ...payment,
  externalId: 'cs_open',
  status: 'PENDING',
};

await test('a canceled payment closes the provider page and tells the command', async () => {
  const { failed, notifier, provider, repository, service } =
    createCanceledService(pendingPayment);

  await service.cancelPayment(payment.commandId);

  assert.deepEqual(provider.canceled, ['cs_open']);
  assert.equal(repository.finalized, 'FAILED');
  assert.deepEqual(notifier.settled, [failed]);
});

await test('a cancel after the customer paid changes nothing', async () => {
  const { notifier, repository, service } = createCanceledService(
    pendingPayment,
    true,
  );

  await service.cancelPayment(payment.commandId);

  assert.equal(repository.finalized, undefined);
  assert.deepEqual(notifier.settled, []);
});

await test('a cancel without a pending payment changes nothing', async () => {
  const { notifier, provider, service } = createCanceledService();

  await service.cancelPayment(payment.commandId);

  assert.deepEqual(provider.canceled, []);
  assert.deepEqual(notifier.settled, []);
});
