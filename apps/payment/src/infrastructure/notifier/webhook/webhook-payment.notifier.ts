import {Injectable, Logger} from '@nestjs/common';
import {HttpService} from '@nestjs/axios';
import {firstValueFrom} from 'rxjs';
import type {Payment} from '../../../domain/payment.js';
import {PaymentNotifier} from '../../../domain/ports/payment-notifier.js';
import {config} from "../../../config.js";

@Injectable()
export class WebhookPaymentNotifier extends PaymentNotifier {
    private readonly logger = new Logger(WebhookPaymentNotifier.name);
    private readonly webhookUrls: string[];

    constructor(
        private readonly httpService: HttpService,
    ) {
        super();
        this.webhookUrls = config.payment_webhook_urls;
    }

    async paymentSettled(payment: Payment): Promise<void> {
        this.logger.log(
            `Payment ${payment.id} of order ${payment.orderId} is ${payment.status}`,
        );

        if (this.webhookUrls.length === 0) {
            this.logger.warn('No webhook URLs configured in PAYMENT_WEBHOOK_URLS');
            return;
        }

        const payload = {
            event: 'payment.settled',
            paymentId: payment.id,
            orderId: payment.orderId,
            status: payment.status,
            payedAt: payment.updatedAt,
        };

        const results = await this.postToUrls(this.webhookUrls, payload);

        results.forEach((result, index) => {
            if (result.status === 'rejected') {
                this.logger.error(
                    `Webhook failed for ${this.webhookUrls[index]}: ${result.reason?.message ?? result.reason}`,
                );
            }
        });
    }

    async postToUrls(urls: string[], body: unknown) {
        return Promise.allSettled(
            urls.map((url) => firstValueFrom(this.httpService.post(url, body))),
        );
    }
}