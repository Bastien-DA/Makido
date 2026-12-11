import { status } from '@grpc/grpc-js';
import {
  ARTICLE_SERVICE,
  type Article as ArticleDto,
  type CreateArticleRequest,
  type FindArticleByIdRequest,
  type GetArticlesRequest,
  type GetArticlesResponse,
  type RemoveArticleRequest,
  type RemoveArticleResponse,
  type ReserveStockRequest,
  type StockReservationRequest,
  type StockReservationResponse,
  type UpdateArticleStockRequest,
  type ValidateCommandRequest,
  type ValidateCommandResponse,
} from '@makido/contracts';
import { rpcError } from '@makido/contracts/grpc';
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

import type { Article } from '../../domain/article.js';

import {
  ArticleNotFoundError,
  InvalidArticleError,
  OutOfStockError,
  ReservationExpiredError,
  ReservationNotFoundError,
} from '../../domain/article.errors.js';
import { ArticleService } from '../../domain/article.service.js';

@Controller()
export class ArticleController {
  constructor(private readonly service: ArticleService) {}

  @GrpcMethod(ARTICLE_SERVICE, 'CreateArticle')
  async createArticle(request: CreateArticleRequest): Promise<ArticleDto> {
    try {
      return toDto(await this.service.createArticle(request));
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(ARTICLE_SERVICE, 'FindArticleById')
  async findArticleById(request: FindArticleByIdRequest): Promise<ArticleDto> {
    try {
      return toDto(await this.service.findById(request.id));
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(ARTICLE_SERVICE, 'GetArticles')
  async getArticles(
    request?: GetArticlesRequest,
  ): Promise<GetArticlesResponse> {
    try {
      // gRPC sends an unset enum as "": empty means "all categories"
      const category: string | undefined = request?.category;
      const articles = await this.service.findArticles({
        onlyAvailable: request?.onlyAvailable ?? true,
        category: category === '' ? undefined : category,
      });

      return { articles: articles.map((article) => toDto(article)) };
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(ARTICLE_SERVICE, 'UpdateArticleStock')
  async updateArticleStock(
    request: UpdateArticleStockRequest,
  ): Promise<ArticleDto> {
    try {
      return toDto(await this.service.updateStock(request.id, request.stock));
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(ARTICLE_SERVICE, 'RemoveArticle')
  async removeArticle(
    request: RemoveArticleRequest,
  ): Promise<RemoveArticleResponse> {
    try {
      await this.service.remove(request.id);

      return { deleted: true };
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(ARTICLE_SERVICE, 'ValidateCommand')
  async validateCommand(
    request: ValidateCommandRequest,
  ): Promise<ValidateCommandResponse> {
    try {
      return await this.service.validateCommand(request);
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(ARTICLE_SERVICE, 'ReserveStock')
  async reserveStock(
    request: ReserveStockRequest,
  ): Promise<StockReservationResponse> {
    try {
      await this.service.reserveStock(request.commandKey, request.items);

      return {};
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(ARTICLE_SERVICE, 'ReleaseStock')
  async releaseStock(
    request: StockReservationRequest,
  ): Promise<StockReservationResponse> {
    try {
      await this.service.releaseStock(request.commandKey);

      return {};
    } catch (error) {
      throw toRpcError(error);
    }
  }

  @GrpcMethod(ARTICLE_SERVICE, 'ConfirmStock')
  async confirmStock(
    request: StockReservationRequest,
  ): Promise<StockReservationResponse> {
    try {
      await this.service.confirmStock(request.commandKey);

      return {};
    } catch (error) {
      throw toRpcError(error);
    }
  }
}

function toDto(article: Article): ArticleDto {
  return {
    ...article,
    createdAt: article.createdAt.toISOString(),
    updatedAt: article.updatedAt.toISOString(),
  };
}

function toRpcError(error: unknown): unknown {
  if (error instanceof InvalidArticleError) {
    return rpcError(status.INVALID_ARGUMENT, error.message);
  }
  if (error instanceof OutOfStockError) {
    return rpcError(status.RESOURCE_EXHAUSTED, error.message);
  }
  if (error instanceof ReservationExpiredError) {
    return rpcError(status.FAILED_PRECONDITION, error.message);
  }
  if (
    error instanceof ArticleNotFoundError ||
    error instanceof ReservationNotFoundError
  ) {
    return rpcError(status.NOT_FOUND, error.message);
  }

  return error;
}
