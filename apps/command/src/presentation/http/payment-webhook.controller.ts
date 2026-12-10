import {
  BadRequestException,
  Body,
  Controller,
  NotFoundException,
  Post,
  ServiceUnavailableException,
} from '@nestjs/common';

import {
  CommandNotFoundError,
  InvalidCommandError,
  ServiceUnavailableError,
} from '../../domain/command.errors.js';
import { CommandService } from '../../domain/command.service.js';

interface PaymentSettledWebhook {
  event: string;
  paymentId: string;
  /** The reference of the command */
  commandId: string;
  status: string;
  payedAt: string;
}

@Controller('webhooks')
export class PaymentWebhookController {
  constructor(private readonly service: CommandService) { }

  @Post('payment-confirmed')
  async paymentConfirmed(@Body() data: PaymentSettledWebhook): Promise<object> {
    try {
      await this.service.confirmPayment(data.commandId);

      return {};
    } catch (error) {
      throw toHttpError(error);
    }
  }
}

function toHttpError(error: unknown): unknown {
  if (error instanceof InvalidCommandError) {
    return new BadRequestException(error.message);
  }
  if (error instanceof CommandNotFoundError) {
    return new NotFoundException(error.message);
  }
  if (error instanceof ServiceUnavailableError) {
    return new ServiceUnavailableException(error.message);
  }

  return error;
}
