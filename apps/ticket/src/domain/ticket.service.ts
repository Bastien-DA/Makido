import { Injectable } from '@nestjs/common';

import type { TicketDocumentJob } from './ticket-document-job.js';
import type { Order, PaymentReceipt, Ticket } from './ticket.js';

import { TicketDocumentQueue } from './ports/ticket-document-queue.js';
import { TicketRenderer } from './ports/ticket.renderer.js';
import { TicketRepository } from './ports/ticket.repository.js';
import { TicketStorage } from './ports/ticket.storage.js';
import {
  createReceiptUrl,
  createTicketUrl,
  isValidReceiptToken,
  isValidTicketToken,
} from './receipt-link.js';
import { InvalidTicketError, TicketNotFoundError } from './ticket.errors.js';

export interface AcceptedTicketJob {
  accepted: true;
  jobId: string;
}

@Injectable()
export class TicketService {
  constructor(
    private readonly documentQueue: TicketDocumentQueue,
    private readonly tickets: TicketRepository,
    private readonly storage: TicketStorage,
    private readonly renderer: TicketRenderer,
  ) {}

  /** Repeated requests for an order reuse its stable queue job id. */
  async enqueueTicket(request: Order): Promise<AcceptedTicketJob> {
    const order = validate(request);
    const jobId = `ticket-${order.idempotencyKey}`;
    await this.enqueue({ kind: 'order-ticket', request: order }, jobId);

    return { accepted: true, jobId };
  }

  async enqueuePaymentReceipt(input: unknown): Promise<AcceptedTicketJob> {
    const receipt = validatePaymentReceipt(input);
    const jobId = `receipt-${receipt.paymentId}`;
    await this.enqueue({ kind: 'payment-receipt', request: receipt }, jobId);

    return { accepted: true, jobId };
  }

  async processTicketDocument(request: Order): Promise<string> {
    const key = `${request.idempotencyKey}.pdf`;
    await this.storage.save(key, await this.renderer.render(request));
    await this.tickets.createOnce({
      orderId: request.idempotencyKey,
      s3Key: key,
    });

    return createTicketUrl(request.idempotencyKey);
  }

  async processPaymentReceipt(request: PaymentReceipt): Promise<string> {
    const key = paymentReceiptKey(request.paymentId);
    await this.storage.save(
      key,
      await this.renderer.renderPaymentReceipt(request),
    );

    return createReceiptUrl(request.paymentId);
  }

  async readTicketDocument(orderId: string, token: string): Promise<Buffer> {
    if (!/^[\w-]{1,200}$/.test(orderId)) {
      throw new InvalidTicketError('orderId is invalid');
    }
    if (!isValidTicketToken(orderId, token)) {
      throw new InvalidReceiptTokenError();
    }

    const ticket = await this.tickets.findByOrderId(orderId);
    if (!ticket) {
      throw new TicketNotFoundError(`Ticket for order ${orderId} not found`);
    }

    return this.storage.read(ticket.s3Key);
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

  private async enqueue(data: TicketDocumentJob, jobId: string): Promise<void> {
    await this.documentQueue.enqueue(jobId, data);
  }

  async getTicket(id: string): Promise<Ticket> {
    const ticket = await this.tickets.findById(id);
    if (!ticket) throw new TicketNotFoundError(`Ticket ${id} not found`);

    return ticket;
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
  if (!isMongoObjectId(paymentId)) {
    throw new InvalidTicketError('paymentId must be a MongoDB object id');
  }
  if (
    typeof orderId !== 'string' ||
    orderId.trim().length === 0 ||
    orderId.length > 200
  ) {
    throw new InvalidTicketError('orderId is invalid');
  }
  if (!isPositiveInt32(amount)) {
    throw new InvalidTicketError('amount must be a positive int32 number');
  }
  if (!isCurrencyCode(currency)) {
    throw new InvalidTicketError('currency must be an ISO 4217 code');
  }
  if (!isValidUtcTimestamp(paidAt)) {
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

function validateCustomizationQuantities(
  quantity: unknown,
  includedQuantity: unknown,
): { quantity: number; includedQuantity: number } {
  if (
    !isPositiveUint32(quantity) ||
    typeof includedQuantity !== 'number' ||
    !Number.isInteger(includedQuantity) ||
    includedQuantity < 0 ||
    includedQuantity > quantity
  ) {
    throw new InvalidTicketError(
      'customization quantities must be valid uint32 values',
    );
  }

  return { quantity, includedQuantity };
}

function isMongoObjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

function isPositiveInt32(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= 2 ** 31 - 1
  );
}

function isNonNegativeInt32(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 2 ** 31 - 1
  );
}

function isPositiveUint32(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= 2 ** 32 - 1
  );
}

function isCurrencyCode(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z]{3}$/i.test(value);
}

function isValidUtcTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const date = new Date(value);

  return !Number.isNaN(date.getTime()) && date.toISOString() === value;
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
  if (!isValidUtcTimestamp(createdAtUtc)) {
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
    if (!isPositiveUint32(quantity)) {
      throw new InvalidTicketError('quantity must be a positive uint32');
    }
    if (!isNonNegativeInt32(unitPrice)) {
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
        const validQuantities = validateCustomizationQuantities(
          customizationQuantity,
          includedQuantity,
        );

        return {
          groupName: cleanGroupName,
          optionName: cleanOptionName,
          quantity: validQuantities.quantity,
          includedQuantity: validQuantities.includedQuantity,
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
