import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';

import type { TicketDocumentJob } from './ticket-document-job.js';

import { TicketDocumentQueue } from './ports/ticket-document-queue.js';

process.env.TICKET_PUBLIC_BASE_URL = 'https://tickets.example.test';
const tokenSecret = 'test-only-secret-at-least-32-bytes-long';
process.env.TICKET_RECEIPT_TOKEN_SECRET = tokenSecret;
process.env.TICKET_RECEIPT_LINK_TTL_SECONDS = '60';

const { TicketService } = await import('./ticket.service.js');
const {
  createReceiptUrl,
  createTicketUrl,
  isValidReceiptToken,
  isValidTicketToken,
} = await import('./receipt-link.js');
const { PdfkitTicketRenderer } =
  await import('../infrastructure/renderer/pdfkit/pdfkit-ticket.renderer.js');

const paymentId = '507f1f77bcf86cd799439011';

await test('creates an expiring URL signed for the receipt payment id', () => {
  const url = new URL(createReceiptUrl(paymentId));
  const token = url.searchParams.get('token');

  assert.equal(url.origin, 'https://tickets.example.test');
  assert.equal(url.pathname, `/receipts/${paymentId}`);
  assert.ok(token);
  assert.equal(isValidReceiptToken(paymentId, token), true);
  assert.equal(isValidReceiptToken('507f1f77bcf86cd799439012', token), false);
  assert.equal(isValidReceiptToken(paymentId, `${token}x`), false);
});

await test('rejects expired receipt links', () => {
  const expiresAt = Math.floor(Date.now() / 1000) - 1;
  const signature = createHmac('sha256', tokenSecret)
    .update(`receipt.${paymentId}.${expiresAt}`)
    .digest('base64url');

  assert.equal(
    isValidReceiptToken(paymentId, `${expiresAt}.${signature}`),
    false,
  );
});

await test('signs command ticket URLs separately from payment receipts', () => {
  const ticketUrl = new URL(createTicketUrl('command-identifier'));
  const ticketToken = ticketUrl.searchParams.get('token');
  const receiptToken = new URL(createReceiptUrl(paymentId)).searchParams.get(
    'token',
  );

  assert.equal(ticketUrl.pathname, '/tickets/command-identifier');
  assert.ok(ticketToken);
  assert.equal(isValidTicketToken('command-identifier', ticketToken), true);
  assert.equal(isValidTicketToken('another-command', ticketToken), false);
  assert.ok(receiptToken);
  assert.equal(isValidTicketToken('command-identifier', receiptToken), false);
});

await test('renders a payment receipt as a PDF', async () => {
  const pdf = await new PdfkitTicketRenderer().renderPaymentReceipt({
    paymentId,
    commandId: '2026-01-02-000000001',
    amount: 1250,
    currency: 'eur',
    paidAt: '2026-01-02T03:04:05.000Z',
  });

  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
});

await test('accepts document jobs without rendering them synchronously', async () => {
  class CapturingQueue extends TicketDocumentQueue {
    jobs: { jobId: string; data: TicketDocumentJob }[] = [];

    enqueue(jobId: string, data: TicketDocumentJob): Promise<void> {
      this.jobs.push({ jobId, data });

      return Promise.resolve();
    }
  }

  const queue = new CapturingQueue();
  let rendered = false;
  const createdAt = new Date();
  const service = new TicketService(
    queue,
    {
      createOnce: (data) =>
        Promise.resolve({
          createdAt,
          id: 'ticket-id',
          commandId: data.commandId,
          s3Key: data.s3Key,
        }),
      findById: () => Promise.reject(new Error('not used')),
      findByCommandId: () => Promise.reject(new Error('not used')),
    },
    {
      read: () => Promise.reject(new Error('not used')),
      save: () => Promise.resolve(),
    },
    {
      render: () => {
        rendered = true;

        return Promise.resolve(Buffer.alloc(0));
      },
      renderPaymentReceipt: () => {
        rendered = true;

        return Promise.resolve(Buffer.alloc(0));
      },
    },
  );
  const request = {
    paymentId,
    commandId: '2026-01-02-000000001',
    amount: 1250,
    currency: 'eur',
    paidAt: '2026-01-02T03:04:05.000Z',
  };

  const response = await service.enqueuePaymentReceipt(request);

  assert.deepEqual(response, { accepted: true, jobId: `receipt-${paymentId}` });
  assert.deepEqual(queue.jobs[0], {
    jobId: `receipt-${paymentId}`,
    data: { kind: 'payment-receipt', request },
  });

  const ticketRequest = {
    reference: '2026-01-02-000000001',
    createdAtUtc: '2026-01-02T03:04:05.000Z',
    shortReference: '000000001',
    items: [
      {
        name: 'Menu',
        quantity: 1,
        unitPrice: 1250,
        customizations: [],
      },
    ],
    commandId: '123e4567-e89b-42d3-a456-426614174000',
  };
  const ticketResponse = await service.enqueueTicket(ticketRequest);

  assert.deepEqual(ticketResponse, {
    accepted: true,
    jobId: 'ticket-123e4567-e89b-42d3-a456-426614174000',
  });
  assert.equal(rendered, false);
  assert.deepEqual(queue.jobs[1], {
    jobId: 'ticket-123e4567-e89b-42d3-a456-426614174000',
    data: { kind: 'command-ticket', request: ticketRequest },
  });
});
