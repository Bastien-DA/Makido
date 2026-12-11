import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

// A ticket never changes once created: no updatedAt
@Schema({ collection: 'tickets', timestamps: { updatedAt: false } })
export class MongoTicket {
  createdAt!: Date;

  // One ticket per command
  @Prop({ required: true, type: String, unique: true })
  commandId!: string;

  @Prop({ required: true, type: String })
  s3Key!: string;
}

export const MongoTicketSchema = SchemaFactory.createForClass(MongoTicket);
