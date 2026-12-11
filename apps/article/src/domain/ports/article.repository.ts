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
   * Takes the stock and records the reservation, in one transaction. When the
   * key already holds stock, only pushes back its expiry (a new payment page
   * was opened); does nothing once paid. Throws ArticleNotFoundError or
   * OutOfStockError, nothing taken then
   */
  abstract reserve(reservation: NewReservation): Promise<void>;

  /** Gives a held reservation back. Does nothing otherwise. Returns the ids of the articles given back */
  abstract release(commandKey: string): Promise<string[]>;

  /** Throws ReservationNotFoundError or ReservationExpiredError. Returns the ids of the articles taken */
  abstract confirm(commandKey: string): Promise<string[]>;

  /** The keys of the reservations still held after their expiry */
  abstract findExpired(now: Date): Promise<string[]>;
}
