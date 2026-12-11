import { Body, Controller, HttpCode, Post } from '@nestjs/common';

import { PaymentsService } from '../domain/services/payments.service.js';

interface CreatePaymentBody {
  /** In cents */
  amount: number;
  currency?: string;
  /** The command reference returned by POST /command */
  commandId: string;
}

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  // The payment service validates the values, the command service checks the amount
  @Post()
  async create(
    @Body() body: CreatePaymentBody,
  ): Promise<{ redirectUrl: string }> {
    const { redirectUrl } = await this.paymentsService.create({
      amount: body.amount,
      commandId: body.commandId,
      currency: body.currency ?? '',
    });

    return { redirectUrl };
  }

  /** The customer came back from the provider page without paying */
  @HttpCode(200)
  @Post('cancel')
  async cancel(
    @Body() body: { commandId: string },
  ): Promise<Record<string, never>> {
    await this.paymentsService.cancel(String(body.commandId ?? ''));

    return {};
  }
}
