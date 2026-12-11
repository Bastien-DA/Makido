import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type HydratedDocument, isValidObjectId, type Model } from 'mongoose';

import type { NewTicket, Ticket } from '../../../domain/ticket.js';

import { TicketRepository } from '../../../domain/ports/ticket.repository.js';
import { MongoTicket } from './ticket.schema.js';

type TicketDocument = HydratedDocument<MongoTicket>;

@Injectable()
export class MongoTicketRepository extends TicketRepository {
  constructor(
    @InjectModel(MongoTicket.name)
    private readonly tickets: Model<MongoTicket>,
  ) {
    super();
  }

  async createOnce(data: NewTicket): Promise<Ticket> {
    // Upsert on the unique commandId: inserts only when the command has no ticket
    return toTicket(
      await this.tickets
        .findOneAndUpdate(
          { commandId: data.commandId },
          { $setOnInsert: data },
          { returnDocument: 'after', upsert: true },
        )
        .exec(),
    );
  }

  async findById(id: string): Promise<Ticket | undefined> {
    if (!isValidObjectId(id)) return undefined;

    return toTicketOrUndefined(await this.tickets.findById(id).exec());
  }

  async findByCommandId(commandId: string): Promise<Ticket | undefined> {
    return toTicketOrUndefined(
      await this.tickets.findOne({ commandId }).exec(),
    );
  }
}

// The only place that knows the Mongo format (_id as ObjectId, etc.)
function toTicket(document: TicketDocument): Ticket {
  return {
    createdAt: document.createdAt,
    id: document._id.toString(),
    commandId: document.commandId,
    s3Key: document.s3Key,
  };
}

function toTicketOrUndefined(
  document: null | TicketDocument,
): Ticket | undefined {
  return document ? toTicket(document) : undefined;
}
