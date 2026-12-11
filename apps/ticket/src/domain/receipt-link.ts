import { createHmac, timingSafeEqual } from 'node:crypto';

import { config } from '../config.js';

export function createReceiptUrl(paymentId: string): string {
  return createDocumentUrl('receipts', paymentId, 'receipt');
}

export function createTicketUrl(commandId: string): string {
  return createDocumentUrl('tickets', commandId, 'ticket');
}

export function isValidReceiptToken(paymentId: string, token: string): boolean {
  return isValidDocumentToken(paymentId, token, 'receipt');
}

export function isValidTicketToken(commandId: string, token: string): boolean {
  return isValidDocumentToken(commandId, token, 'ticket');
}

export function validateReceiptLinkConfig(): void {
  const publicBaseUrl = new URL(config.publicBaseUrl);
  if (!isAllowedPublicBaseUrl(publicBaseUrl)) {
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
  if (!isValidLinkTtl(config.receiptLinkTtlSeconds)) {
    throw new Error('TICKET_RECEIPT_LINK_TTL_SECONDS must be positive');
  }
  assertReceiptTokenSecret();
}

function createDocumentUrl(
  path: 'receipts' | 'tickets',
  documentId: string,
  kind: 'receipt' | 'ticket',
): string {
  validateReceiptLinkConfig();
  const expiresAt =
    Math.floor(Date.now() / 1000) + config.receiptLinkTtlSeconds;
  const token = `${expiresAt}.${signature(kind, documentId, expiresAt)}`;
  const url = new URL(
    `/${path}/${encodeURIComponent(documentId)}`,
    config.publicBaseUrl,
  );
  url.searchParams.set('token', token);

  return url.toString();
}

function isValidDocumentToken(
  documentId: string,
  token: string,
  kind: 'receipt' | 'ticket',
): boolean {
  const parsedToken = parseDocumentToken(token);
  if (!parsedToken) return false;

  const { expiresAt, signature: suppliedSignature } = parsedToken;
  if (!isValidExpiry(expiresAt)) return false;

  const expected = Buffer.from(signature(kind, documentId, expiresAt));
  const supplied = Buffer.from(suppliedSignature);

  return signaturesMatch(expected, supplied);
}

function isAllowedPublicBaseUrl(url: URL): boolean {
  const usesSecureProtocol =
    url.protocol === 'https:' ||
    (url.protocol === 'http:' && url.hostname === 'localhost');
  const isOriginOnly =
    !url.username &&
    !url.password &&
    url.pathname === '/' &&
    !url.search &&
    !url.hash;

  return usesSecureProtocol && isOriginOnly;
}

function isValidLinkTtl(ttlSeconds: number): boolean {
  return Number.isSafeInteger(ttlSeconds) && ttlSeconds > 0;
}

function parseDocumentToken(
  token: string,
): undefined | { expiresAt: number; signature: string } {
  if (token.length > 128) return undefined;

  const [expiresAtText, suppliedSignature, ...extra] = token.split('.');
  if (extra.length > 0 || !/^\d+$/.test(expiresAtText) || !suppliedSignature) {
    return undefined;
  }

  return {
    expiresAt: Number(expiresAtText),
    signature: suppliedSignature,
  };
}

function isValidExpiry(expiresAt: number): boolean {
  return (
    Number.isSafeInteger(expiresAt) && expiresAt > Math.floor(Date.now() / 1000)
  );
}

function signaturesMatch(expected: Buffer, supplied: Buffer): boolean {
  return (
    expected.length === supplied.length && timingSafeEqual(expected, supplied)
  );
}

function signature(
  kind: 'receipt' | 'ticket',
  documentId: string,
  expiresAt: number,
): string {
  assertReceiptTokenSecret();

  return createHmac('sha256', config.receiptLinkSecret)
    .update(`${kind}.${documentId}.${expiresAt}`)
    .digest('base64url');
}

function assertReceiptTokenSecret(): void {
  if (Buffer.byteLength(config.receiptLinkSecret) < 32) {
    throw new Error(
      'TICKET_RECEIPT_TOKEN_SECRET must contain at least 32 bytes',
    );
  }
}
