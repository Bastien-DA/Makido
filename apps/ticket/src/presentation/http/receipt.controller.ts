import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Param,
  Query,
  StreamableFile,
  UnauthorizedException,
} from '@nestjs/common';

import { InvalidTicketError } from '../../domain/ticket.errors.js';
import {
  InvalidReceiptTokenError,
  TicketService,
} from '../../domain/ticket.service.js';

@Controller('receipts')
export class ReceiptController {
  constructor(private readonly service: TicketService) {}

  @Get(':paymentId')
  @Header('Cache-Control', 'private, no-store')
  async getReceipt(
    @Param('paymentId') paymentId: string,
    @Query('token') token?: string,
  ): Promise<StreamableFile> {
    if (typeof token !== 'string' || token.length > 128) {
      throw new UnauthorizedException('Invalid receipt link');
    }

    try {
      const pdf = await this.service.readPaymentReceipt(paymentId, token);

      return new StreamableFile(pdf, {
        disposition: `attachment; filename="receipt-${paymentId}.pdf"`,
        type: 'application/pdf',
      });
    } catch (error) {
      if (error instanceof InvalidReceiptTokenError) {
        throw new UnauthorizedException('Invalid receipt link');
      }
      if (error instanceof InvalidTicketError) {
        throw new BadRequestException('Invalid payment id');
      }
      throw error;
    }
  }
}
