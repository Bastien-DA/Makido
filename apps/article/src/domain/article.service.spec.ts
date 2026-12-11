import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  Article,
  ArticleFilter,
  NewArticle,
  NewReservation,
  ReservationStatus,
} from './article.js';

import {
  ArticleNotFoundError,
  InvalidArticleError,
  OutOfStockError,
  ReservationExpiredError,
  ReservationNotFoundError,
} from './article.errors.js';
import { ArticleService, validateCustomizations } from './article.service.js';
import { ArticleRepository } from './ports/article.repository.js';
import {
  type ArticleAvailability,
  AvailabilityNotifier,
} from './ports/availability-notifier.js';

const CREATED_ID = '11111111-1111-4111-8111-111111111101';
const UNKNOWN_ID = '11111111-1111-4111-8111-999999999999';

class InMemoryArticleRepository extends ArticleRepository {
  readonly articles = new Map<string, Article>();
  readonly filters: ArticleFilter[] = [];

  create(data: NewArticle): Promise<Article> {
    const now = new Date();
    const article = {
      ...data,
      createdAt: now,
      id: CREATED_ID,
      reserved: 0,
      updatedAt: now,
    };
    this.articles.set(article.id, article);

    return Promise.resolve(article);
  }

  findById(id: string): Promise<Article> {
    return this.get(id);
  }

  list(filter: ArticleFilter): Promise<Article[]> {
    this.filters.push(filter);

    return Promise.resolve([...this.articles.values()]);
  }

  async updateStock(id: string, stock: number): Promise<Article> {
    const article = await this.get(id);
    article.stock = stock;

    return article;
  }

  async remove(id: string): Promise<void> {
    await this.get(id);
    this.articles.delete(id);
  }

  readonly reservations = new Map<
    string,
    {
      expiresAt: Date;
      quantities: Map<string, number>;
      status: ReservationStatus;
    }
  >();

  async reserve({
    expiresAt,
    commandKey,
    quantities,
  }: NewReservation): Promise<void> {
    const held = this.reservations.get(commandKey);
    if (held?.status === 'RESERVED') {
      held.expiresAt = expiresAt;

      return;
    }
    const articles = await this.held(quantities);
    for (const [article, quantity] of articles) {
      if (article.stock - article.reserved < quantity) {
        throw new OutOfStockError(article.id);
      }
    }
    for (const [article, quantity] of articles) article.reserved += quantity;
    this.reservations.set(commandKey, {
      expiresAt,
      quantities,
      status: 'RESERVED',
    });
  }

  async release(commandKey: string): Promise<string[]> {
    const reservation = this.reservations.get(commandKey);
    if (reservation?.status !== 'RESERVED') return [];
    for (const [article, quantity] of await this.held(reservation.quantities)) {
      article.reserved -= quantity;
    }
    reservation.status = 'RELEASED';

    return [...reservation.quantities.keys()];
  }

  async confirm(commandKey: string): Promise<string[]> {
    const reservation = this.reservations.get(commandKey);
    if (!reservation) throw new ReservationNotFoundError(commandKey);
    if (reservation.status === 'RELEASED') {
      throw new ReservationExpiredError(commandKey);
    }
    if (reservation.status === 'CONFIRMED') return [];
    for (const [article, quantity] of await this.held(reservation.quantities)) {
      article.reserved -= quantity;
      article.stock -= quantity;
    }
    reservation.status = 'CONFIRMED';

    return [...reservation.quantities.keys()];
  }

  findExpired(now: Date): Promise<string[]> {
    return Promise.resolve(
      [...this.reservations]
        .filter(
          ([, { expiresAt, status }]) =>
            status === 'RESERVED' && expiresAt < now,
        )
        .map(([key]) => key),
    );
  }

  private held(quantities: Map<string, number>): Promise<[Article, number][]> {
    return Promise.all(
      [...quantities].map(
        async ([id, quantity]): Promise<[Article, number]> => [
          await this.get(id),
          quantity,
        ],
      ),
    );
  }

  private get(id: string): Promise<Article> {
    const article = this.articles.get(id);

    return article
      ? Promise.resolve(article)
      : Promise.reject(new ArticleNotFoundError(id));
  }
}

