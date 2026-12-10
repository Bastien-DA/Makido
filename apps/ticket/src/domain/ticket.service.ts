import { Injectable } from '@nestjs/common';

import type { Order, PaymentReceipt, Ticket } from './ticket.js';

import { TicketRenderer } from './ports/ticket.renderer.js';
import { TicketRepository } from './ports/ticket.repository.js';
import { TicketStorage } from './ports/ticket.storage.js';
import { createReceiptUrl, isValidReceiptToken } from './receipt-link.js';
import { InvalidTicketError, TicketNotFoundError } from './ticket.errors.js';

@Injectable()
export class TicketService {
  constructor(
    private readonly tickets: TicketRepository,
    private readonly storage: TicketStorage,
    private readonly renderer: TicketRenderer,
  ) {}

  /**
   * One ticket per order: called again for the same order, returns the
   * existing ticket without generating a new PDF
   */
  async createTicket(request: Order): Promise<Ticket> {
    const order = validate(request);

    const existing = await this.tickets.findByOrderId(order.idempotencyKey);
    if (existing) return existing;

    // The PDF is stored before the ticket is saved: a ticket never points to a
    // missing file. Keyed by order, a retry after a crash overwrites the same
    // file instead of leaving an orphan
    const s3Key = `${order.idempotencyKey}.pdf`;
    await this.storage.save(s3Key, await this.renderer.render(order));

    return this.tickets.createOnce({
      orderId: order.idempotencyKey,
      s3Key,
    });
  }

  async getTicket(id: string): Promise<Ticket> {
    const ticket = await this.tickets.findById(id);
    if (!ticket) throw new TicketNotFoundError(`Ticket ${id} not found`);

    return ticket;
  }

  async createPaymentReceipt(input: unknown): Promise<string> {
    const receipt = validatePaymentReceipt(input);
    const key = paymentReceiptKey(receipt.paymentId);
    const receiptUrl = createReceiptUrl(receipt.paymentId);
    await this.storage.save(
      key,
      await this.renderer.renderPaymentReceipt(receipt),
    );

    return receiptUrl;
  }

  async readPaymentReceipt(paymentId: string, token: string): Promise<Buffer> {
    if (!/^[a-f\d]{24}$/i.test(paymentId)) {
      throw new InvalidTicketError('paymentId is invalid');
    }
    if (!isValidReceiptToken(paymentId, token)) {
      throw new InvalidReceiptTokenError();
    }

    return this.storage.read(paymentReceiptKey(paymentId));
  }
}

export class InvalidReceiptTokenError extends Error {
  override name = 'InvalidReceiptTokenError';
}

function validatePaymentReceipt(input: unknown): PaymentReceipt {
  if (!isRecord(input)) {
    throw new InvalidTicketError('payment receipt is required');
  }
  const { paymentId, orderId, amount, currency, paidAt } = input;
  if (typeof paymentId !== 'string' || !/^[a-f\d]{24}$/i.test(paymentId)) {
    throw new InvalidTicketError('paymentId must be a MongoDB object id');
  }
  if (
    typeof orderId !== 'string' ||
    orderId.trim().length === 0 ||
    orderId.length > 200
  ) {
    throw new InvalidTicketError('orderId is invalid');
  }
  if (
    typeof amount !== 'number' ||
    !Number.isInteger(amount) ||
    amount <= 0 ||
    amount > 2 ** 31 - 1
  ) {
    throw new InvalidTicketError('amount must be a positive int32 number');
  }
  if (typeof currency !== 'string' || !/^[a-z]{3}$/i.test(currency)) {
    throw new InvalidTicketError('currency must be an ISO 4217 code');
  }
  if (typeof paidAt !== 'string') {
    throw new InvalidTicketError('paidAt must be a valid UTC timestamp');
  }
  const date = new Date(paidAt);
  if (Number.isNaN(date.getTime()) || date.toISOString() !== paidAt) {
    throw new InvalidTicketError('paidAt must be a valid UTC timestamp');
  }

  return {
    paymentId,
    orderId: orderId.trim(),
    amount,
    currency: currency.toLowerCase(),
    paidAt,
  };
}

