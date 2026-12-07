import type { GetArticlesResponse } from '@makido/contracts';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

import { ArticlesService } from '../domain/services/articles.service.js';
import { ArticlesController } from './articles.controller.js';

const getArticles = vi.fn();

describe('GET /articles', () => {
  let app: INestApplication;

  beforeEach(async () => {
    getArticles.mockReset();
    getArticles.mockResolvedValue({
      articles: [],
    } satisfies GetArticlesResponse);
    Reflect.defineMetadata(
      'design:paramtypes',
      [ArticlesService],
      ArticlesController,
    );
    const module = await Test.createTestingModule({
      controllers: [ArticlesController],
      providers: [{ provide: ArticlesService, useValue: { getArticles } }],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('defaults onlyAvailable to true', async () => {
    await request(app.getHttpServer())
      .get('/articles')
      .expect(200)
      .expect({ articles: [] });

    expect(getArticles).toHaveBeenCalledWith({
      onlyAvailable: true,
      category: undefined,
    });
  });

  it('parses the boolean and enum query parameters', async () => {
    await request(app.getHttpServer())
      .get('/articles?onlyAvailable=false&category=MENU')
      .expect(200);

    expect(getArticles).toHaveBeenCalledWith({
      onlyAvailable: false,
      category: 'MENU',
    });
  });

  it('rejects invalid boolean values', async () => {
    await request(app.getHttpServer())
      .get('/articles?onlyAvailable=yes')
      .expect(400);

    expect(getArticles).not.toHaveBeenCalled();
  });

  it('rejects categories outside the enum', async () => {
    await request(app.getHttpServer())
      .get('/articles?category=INVALID')
      .expect(400);

    expect(getArticles).not.toHaveBeenCalled();
  });
});
