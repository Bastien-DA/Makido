export class InvalidArticleError extends Error {
  override name = 'InvalidArticleError';
}

/** An article has fewer units than asked: nothing was taken */
export class OutOfStockError extends Error {
  override name = 'OutOfStockError';

  constructor(id: string) {
    super(`Article with ID "${id}" is out of stock`);
  }
}

export class ReservationNotFoundError extends Error {
  override name = 'ReservationNotFoundError';

  constructor(commandKey: string) {
    super(`No stock reservation for command "${commandKey}"`);
  }
}

/** Not paid in time: the stock went back to the catalogue */
export class ReservationExpiredError extends Error {
  override name = 'ReservationExpiredError';

  constructor(commandKey: string) {
    super(`The stock reservation of command "${commandKey}" was released`);
  }
}

export class ArticleNotFoundError extends Error {
  override name = 'ArticleNotFoundError';

  constructor(id: string) {
    super(`Article with ID "${id}" not found`);
  }
}
