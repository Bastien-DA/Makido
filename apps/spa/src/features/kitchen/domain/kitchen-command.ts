import type { ServiceMode } from '@/features/cart/domain/cart';

/** Life of a paid command: being prepared, waiting at the counter, handed over */
export type CommandStatus = 'COLLECTED' | 'PREPARING' | 'READY';

export interface KitchenCommandLine {
  name: string;
  quantity: number;
  ingredients: string[];
  customizations: { optionName: string; quantity: number }[];
}

export interface KitchenCommand {
  reference: string;
  status: CommandStatus;
  serviceMode: null | ServiceMode;
  items: KitchenCommandLine[];
  createdAt: string;
  readyAt: null | string;
  collectedAt: null | string;
}

export type Urgency = 'late' | 'normal' | 'soon';

const MINUTE_MS = 60_000;
const SOON_AFTER_MS = 5 * MINUTE_MS;
const LATE_AFTER_MS = 10 * MINUTE_MS;

const statusOrder: Record<CommandStatus, number> = {
  PREPARING: 0,
  READY: 1,
  COLLECTED: 2,
};

function isSameCommand(a: KitchenCommand, b: KitchenCommand): boolean {
  // References start again at 1 every day
  return a.reference === b.reference && a.createdAt === b.createdAt;
}

/**
 * Adds a command, or updates the known one. A status never goes backwards: a
 * message that arrives late does not bring a finished command back.
 */
export function mergeCommand(
  commands: KitchenCommand[],
  incoming: KitchenCommand,
): KitchenCommand[] {
  const known = commands.find((command) => isSameCommand(command, incoming));
  if (!known) {
    return [...commands, incoming];
  }
  if (statusOrder[incoming.status] < statusOrder[known.status]) {
    return commands;
  }

  return commands.map((command) => (command === known ? incoming : command));
}

/** When the command entered its current step */
export function stepStartedAt(command: KitchenCommand): string {
  return command.status === 'READY' && command.readyAt !== null
    ? command.readyAt
    : command.createdAt;
}

/** Commands at a given step, the one waiting for the longest time first */
export function commandsAtStep(
  commands: KitchenCommand[],
  status: CommandStatus,
): KitchenCommand[] {
  return commands
    .filter((command) => command.status === status)
    .toSorted(
      (a, b) => Date.parse(stepStartedAt(a)) - Date.parse(stepStartedAt(b)),
    );
}

/** Never negative: the clock of the screen may be behind the server's */
export function elapsedMs(since: string, now: number): number {
  return Math.max(0, now - Date.parse(since));
}

export function getUrgency(elapsed: number): Urgency {
  if (elapsed >= LATE_AFTER_MS) {
    return 'late';
  }

  return elapsed >= SOON_AFTER_MS ? 'soon' : 'normal';
}
