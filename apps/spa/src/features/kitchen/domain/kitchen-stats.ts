import type { KitchenCommand } from './kitchen-command';

/** The streak bar is full after this many commands in a row... */
export const STREAK_GOAL = 10;
/** ...each prepared in less than this time */
export const STREAK_MAX_SECONDS = 300;

export interface KitchenStats {
  received: number;
  preparing: number;
  ready: number;
  collected: number;
  /** Null until a command is ready */
  averagePreparationMs: null | number;
  /** Commands in a row prepared in less than STREAK_MAX_SECONDS */
  streak: number;
}

/** Counts back from the last command ready to the first one that was too slow */
function computeStreak(durations: number[]): number {
  const lastSlow = durations.findLastIndex(
    (duration) => duration >= STREAK_MAX_SECONDS * 1000,
  );

  return durations.length - 1 - lastSlow;
}

/** Counters of the day, in the time zone of the restaurant's screen */
export function computeStats(
  commands: KitchenCommand[],
  now: number,
): KitchenStats {
  const today = new Date(now).toDateString();
  const commandsOfTheDay = commands.filter(
    (command) => new Date(command.createdAt).toDateString() === today,
  );
  const count = (status: KitchenCommand['status']) =>
    commandsOfTheDay.filter((command) => command.status === status).length;

  // In the order in which the kitchen finished them
  const durations = commandsOfTheDay
    .flatMap(({ createdAt, readyAt }) =>
      readyAt === null
        ? []
        : [{ createdAt: Date.parse(createdAt), readyAt: Date.parse(readyAt) }],
    )
    .toSorted((a, b) => a.readyAt - b.readyAt)
    .map(({ createdAt, readyAt }) => readyAt - createdAt);
  const totalDuration = durations.reduce((total, item) => total + item, 0);

  return {
    averagePreparationMs:
      durations.length === 0 ? null : totalDuration / durations.length,
    collected: count('COLLECTED'),
    preparing: count('PREPARING'),
    ready: count('READY'),
    received: commandsOfTheDay.length,
    streak: computeStreak(durations),
  };
}
