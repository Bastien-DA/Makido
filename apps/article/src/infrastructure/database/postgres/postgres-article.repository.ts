import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  type EntityManager,
  type FindOptionsWhere,
  LessThan,
  Raw,
  Repository,
} from 'typeorm';

import type {
  Article,
  ArticleFilter,
  NewArticle,
  NewReservation,
} from '../../../domain/article.js';

import {
  ArticleNotFoundError,
  OutOfStockError,
  ReservationExpiredError,
  ReservationNotFoundError,
} from '../../../domain/article.errors.js';
import { ArticleRepository } from '../../../domain/ports/article.repository.js';
import { ArticleEntity } from './article.entity.js';
import { StockReservationEntity } from './stock-reservation.entity.js';

@Injectable()
export class PostgresArticleRepository extends ArticleRepository {
  constructor(
    @InjectRepository(ArticleEntity)
    private readonly articles: Repository<ArticleEntity>,
  ) {
    super();
  }

  async create(data: NewArticle): Promise<Article> {
    return toArticle(await this.articles.save(this.articles.create(data)));
  }

  async findById(id: string): Promise<Article> {
    const entity = await this.articles.findOneBy({ id });
    if (!entity) throw new ArticleNotFoundError(id);

    return toArticle(entity);
  }

  async list({ onlyAvailable, category }: ArticleFilter): Promise<Article[]> {
    const where: FindOptionsWhere<ArticleEntity> = {};
    // Available: units left once the unpaid commands are served
    if (onlyAvailable) where.stock = Raw((stock) => `${stock} > reserved`);
    if (category !== undefined) where.category = category;

    // Enum command (burgers first), the business one, then by name
    const entities = await this.articles.find({
      order: { category: 'ASC', name: 'ASC' },
      where,
    });

    return entities.map((entity) => toArticle(entity));
  }

  async updateStock(id: string, stock: number): Promise<Article> {
    const { affected } = await this.articles.update({ id }, { stock });
    if (!affected) throw new ArticleNotFoundError(id);

    return this.findById(id);
  }

  async reserve({
    expiresAt,
    commandKey,
    quantities,
  }: NewReservation): Promise<void> {
    await this.articles.manager.transaction(async (manager) => {
      const reservation = await lockReservation(manager, commandKey, expiresAt);
      // Already held: a retry holds nothing more, as long as its new payment page
      if (reservation.status === 'RESERVED') {
        await manager.update(
          StockReservationEntity,
          { commandKey },
          { expiresAt },
        );
      }
      if (reservation.status !== 'RELEASED') return;

      for (const [id, quantity] of quantities) {
        await holdStock(manager, id, quantity);
      }
      await manager.update(
        StockReservationEntity,
        { commandKey },
        {
          expiresAt,
          items: Object.fromEntries(quantities),
          status: 'RESERVED',
        },
      );
    });
  }

  async release(commandKey: string): Promise<string[]> {
    return this.articles.manager.transaction(async (manager) => {
      const reservation = await manager.findOne(StockReservationEntity, {
        lock: { mode: 'pessimistic_write' },
        where: { commandKey },
      });
      if (reservation?.status !== 'RESERVED') return [];

      for (const [id, quantity] of Object.entries(reservation.items)) {
        await manager.decrement(ArticleEntity, { id }, 'reserved', quantity);
      }
      await manager.update(
        StockReservationEntity,
        { commandKey },
        { status: 'RELEASED' },
      );

      return Object.keys(reservation.items);
    });
  }

  async confirm(commandKey: string): Promise<string[]> {
    return this.articles.manager.transaction(async (manager) => {
      const reservation = await manager.findOne(StockReservationEntity, {
        lock: { mode: 'pessimistic_write' },
        where: { commandKey },
      });
      if (!reservation) throw new ReservationNotFoundError(commandKey);
      if (reservation.status === 'RELEASED') {
        throw new ReservationExpiredError(commandKey);
      }
      if (reservation.status === 'CONFIRMED') return [];

      // Paid: the held units leave the shelf for real
      for (const [id, quantity] of Object.entries(reservation.items)) {
        await manager
          .createQueryBuilder()
          .update(ArticleEntity)
          .set({
            // An admin may have lowered the stock meanwhile: never below 0
            reserved: () => 'reserved - :quantity',
            stock: () => 'GREATEST(stock - :quantity, 0)',
          })
          .where('id = :id', { id, quantity })
          .execute();
      }
      await manager.update(
        StockReservationEntity,
        { commandKey },
        { status: 'CONFIRMED' },
      );

      return Object.keys(reservation.items);
    });
  }

  async findExpired(now: Date): Promise<string[]> {
    const expired = await this.articles.manager.findBy(StockReservationEntity, {
      expiresAt: LessThan(now),
      status: 'RESERVED',
    });

    return expired.map(({ commandKey }) => commandKey);
  }

  async remove(id: string): Promise<void> {
    const { affected } = await this.articles.delete({ id });
    if (!affected) throw new ArticleNotFoundError(id);
  }
}

/**
 * The row of the key, locked until the end of the transaction. Created
 * RELEASED when missing, so two calls with the same key wait for each other
 */
async function lockReservation(
  manager: EntityManager,
  commandKey: string,
  expiresAt: Date,
): Promise<StockReservationEntity> {
  await manager
    .createQueryBuilder()
    .insert()
    .into(StockReservationEntity)
    .values({ expiresAt, items: {}, commandKey, status: 'RELEASED' })
    .orIgnore()
    .execute();

  return manager.findOneOrFail(StockReservationEntity, {
    lock: { mode: 'pessimistic_write' },
    where: { commandKey },
  });
}

/** Atomic: two kiosks cannot both hold the last unit */
async function holdStock(
  manager: EntityManager,
  id: string,
  quantity: number,
): Promise<void> {
  const { affected } = await manager
    .createQueryBuilder()
    .update(ArticleEntity)
    .set({ reserved: () => 'reserved + :quantity' })
    .where('id = :id AND stock - reserved >= :quantity', { id, quantity })
    .execute();
  if (affected) return;
  const exists = await manager.existsBy(ArticleEntity, { id });
  throw exists ? new OutOfStockError(id) : new ArticleNotFoundError(id);
}

function toArticle(entity: ArticleEntity): Article {
  return {
    id: entity.id,
    name: entity.name,
    description: entity.description,
    category: entity.category,
    price: entity.price,
    imageUrl: entity.imageUrl,
    stock: entity.stock,
    reserved: entity.reserved,
    allergens: entity.allergens,
    ingredients: entity.ingredients,
    customizations: entity.customizations,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
