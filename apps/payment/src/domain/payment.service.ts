import { Injectable, Logger } from '@nestjs/common';

import type { NewPayment, Payment } from './payment.js';

import {
  InvalidPaymentError,
  PaymentConflictError,
  ProviderUnavailableError,
} from './payment.errors.js';
import { GatewayReceiptNotifier } from './ports/gateway-receipt-notifier.js';
import { PaymentNotifier } from './ports/payment-notifier.js';
import { PaymentProvider } from './ports/payment-provider.js';
import { PaymentReceiptProvider } from './ports/payment-receipt-provider.js';
import { PaymentRepository } from './ports/payment.repository.js';

const DEFAULT_CURRENCY = 'eur';

export interface CreatedPayment {
  payment: Payment;
  redirectUrl: string;
}

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly payments: PaymentRepository,
    private readonly provider: PaymentProvider,
    private readonly notifier: PaymentNotifier,
    private readonly receipts: PaymentReceiptProvider,
    private readonly gatewayReceipts: GatewayReceiptNotifier,
  ) {}

  async createPayment(request: NewPayment): Promise<CreatedPayment> {
    const data = validate(request);

    const pending = await this.payments.findPendingByCommandId(data.commandId);
    if (pending) {
      const resumed = await this.resume(pending, data);
      if (resumed) return resumed;
    }

    return this.initiate(await this.payments.create(data));
  }

  /**
   * The provider's signed callback: the only source of truth on the result.
   * Throws InvalidCallbackError when not signed by the provider. Receiving
   * the same callback never settles the payment twice, but retries notification
   */
  async handleCallback(payload: Buffer, signature: string): Promise<void> {
    const outcome = this.provider.parseCallback(payload, signature);
    if (!outcome) return;

    const payment = await this.payments.finalize(
      outcome.paymentId,
      outcome.status,
    );
    if (!payment) {
      const settled = await this.payments.findById(outcome.paymentId);
      if (settled?.status === outcome.status) {
        await this.notifySettled(settled);

        return;
      }

      this.logger.log(
        `Callback for payment ${outcome.paymentId} ignored: unknown or already final`,
      );

      return;
    }

    await this.notifySettled(payment);
  }

  /** The customer left the provider page: its stock can go back to the shelf */
  async cancelPayment(commandId: string): Promise<void> {
    const cleanCommandId = commandId.trim();
    if (!cleanCommandId) throw new InvalidPaymentError('commandId is required');

    const pending = await this.payments.findPendingByCommandId(cleanCommandId);
    if (!pending) return;
    if (pending.externalId) {
      let isClosed;
      try {
        isClosed = await this.provider.cancel(pending.externalId);
      } catch (error) {
        this.logger.error(
          `Payment ${pending.id} could not be canceled: ${message(error)}`,
        );
        throw new ProviderUnavailableError('The payment provider failed');
      }
      if (!isClosed) return;
    }

    const failed = await this.payments.finalize(pending.id, 'FAILED');
    if (failed) await this.notifySettled(failed);
  }

  async handleReceiptReady(input: unknown): Promise<void> {
    const callback = validateReceiptReady(input);

    const payment = await this.payments.findById(callback.paymentId);
    if (payment?.status !== 'SUCCEEDED') {
      throw new PaymentConflictError(
        'Receipt callback received for a payment that is not successful',
      );
    }

    await this.gatewayReceipts.receiptReady(payment, callback.receiptUrl);
  }

  private async notifySettled(payment: Payment): Promise<void> {
    await this.notifier.paymentSettled(payment);
    if (payment.status !== 'SUCCEEDED') return;

    await this.receipts.requestReceipt(payment);
  }

  /** Saved first, then sent to the provider: a provider failure leaves a trace */
  private async initiate(payment: Payment): Promise<CreatedPayment> {
    const { amount, currency, id, commandId } = payment;

    let initiated;
    try {
      initiated = await this.provider.initiatePayment({
        amount,
        currency,
        commandId,
        paymentId: id,
      });
    } catch (error) {
      this.logger.error(
        `Payment ${id} could not be initiated: ${message(error)}`,
      );
      await this.payments.finalize(id, 'FAILED');
      throw new ProviderUnavailableError('The payment provider failed');
    }

    const updated = await this.payments.setExternalId(id, initiated.externalId);

    return {
      payment: updated ?? { ...payment, externalId: initiated.externalId },
      redirectUrl: initiated.redirectUrl,
    };
  }

  /** `undefined` when the pending payment is dead and a new one can start */
  private async resume(
    pending: Payment,
    data: NewPayment,
  ): Promise<CreatedPayment | undefined> {
    if (pending.amount !== data.amount || pending.currency !== data.currency) {
      throw new PaymentConflictError(
        `Command ${data.commandId} already has a pending payment of another amount`,
      );
    }

    // Saved but never sent to the provider (crash in between): nobody can pay it
    if (!pending.externalId) {
      await this.payments.finalize(pending.id, 'FAILED');

      return undefined;
    }

    let redirectUrl;
    try {
      redirectUrl = await this.provider.findRedirectUrl(pending.externalId);
    } catch (error) {
      this.logger.error(
        `Payment ${pending.id} could not be resumed: ${message(error)}`,
      );
      throw new ProviderUnavailableError('The payment provider failed');
    }

    // Paid or expired at the provider: its callback decides, not us
    if (!redirectUrl) {
      throw new PaymentConflictError(
        `Command ${data.commandId} has a payment waiting for the provider's answer`,
      );
    }

    return { payment: pending, redirectUrl };
  }
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function validate({ amount, currency, commandId }: NewPayment): NewPayment {
  const cleanCommandId = commandId.trim();
  if (!cleanCommandId) throw new InvalidPaymentError('commandId is required');

  if (!Number.isInteger(amount) || amount <= 0 || amount > 2 ** 31 - 1) {
    throw new InvalidPaymentError(
      'amount must be a positive int32 number of cents',
    );
  }

  const cleanCurrency = currency.trim().toLowerCase() || DEFAULT_CURRENCY;
  if (!/^[a-z]{3}$/.test(cleanCurrency)) {
    throw new InvalidPaymentError('currency must be an ISO 4217 code');
  }

  return { amount, currency: cleanCurrency, commandId: cleanCommandId };
}

function validateReceiptReady(input: unknown): {
  paymentId: string;
  receiptUrl: string;
} {
  if (!isReceiptReadyRequest(input)) {
    throw new InvalidPaymentError('Invalid payment receipt callback');
  }

  if (!isValidReceiptUrl(input.receiptUrl, input.paymentId)) {
    throw new InvalidPaymentError('Invalid payment receipt URL');
  }

  return { paymentId: input.paymentId, receiptUrl: input.receiptUrl };
}

function isReceiptReadyRequest(
  input: unknown,
): input is { paymentId: string; receiptUrl: string } {
  return (
    isRecord(input) &&
    isValidPaymentId(input.paymentId) &&
    isBoundedReceiptUrl(input.receiptUrl)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidPaymentId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
}

function isBoundedReceiptUrl(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 2048;
}

function isValidReceiptUrl(receiptUrl: string, paymentId: string): boolean {
  let url: URL;
  try {
    url = new URL(receiptUrl);
  } catch {
    return false;
  }
  const token = url.searchParams.get('token');

  return (
    hasSecurePublicProtocol(url) &&
    url.pathname === `/receipts/${paymentId}` &&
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
