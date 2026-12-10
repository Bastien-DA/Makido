import {
  ARTICLE_SERVICE,
  type ArticleServiceClient,
  type GetArticlesRequest,
  type GetArticlesResponse,
} from '@makido/contracts';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class ArticlesService implements OnModuleInit {
  private articleService!: ArticleServiceClient;

  constructor(
    @Inject('ARTICLE_SERVICE') private readonly grpcClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.articleService =
      this.grpcClient.getService<ArticleServiceClient>(ARTICLE_SERVICE);
  }

  getArticles(request: GetArticlesRequest): Promise<GetArticlesResponse> {
    return firstValueFrom(this.articleService.getArticles(request));
  }

  getArticleById(id: string): Promise<GetArticlesResponse> {
    return firstValueFrom(this.grpcCommandService.getArticles({}));
  }
}
