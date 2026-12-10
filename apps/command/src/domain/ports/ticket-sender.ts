import type { Command } from '../command.js';

export abstract class TicketSender {
  abstract send(command: Command): Promise<void>;
}
