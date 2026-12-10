import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';

process.env.TICKET_PUBLIC_BASE_URL = 'https://tickets.example.test';
const tokenSecret = 'test-only-secret-at-least-32-bytes-long';
process.env.TICKET_RECEIPT_TOKEN_SECRET = tokenSecret;
process.env.TICKET_RECEIPT_LINK_TTL_SECONDS = '60';

const { createReceiptUrl, isValidReceiptToken } =
  await import('./receipt-link.js');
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
    .update(`${paymentId}.${expiresAt}`)
    .digest('base64url');

  assert.equal(
    isValidReceiptToken(paymentId, `${expiresAt}.${signature}`),
    false,
  );
});

await test('renders a payment receipt as a PDF', async () => {
  const pdf = await new PdfkitTicketRenderer().renderPaymentReceipt({
    paymentId,
    orderId: '2026-01-02-000000001',
    amount: 1250,
    currency: 'eur',
    paidAt: '2026-01-02T03:04:05.000Z',
  });

  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
});
