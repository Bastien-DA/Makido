import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';

import type { Payment } from '../../../domain/payment.js';

import { config } from '../../../config.js';
import { PaymentNotifier } from '../../../domain/ports/payment-notifier.js';

@Injectable()
export class WebhookPaymentNotifier extends PaymentNotifier {
  private readonly logger = new Logger(WebhookPaymentNotifier.name);
  private readonly webhookUrls: string[];

  constructor(private readonly httpService: HttpService) {
    super();
    this.webhookUrls = config.payment_webhook_urls;
  }

  async paymentSettled(payment: Payment): Promise<void> {
    this.logger.log(
      `Payment ${payment.id} of order ${payment.orderId} is ${payment.status}`,
    );

    if (payment.status === 'PENDING') {
      throw new Error('Cannot emit a settlement event for a pending payment');
    }

    async paymentSettled(payment: Payment): Promise<void> {
        this.logger.log(
            `Payment ${payment.id} of command ${payment.commandId} is ${payment.status}`,
        );
    if (!this.webhookUrls.length) {
      this.logger.warn('No webhook URLs configured in PAYMENT_WEBHOOK_URLS');

      return;
    }

    const type =
      payment.status === 'SUCCEEDED' ? 'PaymentSucceeded' : 'PaymentFailed';
    const payload = {
      eventId: `payment:${payment.id}:${type}`,
      type,
      paymentId: payment.id,
            commandId: payment.commandId,
            payedAt: payment.updatedAt,

    const results = await this.postToUrls(this.webhookUrls, payload);
    const failures: string[] = [];

        for (const [index, result] of results.entries()) {
            if (result.status === 'rejected') {
                this.logger.error(
                    `Webhook failed for ${this.webhookUrls[index]}: ${result.reason?.message ?? result.reason}`,
                );
            }
        }
    }
    if (failures.length > 0) {
      throw new Error(
        `Payment event delivery failed for ${failures.length} webhook(s)`,
      );
    }
  }

  async postToUrls(urls: string[], body: unknown) {
    return Promise.allSettled(
      urls.map((url) => firstValueFrom(this.httpService.post(url, body))),
    );
  }
}
