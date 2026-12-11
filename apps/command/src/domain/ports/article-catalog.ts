import type { CommandLine, RequestedLine } from '../command.js';

/** An article requested beyond its stock, quantities summed over every line */
export interface StockShortage {
  articleId: string;
  requestedQuantity: number;
  availableStock: number;
}

export interface StockQuantity {
  articleId: string;
  quantity: number;
}

/** The answer of the catalogue: the lines priced, ready to be frozen */
export interface CatalogValidation {
  /** Every article in stock. The total is compared by the command service */
  valid: boolean;
  invalidItems: StockShortage[];
  /** The catalogue total, in cents */
  totalCents: string;
  items: CommandLine[];
}

/**
 * The article service: the catalogue, its options, prices and stock do not
 * belong to the commands
 */
export abstract class ArticleCatalog {
  /**
   * Throws ArticleNotFoundError, InvalidCommandError (options), or
   * ServiceUnavailableError
   */
  abstract validateCommand(
    items: RequestedLine[],
    totalCents: string,
  ): Promise<CatalogValidation>;

  /**
   * Holds the stock of the command, by its idempotency key, all or nothing: the
   * same key twice reserves once. Nothing leaves the shelf yet; not paid in
   * time, the stock is no longer held.
   * Throws CatalogMismatchError when an article lacks stock
   */
  abstract reserveStock(
    commandKey: string,
    items: StockQuantity[],
  ): Promise<void>;

  /** The command could not be saved: its stock is no longer held */
  abstract releaseStock(commandKey: string): Promise<void>;

  /**
   * The command is paid: the held stock leaves the shelf. `false` when there is no
   * reservation left to confirm (expired, or a command older than them)
   */
  abstract confirmStock(commandKey: string): Promise<boolean>;
}
