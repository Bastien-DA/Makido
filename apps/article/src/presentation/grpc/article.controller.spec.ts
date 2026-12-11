import { describe, expect, it, vi } from 'vitest';

import type { ArticleService } from '../../domain/article.service.js';

import {
  ArticleNotFoundError,
  InvalidArticleError,
} from '../../domain/article.errors.js';
import { ArticleController } from './article.controller.js';

function setup(service: Partial<ArticleService>) {
  return new ArticleController(service as ArticleService);
}

function grpcCode(error: unknown): unknown {
  return (error as { getError(): { code: number } }).getError().code;
}

describe('ArticleController', () => {
  it('lists only available articles unless asked otherwise', async () => {
    const findArticles = vi.fn().mockResolvedValue([]);
    const controller = setup({ findArticles });

    expect(await controller.getArticles()).toEqual({ articles: [] });
    await controller.getArticles({ onlyAvailable: false, category: 'BURGER' });
    expect(findArticles.mock.calls).toEqual([
      [{ onlyAvailable: true, category: undefined }],
      [{ onlyAvailable: false, category: 'BURGER' }],
    ]);
  });

  it('sends dates as ISO strings', async () => {
    const date = new Date('2026-01-01T00:00:00.000Z');
    const controller = setup({
      findById: vi
        .fn()
        .mockResolvedValue({ id: 'a1', createdAt: date, updatedAt: date }),
    });

    expect(await controller.findArticleById({ id: 'a1' })).toMatchObject({
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('turns business errors into gRPC status codes', async () => {
    const controller = setup({
      findById: vi.fn().mockRejectedValue(new ArticleNotFoundError('absent')),
      updateStock: vi.fn().mockRejectedValue(new InvalidArticleError('stock')),
    });

    const notFound = await controller
      .findArticleById({ id: 'x' })
      .catch((error: unknown) => error);
    const invalid = await controller
      .updateArticleStock({ id: 'x', stock: -1 })
      .catch((error: unknown) => error);

    expect(grpcCode(notFound)).toBe(5);
    expect(grpcCode(invalid)).toBe(3);
  });
});
