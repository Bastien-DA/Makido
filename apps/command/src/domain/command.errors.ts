// Business errors: they say what went wrong, not how to answer it.
// The controllers turn them into gRPC status codes

/** The request itself is wrong (no line, bad quantity, unknown option…) */
export class InvalidCommandError extends Error {
  override name = 'InvalidCommandError';
}

/** The article service does not know a requested article */
export class ArticleNotFoundError extends Error {
  override name = 'ArticleNotFoundError';
}

/** The command no longer matches the catalogue: price, stock… */
export class CatalogMismatchError extends Error {
  override name = 'CatalogMismatchError';
}

/** The idempotency key was already used for another command */
export class IdempotencyConflictError extends Error {
  override name = 'IdempotencyConflictError';
}

export class CommandNotFoundError extends Error {
  override name = 'CommandNotFoundError';

  constructor(reference: string) {
    super(`Command "${reference}" not found`);
  }
}

/** The article or ticket service failed or could not be reached */
export class ServiceUnavailableError extends Error {
  override name = 'ServiceUnavailableError';
}
