import type {
  KitchenCommand,
  KitchenCommandLine,
} from '../../domain/kitchen-command';

function line(
  name: string,
  quantity = 1,
  ingredients: string[] = [],
  options: string[] = [],
): KitchenCommandLine {
  return {
    customizations: options.map((optionName) => ({ optionName, quantity: 1 })),
    ingredients,
    name,
    quantity,
  };
}

const sakura = ['bœuf', 'cheddar', 'sauce teriyaki', 'oignons rouges'];
const tokyo = ['poulet', 'sauce spicy', 'salade', 'tomates'];
const zen = ['galette de légumes', 'sauce miso'];
const umi = ['bœuf', 'bacon', 'cheddar', 'sauce teriyaki'];

/** Contents picked in turn for the simulated commands */
const contents: KitchenCommandLine[][] = [
  [
    line('Sakura Burger', 2, sakura, ['Teriyaki', 'Sans oignons']),
    line('Frites Maison', 2),
    line('Thé Vert'),
  ],
  [line('Menu Tokyo', 1, tokyo, ['Riz Japonais', 'Soda Japonais'])],
  [
    line('Umi Burger', 1, umi, ['Wasabi', 'Bacon', 'Cheddar']),
    line('Gyozas (x5)'),
    line('Bubble Tea'),
    line('Mochi Sakura', 2),
  ],
  [line('Zen Burger', 1, zen, ['Spicy Mayo']), line('Salade Wakame')],
  [line('Frites Maison', 3), line('Soda Japonais', 3)],
];

const MINUTE_MS = 60_000;
const FIRST_NUMBER = 1031;

export function createMockCommand(
  index: number,
  createdAt: number,
): KitchenCommand {
  return {
    collectedAt: null,
    createdAt: new Date(createdAt).toISOString(),
    items: contents[index % contents.length],
    readyAt: null,
    reference: String(FIRST_NUMBER + index).padStart(9, '0'),
    serviceMode: index % 3 === 1 ? 'TAKE_AWAY' : 'EAT_IN',
    status: 'PREPARING',
  };
}

/** A service already under way: each step and each urgency level is visible */
export function createMockService(now: number): KitchenCommand[] {
  const minutesAgo = (minutes: number) => now - minutes * MINUTE_MS;
  const toDate = (minutes: number) =>
    new Date(minutesAgo(minutes)).toISOString();

  return [
    ...[34, 29, 25, 22].map((minutes, index) => ({
      ...createMockCommand(index, minutesAgo(minutes)),
      collectedAt: toDate(minutes - 9),
      // Slow at first, then fast: the streak has already started
      readyAt: toDate(minutes - (index < 2 ? 7 : 4)),
      status: 'COLLECTED' as const,
    })),
    ...[11, 6].map((minutes, index) => ({
      ...createMockCommand(index + 4, minutesAgo(minutes)),
      readyAt: toDate(minutes - 4),
      status: 'READY' as const,
    })),
    ...[11, 6, 2].map((minutes, index) =>
      createMockCommand(index + 6, minutesAgo(minutes)),
    ),
  ];
}
