import { createHmac, timingSafeEqual } from 'node:crypto';

import { config } from '../config.js';

export function createReceiptUrl(paymentId: string): string {
  const publicBaseUrl = new URL(config.publicBaseUrl);
  if (
    publicBaseUrl.protocol !== 'https:' &&
    !(
      publicBaseUrl.protocol === 'http:' &&
      publicBaseUrl.hostname === 'localhost'
    )
  ) {
    throw new Error('TICKET_PUBLIC_BASE_URL must use HTTPS outside localhost');
  }
  if (
    publicBaseUrl.username ||
    publicBaseUrl.password ||
    publicBaseUrl.pathname !== '/' ||
    publicBaseUrl.search ||
    publicBaseUrl.hash
  ) {
    throw new Error('TICKET_PUBLIC_BASE_URL must be an origin without a path');
  }
  if (
    !Number.isSafeInteger(config.receiptLinkTtlSeconds) ||
    config.receiptLinkTtlSeconds <= 0
  ) {
    throw new Error('TICKET_RECEIPT_LINK_TTL_SECONDS must be positive');
  }

  const expiresAt =
    Math.floor(Date.now() / 1000) + config.receiptLinkTtlSeconds;
  const token = `${expiresAt}.${signature(paymentId, expiresAt)}`;
  const url = new URL(
    `/receipts/${encodeURIComponent(paymentId)}`,
    config.publicBaseUrl,
  );
  url.searchParams.set('token', token);

  return url.toString();
}

export function isValidReceiptToken(paymentId: string, token: string): boolean {
  if (token.length > 128) return false;
  const [expiresAtText, suppliedSignature, ...extra] = token.split('.');
  if (extra.length > 0 || !/^\d+$/.test(expiresAtText) || !suppliedSignature) {
    return false;
  }

  const expiresAt = Number(expiresAtText);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Date.now() / 1000) {
    return false;
  }

  const expected = Buffer.from(signature(paymentId, expiresAt));
  const supplied = Buffer.from(suppliedSignature);

  return (
    expected.length === supplied.length && timingSafeEqual(expected, supplied)
  );
}

function signature(paymentId: string, expiresAt: number): string {
  if (Buffer.byteLength(config.receiptLinkSecret) < 32) {
    throw new Error(
      'TICKET_RECEIPT_TOKEN_SECRET must contain at least 32 bytes',
    );
  }

  return createHmac('sha256', config.receiptLinkSecret)
    .update(`${paymentId}.${expiresAt}`)
    .digest('base64url');
}
