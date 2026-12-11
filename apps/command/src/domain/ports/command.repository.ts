import {
  type Command,
  type KitchenStatus,
  type NewCommand,
} from '../command.js';

export abstract class CommandRepository {
  /** `undefined` for a new command: an unknown key is the normal case, not an error */
  abstract findByIdempotencyKey(key: string): Promise<Command | undefined>;

  abstract createOnce(data: NewCommand): Promise<Command>;

  /** Throws CommandNotFoundError */
  abstract findByReference(reference: string): Promise<Command>;

  /** Throws CommandNotFoundError */
  abstract findById(id: string): Promise<Command>;

  /** The commands paid since this time, oldest payment first */
  abstract findPaidSince(since: Date): Promise<Command[]>;

  abstract markPaymentConfirmed(id: string, paidAt: Date): Promise<void>;

  abstract markTicketSent(id: string, at: Date): Promise<void>;

  abstract recordKitchenStatus(
    id: string,
    status: Exclude<KitchenStatus, 'PREPARING'>,
    at: Date,
  ): Promise<void>;
}
