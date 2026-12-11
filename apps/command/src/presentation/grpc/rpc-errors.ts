import { status } from '@grpc/grpc-js';
import { rpcError } from '@makido/contracts/grpc';

import {
  ArticleNotFoundError,
  CatalogMismatchError,
  CommandNotFoundError,
  CommandStatusError,
  IdempotencyConflictError,
  InvalidCommandError,
  OutOfStockError,
  ServiceUnavailableError,
} from '../../domain/command.errors.js';

/** Business errors to gRPC status codes, the gateway turns them into HTTP */
export function toRpcError(error: unknown): unknown {
  if (error instanceof InvalidCommandError) {
    return rpcError(status.INVALID_ARGUMENT, error.message);
  }
  if (
    error instanceof ArticleNotFoundError ||
    error instanceof CommandNotFoundError
  ) {
    return rpcError(status.NOT_FOUND, error.message);
  }
  if (
    error instanceof CatalogMismatchError ||
    error instanceof CommandStatusError
  ) {
    return rpcError(status.FAILED_PRECONDITION, error.message);
  }
  if (error instanceof OutOfStockError) {
    return rpcError(status.RESOURCE_EXHAUSTED, error.message);
  }
  if (error instanceof IdempotencyConflictError) {
    return rpcError(status.ALREADY_EXISTS, error.message);
  }
  if (error instanceof ServiceUnavailableError) {
    return rpcError(status.UNAVAILABLE, error.message);
  }

  return error;
}
