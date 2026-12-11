import { status } from '@grpc/grpc-js';
import {
  type ArticleAvailabilityChangedRequest,
  type ArticleAvailabilityChangedResponse,
  GATEWAY_SERVICE,
} from '@makido/contracts';
import { rpcError } from '@makido/contracts/grpc';
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';

import { ArticlesService } from '../domain/services/articles.service.js';

/** Called by the article service over gRPC */
@Controller()
export class ArticleEventsController {
  constructor(private readonly articlesService: ArticlesService) {}

  @GrpcMethod(GATEWAY_SERVICE, 'ArticleAvailabilityChanged')
  articleAvailabilityChanged({
    articles,
  }: ArticleAvailabilityChangedRequest): ArticleAvailabilityChangedResponse {
    if (!articles.every(({ articleId }) => articleId)) {
      throw rpcError(status.INVALID_ARGUMENT, 'Invalid article availability.');
    }
    for (const availability of articles) {
      this.articlesService.availabilityChanged(availability);
    }

    return {};
  }
}
