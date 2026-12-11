import { describe, expect, it } from 'vitest';

import {
  commandsAtStep,
  elapsedMs,
  getUrgency,
  type KitchenCommand,
  mergeCommand,
} from './kitchen-command';
import { computeStats } from './kitchen-stats';

// Local time, like the day computed by the screen
const noon = new Date(2026, 11, 7, 12).getTime();
const at = (minutes: number) => new Date(noon + minutes * 60_000).toISOString();

function command(
  reference: string,
  details: Partial<KitchenCommand> = {},
): KitchenCommand {
  return {
    collectedAt: null,
    createdAt: at(0),
    items: [],
    readyAt: null,
    reference,
    serviceMode: 'EAT_IN',
    status: 'PREPARING',
    ...details,
  };
}

const urgencyAfter = (minutes: number) =>
  getUrgency(elapsedMs(at(0), noon + minutes * 60_000));

/** Streak after commands that took these minutes, received in reverse order */
const streakOf = (...readyAfter: number[]) =>
  computeStats(
    readyAfter
      .map((minutes, index) =>
        command(String(index), {
          createdAt: at(index * 20),
          readyAt: at(index * 20 + minutes),
          status: 'READY',
        }),
      )
      .toReversed(),
    noon,
  ).streak;

describe('kitchen commands', () => {
  it('adds a new command and updates a known one', () => {
    const ready = command('1', { readyAt: at(4), status: 'READY' });

    expect(mergeCommand([command('1')], command('2'))).toHaveLength(2);
    expect(mergeCommand([command('1')], ready)).toEqual([ready]);
  });

  it('never moves a status backwards', () => {
    const commands = [command('1', { readyAt: at(4), status: 'READY' })];

    expect(mergeCommand(commands, command('1'))).toBe(commands);
  });

  it('does not mix up the same reference on two days', () => {
    const yesterday = command('1', { createdAt: at(-24 * 60) });

    expect(mergeCommand([yesterday], command('1'))).toHaveLength(2);
  });

  it('puts the longest wait first', () => {
    const commands = [
      command('late-command', { createdAt: at(5) }),
      command('first-command', { createdAt: at(1) }),
      command('ready', { readyAt: at(2), status: 'READY' }),
    ];

    expect(
      commandsAtStep(commands, 'PREPARING').map((item) => item.reference),
    ).toEqual(['first-command', 'late-command']);
  });

  it('gets more urgent with time', () => {
    expect([-1, 4, 5, 10].map((minutes) => urgencyAfter(minutes))).toEqual([
      'normal',
      'normal',
      'soon',
      'late',
    ]);
  });
});

describe('kitchen stats', () => {
  it('counts the commands of the day and averages the preparation', () => {
    const stats = computeStats(
      [
        command('1'),
        command('2', { readyAt: at(4), status: 'READY' }),
        command('3', {
          collectedAt: at(9),
          readyAt: at(8),
          status: 'COLLECTED',
        }),
        command('1', { createdAt: at(-24 * 60) }),
      ],
      noon,
    );

    expect(stats).toEqual({
      averagePreparationMs: 6 * 60_000,
      collected: 1,
      preparing: 1,
      ready: 1,
      received: 3,
      streak: 0,
    });
  });

  it('counts the fast commands in a row, in the order they were ready', () => {
    expect(streakOf()).toBe(0);
    expect(streakOf(2, 4)).toBe(2);
    expect(streakOf(2, 4, 5, 3)).toBe(1);
    expect(streakOf(2, 4, 5)).toBe(0);
  });

  it('has no average before the first ready command', () => {
    expect(computeStats([command('1')], noon).averagePreparationMs).toBeNull();
  });
});
