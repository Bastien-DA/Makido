import type { Command } from '../command.js';

/** The gateway: the kitchen and the kiosk follow the command through it */
export abstract class CommandNotifier {
  abstract commandPaid(command: Command): Promise<void>;

  abstract ticketAvailable(command: Command, ticketUrl: string): Promise<void>;
}
