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
  constructor(private readonly result: Payment) {
    super();
  }

  create(): Promise<Payment> {
    return Promise.resolve(this.result);
  }

  findById(): Promise<Payment> {
    return Promise.resolve(this.result);
  }

  findPendingByCommandId(): Promise<Payment | undefined> {
    return Promise.resolve(undefined);
  }

  finalize(): Promise<Payment> {
    return Promise.resolve(this.result);
  }

  setExternalId(): Promise<Payment> {
    return Promise.resolve(this.result);
  }
}

class MockPaymentProvider extends PaymentProvider {
  constructor(private readonly status: 'FAILED' | 'SUCCEEDED') {
    super();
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
  paymentSettled(): Promise<void> {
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
