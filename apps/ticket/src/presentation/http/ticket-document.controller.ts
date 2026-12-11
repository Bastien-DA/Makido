import {
  BadRequestException,
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  Query,
  StreamableFile,
  UnauthorizedException,
} from '@nestjs/common';

import {
  InvalidTicketError,
  TicketNotFoundError,
} from '../../domain/ticket.errors.js';
import {
  InvalidReceiptTokenError,
  TicketService,
} from '../../domain/ticket.service.js';

@Controller('tickets')
export class TicketDocumentController {
  constructor(private readonly service: TicketService) {}

  @Get(':commandId')
  @Header('Cache-Control', 'private, no-store')
  async getTicketDocument(
    @Param('commandId') commandId: string,
    @Query('token') token?: string,
  ): Promise<StreamableFile> {
    if (typeof token !== 'string' || token.length > 128) {
      throw new UnauthorizedException('Invalid ticket link');
    }

    try {
      const pdf = await this.service.readTicketDocument(commandId, token);

      return new StreamableFile(pdf, {
        disposition: `attachment; filename="ticket-${commandId}.pdf"`,
        type: 'application/pdf',
      });
    } catch (error) {
      if (error instanceof InvalidReceiptTokenError) {
        throw new UnauthorizedException('Invalid ticket link');
      }
      if (error instanceof TicketNotFoundError) {
        throw new NotFoundException('Ticket document is not ready');
      }
      if (error instanceof InvalidTicketError) {
        throw new BadRequestException('Invalid command id');
      }
      throw error;
    }
  }
}
