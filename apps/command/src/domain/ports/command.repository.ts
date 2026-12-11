import { type Command, type NewCommand } from '../command.js';

export abstract class CommandRepository {
  /** `undefined` for a new command: an unknown key is the normal case, not an error */
  abstract findByIdempotencyKey(key: string): Promise<Command | undefined>;

  abstract createOnce(data: NewCommand): Promise<Command>;

  /** Throws CommandNotFoundError */
  abstract findByReference(reference: string): Promise<Command>;

  /** Throws CommandNotFoundError */
  abstract findById(id: string): Promise<Command>;

  abstract markPaymentConfirmed(id: string): Promise<void>;

  abstract markTicketSent(id: string): Promise<void>;
}