const request = {
  name: '  Classic  ',
  price: 7.5,
  ingredients: ['pain', 'steak'],
};

class FakeAvailabilityNotifier extends AvailabilityNotifier {
  readonly sent: ArticleAvailability[][] = [];

  changed(articles: ArticleAvailability[]): Promise<void> {
    this.sent.push(articles);

    return Promise.resolve();
  }
}

/** The notification is sent in the background: lets it finish */
function flush(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

function setup() {
  const repository = new InMemoryArticleRepository();
  const notifier = new FakeAvailabilityNotifier();

  return {
    notifier,
    repository,
    service: new ArticleService(repository, notifier),
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('ArticleService', () => {
  it('creates an article with defaults: burger, no stock, no extras', async () => {
    const { service } = setup();

    expect(await service.createArticle(request)).toMatchObject({
      allergens: [],
      category: 'BURGER',
      customizations: [],
      description: null,
      name: 'Classic',
      stock: 0,
    });
  });

  it('rejects an article without ingredients, with a bad category or stock', async () => {
    const { service } = setup();

    for (const invalid of [
      { ...request, ingredients: [] },
      { ...request, category: 'PIZZA' },
      { ...request, stock: -1 },
      { ...request, stock: 1.5 },
      { ...request, price: -1 },
    ]) {
      await expect(service.createArticle(invalid)).rejects.toThrow(
        InvalidArticleError,
      );
    }
  });

  it('passes the availability and category filters to the repository', async () => {
    const { repository, service } = setup();

    await service.findArticles({ onlyAvailable: true, category: 'BURGER' });
    await service.findArticles({ onlyAvailable: false });
    await expect(
      service.findArticles({ onlyAvailable: true, category: 'PIZZA' }),
    ).rejects.toThrow(InvalidArticleError);
    expect(repository.filters).toEqual([
      { category: 'BURGER', onlyAvailable: true },
      { onlyAvailable: false },
    ]);
  });

  it('updates the stock and reports unknown articles', async () => {
    const { service } = setup();
    const { id } = await service.createArticle(request);

    const updated = await service.updateStock(id, 12);
    expect(updated.stock).toBe(12);
    await expect(service.updateStock(id, -1)).rejects.toThrow(
      InvalidArticleError,
    );
    await expect(service.updateStock(UNKNOWN_ID, 1)).rejects.toThrow(
      ArticleNotFoundError,
    );
    await expect(service.findById('not-a-uuid')).rejects.toThrow(
      InvalidArticleError,
    );
    await service.remove(id);
    await expect(service.remove(id)).rejects.toThrow(ArticleNotFoundError);
  });
});

const SAUCES = {
  id: 'sauces',
  name: 'Sauces',
  minSelections: 0,
  maxSelections: 3,
  includedSelections: 1,
  options: [
    { id: 'ketchup', name: 'Ketchup', additionalPrice: 0.3 },
    { id: 'mayo', name: 'Mayo', additionalPrice: 0.3 },
  ],
};

async function withArticle(stock: number): Promise<ArticleService> {
  const service = new ArticleService(
    new InMemoryArticleRepository(),
    new FakeAvailabilityNotifier(),
  );
  await service.createArticle({ ...request, customizations: [SAUCES], stock });

  return service;
}

function ketchup(quantity: number, includedQuantity: number) {
  return { groupId: 'sauces', optionId: 'ketchup', quantity, includedQuantity };
}

function line(quantity: number, customizations = [ketchup(2, 1)]) {
  return { articleId: CREATED_ID, quantity, customizations };
}

describe('ArticleService.validateCommand', () => {
  it('prices the lines and the total from the catalogue: only extras are paid', async () => {
    const service = await withArticle(3);

    // (7.50 + 1 paid ketchup at 0.30) x 2
    await expect(
      service.validateCommand({ items: [line(2)] }),
    ).resolves.toEqual({
      invalidItems: [],
      items: [
        {
          articleId: CREATED_ID,
          customizations: [
            {
              groupName: 'Sauces',
              includedQuantity: 1,
              optionName: 'Ketchup',
              quantity: 2,
            },
          ],
          ingredients: ['pain', 'steak'],
          name: 'Classic',
          quantity: 2,
          unitPrice: 780,
        },
      ],
      totalCents: '1560',
      valid: true,
    });
  });

  it('sums the quantities of an article requested on several lines', async () => {
    const service = await withArticle(3);

    await expect(
      service.validateCommand({ items: [line(2), line(2)] }),
    ).resolves.toMatchObject({
      invalidItems: [
        { articleId: CREATED_ID, availableStock: 3, requestedQuantity: 4 },
      ],
      valid: false,
    });
  });

  it('rejects a paid extra marked as included, too many portions, unknown options', async () => {
    const service = await withArticle(3);
    const command = (customizations: ReturnType<typeof ketchup>[]) => ({
      items: [line(1, customizations)],
    });

    await expect(
      service.validateCommand(command([ketchup(2, 0)])),
    ).rejects.toThrow('Invalid selection for "Sauces".');
    await expect(
      service.validateCommand(command([ketchup(4, 1)])),
    ).rejects.toThrow('Invalid selection for "Sauces".');
    await expect(
      service.validateCommand(command([{ ...ketchup(1, 1), optionId: 'eel' }])),
    ).rejects.toThrow('Unknown option "eel"');
    await expect(
      service.validateCommand(command([ketchup(1, 1), ketchup(1, 0)])),
    ).rejects.toThrow('Duplicate option.');
  });

  it('rejects unknown articles and invalid requests', async () => {
    const service = await withArticle(3);

    await expect(
      service.validateCommand({
        items: [{ ...line(1), articleId: UNKNOWN_ID }],
      }),
    ).rejects.toThrow(ArticleNotFoundError);
    await expect(service.validateCommand({ items: [] })).rejects.toThrow(
      InvalidArticleError,
    );
    await expect(service.validateCommand({ items: [line(0)] })).rejects.toThrow(
      InvalidArticleError,
    );
  });
});

async function withStock(stock: number) {
  const repository = new InMemoryArticleRepository();
  const service = new ArticleService(
    repository,
    new FakeAvailabilityNotifier(),
  );
  await service.createArticle({ ...request, stock });
  const shelf = () => {
    const article = repository.articles.get(CREATED_ID);

    return { reserved: article?.reserved, stock: article?.stock };
  };

  return { service, shelf };
}

const MINUTE = 60 * 1000;
// The reservation lasts 35 minutes (ARTICLE_RESERVATION_TTL_MINUTES)
const LATER = new Date(Date.now() + 36 * MINUTE);
const TWO = [{ articleId: CREATED_ID, quantity: 2 }];

describe('ArticleService stock reservation', () => {
  it('holds the summed quantities once, even when the command is retried', async () => {
    const { service, shelf } = await withStock(5);
    const items = [
      { articleId: CREATED_ID, quantity: 2 },
      { articleId: CREATED_ID, quantity: 1 },
    ];

    await service.reserveStock('key-1', items);
    await service.reserveStock('key-1', items);
    expect(shelf()).toEqual({ reserved: 3, stock: 5 });
  });

  it('holds nothing beyond what is not already held', async () => {
    const { service, shelf } = await withStock(3);
    await service.reserveStock('first', TWO);

    await expect(service.reserveStock('second', TWO)).rejects.toThrow(
      OutOfStockError,
    );
    expect(shelf()).toEqual({ reserved: 2, stock: 3 });
    await expect(service.reserveStock('', [])).rejects.toThrow(
      InvalidArticleError,
    );
  });

  it('takes the stock off for real once paid, and never gives it back then', async () => {
    const { service, shelf } = await withStock(5);
    await service.reserveStock('paid', TWO);

    await service.confirmStock('paid');
    await service.confirmStock('paid');
    await service.releaseStock('paid');
    expect(shelf()).toEqual({ reserved: 0, stock: 3 });
  });

  it('stops holding on release or expiry, without touching the stock', async () => {
    const { service, shelf } = await withStock(5);
    await service.reserveStock('failed', TWO);
    await service.reserveStock('unpaid', TWO);

    await service.releaseStock('failed');
    await service.releaseStock('failed');
    await expect(service.releaseExpired(new Date())).resolves.toBe(0);
    await expect(service.releaseExpired(LATER)).resolves.toBe(1);
    expect(shelf()).toEqual({ reserved: 0, stock: 5 });
    await expect(service.confirmStock('unpaid')).rejects.toThrow(
      ReservationExpiredError,
    );
    await expect(service.confirmStock('unknown')).rejects.toThrow(
      ReservationNotFoundError,
    );
  });

  it('holds 35 minutes, pushed back when the same command is paid again', async () => {
    const start = new Date('2026-01-15T12:00:00.000Z');
    vi.useFakeTimers({ now: start });
    const { service, shelf } = await withStock(5);
    await service.reserveStock('retried', TWO);

    vi.setSystemTime(new Date(start.getTime() + 20 * MINUTE));
    await service.reserveStock('retried', TWO);
    expect(shelf()).toEqual({ reserved: 2, stock: 5 });

    const at = (minutes: number) =>
      new Date(start.getTime() + minutes * MINUTE);
    await expect(service.releaseExpired(at(36))).resolves.toBe(0);
    await expect(service.releaseExpired(at(56))).resolves.toBe(1);
  });

  it('counts the held units as unavailable when validating a command', async () => {
    const { service } = await withStock(3);
    await service.reserveStock('first', TWO);

    await expect(
      service.validateCommand({ items: [{ ...TWO[0], customizations: [] }] }),
    ).resolves.toMatchObject({
      invalidItems: [{ availableStock: 1, requestedQuantity: 2 }],
      valid: false,
    });
  });
});

describe('validateCustomizations', () => {
  const option = { id: 'salmon', name: 'Saumon', additionalPrice: 2 };
  const group = {
    id: 'portions',
    name: 'Portions',
    minSelections: 1,
    maxSelections: 3,
    includedSelections: 1,
    options: [option],
  };

  it('accepts a required quantity range and an included base quantity', () => {
    expect(validateCustomizations([group])).toEqual([group]);
  });

  it('rejects a range whose minimum exceeds its maximum', () => {
    expect(() =>
      validateCustomizations([
        { ...group, minSelections: 3, maxSelections: 1 },
      ]),
    ).toThrow('The selection limits of group "Portions" are invalid.');
  });

  it('rejects duplicate option identifiers and negative prices', () => {
    expect(() =>
      validateCustomizations([{ ...group, options: [option, option] }]),
    ).toThrow('Option 2 of group "Portions" is invalid.');
    expect(() =>
      validateCustomizations([
        { ...group, options: [{ ...option, additionalPrice: -1 }] },
      ]),
    ).toThrow('Option 1 of group "Portions" is invalid.');
  });
});

async function withNotifiedArticle(stock: number) {
  const context = setup();
  const { id } = await context.service.createArticle({ ...request, stock });

  return { ...context, id };
}

describe('ArticleService availability', () => {
  it('sends the units left after a reservation, a release and a stock update', async () => {
    const { id, notifier, service } = await withNotifiedArticle(2);

    await service.reserveStock('key-1', [{ articleId: id, quantity: 2 }]);
    await flush();
    await service.releaseStock('key-1');
    await flush();
    await service.updateStock(id, 5);
    await flush();

    expect(notifier.sent).toEqual([
      [{ articleId: id, availableStock: 0 }],
      [{ articleId: id, availableStock: 2 }],
      [{ articleId: id, availableStock: 5 }],
    ]);
  });

  it('sends nothing for a release that held nothing', async () => {
    const { notifier, service } = await withNotifiedArticle(2);

    await service.releaseStock('unknown');
    await flush();

    expect(notifier.sent).toEqual([[]]);
  });

  it('marks a removed article unavailable', async () => {
    const { id, notifier, service } = await withNotifiedArticle(2);

    await service.remove(id);
    await flush();

    expect(notifier.sent).toEqual([[{ articleId: id, availableStock: 0 }]]);
  });
});
