import type {
  ReserveStockRequest,
  StockReservationRequest,
  StockReservationResponse,
  ValidateCommandRequest,
  ValidateCommandResponse,
} from '@makido/contracts';
import type { ClientGrpc } from '@nestjs/microservices';

import { status } from '@grpc/grpc-js';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { firstValueFrom, type Observable, timeout } from 'rxjs';

import type { RequestedLine } from '../../../domain/command.js';

import {
  ArticleNotFoundError,
  CatalogMismatchError,
  InvalidCommandError,
  OutOfStockError,
  ServiceUnavailableError,
} from '../../../domain/command.errors.js';
import {
  ArticleCatalog,
  type CatalogValidation,
  type StockQuantity,
} from '../../../domain/ports/article-catalog.js';
import { ARTICLE_GRPC_CLIENT } from '../../grpc/grpc-clients.js';

interface ArticleGrpcService {
  validateCommand(
    request: ValidateCommandRequest,
  ): Observable<ValidateCommandResponse>;
  reserveStock(
    request: ReserveStockRequest,
  ): Observable<StockReservationResponse>;
  releaseStock(
    request: StockReservationRequest,
  ): Observable<StockReservationResponse>;
  confirmStock(
    request: StockReservationRequest,
  ): Observable<StockReservationResponse>;
}

const TIMEOUT_MS = 5000;

@Injectable()
export class GrpcArticleCatalog extends ArticleCatalog implements OnModuleInit {
  private articleService!: ArticleGrpcService;

  constructor(
    @Inject(ARTICLE_GRPC_CLIENT) private readonly client: ClientGrpc,
  ) {
    super();
  }

  onModuleInit(): void {
    this.articleService =
      this.client.getService<ArticleGrpcService>('ArticleService');
  }

  async validateCommand(
    items: RequestedLine[],
    totalCents: string,
  ): Promise<CatalogValidation> {
    try {
      return await firstValueFrom(
        this.articleService
          .validateCommand({ items, totalCents })
          .pipe(timeout(TIMEOUT_MS)),
      );
    } catch (error) {
      throw toDomainError(error);
    }
  }

  async reserveStock(
    commandKey: string,
    items: StockQuantity[],
  ): Promise<void> {
    await this.call(this.articleService.reserveStock({ items, commandKey }));
  }

  async releaseStock(commandKey: string): Promise<void> {
    await this.call(this.articleService.releaseStock({ commandKey }));
  }

  async confirmStock(commandKey: string): Promise<boolean> {
    try {
      await this.call(this.articleService.confirmStock({ commandKey }));

      return true;
    } catch (error) {
      // NOT_FOUND / FAILED_PRECONDITION: no reservation, or an expired one
      if (error instanceof ArticleNotFoundError) return false;
      if (error instanceof CatalogMismatchError) return false;
      throw error;
    }
  }

  private async call<T>(request: Observable<T>): Promise<T> {
    try {
      return await firstValueFrom(request.pipe(timeout(TIMEOUT_MS)));
    } catch (error) {
      throw toDomainError(error);
    }
  }
}

/** The article service explains itself in the details of its gRPC error */
function toDomainError(error: unknown): Error {
  const { code, details } = grpcFields(error);
  if (code === status.NOT_FOUND) return new ArticleNotFoundError(details);
  if (code === status.INVALID_ARGUMENT) return new InvalidCommandError(details);
  if (code === status.RESOURCE_EXHAUSTED) return new OutOfStockError(details);
  if (code === status.FAILED_PRECONDITION) {
    return new CatalogMismatchError(details);
  }

  return new ServiceUnavailableError(`Article service failed: ${details}`);
}

function grpcFields(error: unknown): { code?: number; details: string } {
  if (typeof error !== 'object' || error === null) {
    return { details: String(error) };
  }
  const code =
    'code' in error && typeof error.code === 'number' ? error.code : undefined;
  if ('details' in error && typeof error.details === 'string') {
    return { code, details: error.details };
  }

  return {
    code,
    details: error instanceof Error ? error.message : 'unknown error',
  };
}