function paymentReceiptKey(paymentId: string): string {
  return `payment-${paymentId}.pdf`;
}

function validate(request: unknown): Order {
  if (!isRecord(request)) {
    throw new InvalidTicketError('ticket request is required');
  }

  const { reference, createdAtUtc, shortReference, items, idempotencyKey } =
    request;
  const cleanIdempotencyKey =
    typeof idempotencyKey === 'string' ? idempotencyKey.trim() : '';
  // Also the object key in S3: nothing that could act as a path
  if (!/^[\w-]+$/.test(cleanIdempotencyKey)) {
    throw new InvalidTicketError(
      'idempotencyKey is required and may only contain letters, digits, _ and -',
    );
  }

  if (typeof reference !== 'string' || reference.trim().length === 0) {
    throw new InvalidTicketError('reference is required');
  }
  if (
    typeof shortReference !== 'string' ||
    shortReference.trim().length === 0
  ) {
    throw new InvalidTicketError('shortReference is required');
  }
  if (typeof createdAtUtc !== 'string') {
    throw new InvalidTicketError('createdAtUtc must be a valid UTC timestamp');
  }
  const createdAt = new Date(createdAtUtc);
  if (
    Number.isNaN(createdAt.getTime()) ||
    createdAt.toISOString() !== createdAtUtc
  ) {
    throw new InvalidTicketError('createdAtUtc must be a valid UTC timestamp');
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new InvalidTicketError('items are required');
  }

  const cleanItems = items.map((item) => {
    if (!isRecord(item)) {
      throw new InvalidTicketError('item is invalid');
    }

    const { name, quantity, unitPrice, customizations } = item;
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanName) throw new InvalidTicketError('item name is required');
    if (
      typeof quantity !== 'number' ||
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      quantity > 2 ** 32 - 1
    ) {
      throw new InvalidTicketError('quantity must be a positive uint32');
    }
    if (
      typeof unitPrice !== 'number' ||
      !Number.isInteger(unitPrice) ||
      unitPrice < 0 ||
      unitPrice > 2 ** 31 - 1
    ) {
      throw new InvalidTicketError(
        'unitPrice must be a non-negative int32 number of cents',
      );
    }
    if (!Array.isArray(customizations)) {
      throw new InvalidTicketError('customizations must be an array');
    }

    return {
      name: cleanName,
      quantity,
      unitPrice,
      customizations: customizations.map((customization) => {
        if (!isRecord(customization)) {
          throw new InvalidTicketError('customization is invalid');
        }

        const {
          groupName,
          optionName,
          quantity: customizationQuantity,
          includedQuantity,
        } = customization;
        const cleanGroupName =
          typeof groupName === 'string' ? groupName.trim() : '';
        const cleanOptionName =
          typeof optionName === 'string' ? optionName.trim() : '';
        if (!cleanGroupName || !cleanOptionName) {
          throw new InvalidTicketError(
            'customization groupName and optionName are required',
          );
        }
        if (
          typeof customizationQuantity !== 'number' ||
          !Number.isInteger(customizationQuantity) ||
          customizationQuantity <= 0 ||
          customizationQuantity > 2 ** 32 - 1 ||
          typeof includedQuantity !== 'number' ||
          !Number.isInteger(includedQuantity) ||
          includedQuantity < 0 ||
          includedQuantity > customizationQuantity
        ) {
          throw new InvalidTicketError(
            'customization quantities must be valid uint32 values',
          );
        }

        return {
          groupName: cleanGroupName,
          optionName: cleanOptionName,
          quantity: customizationQuantity,
          includedQuantity,
        };
      }),
    };
  });

  return {
    reference: reference.trim(),
    createdAtUtc,
    shortReference: shortReference.trim(),
    items: cleanItems,
    idempotencyKey: cleanIdempotencyKey,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
