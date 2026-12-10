import type {
  Article,
  ArticleFilter,
  NewArticle,
  NewReservation,
} from '../article.js';

export abstract class ArticleRepository {
  abstract create(data: NewArticle): Promise<Article>;

  /** Throws ArticleNotFoundError */
  abstract findById(id: string): Promise<Article>;

  abstract list(filter: ArticleFilter): Promise<Article[]>;

  /** Throws ArticleNotFoundError */
  abstract updateStock(id: string, stock: number): Promise<Article>;

  /** Throws ArticleNotFoundError */
  abstract remove(id: string): Promise<void>;

  /**
   * Takes the stock and records the reservation, in one transaction. Does
   * nothing when the key already holds stock. Throws ArticleNotFoundError or
   * OutOfStockError, nothing taken then
   */
  abstract reserve(reservation: NewReservation): Promise<void>;

  /** Gives a held reservation back. Does nothing otherwise */
  abstract release(commandKey: string): Promise<void>;

  /** Throws ReservationNotFoundError or ReservationExpiredError */
  abstract confirm(commandKey: string): Promise<void>;

  /** The keys of the reservations still held after their expiry */
  abstract findExpired(now: Date): Promise<string[]>;
}
