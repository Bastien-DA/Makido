import {
  Article,
  type ArticleAvailability,
  ARTICLE_SERVICE,
  type ArticleServiceClient,
  type GetArticlesRequest,
  type GetArticlesResponse,
} from '@makido/contracts';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable, Subject } from 'rxjs';

@Injectable()
export class ArticlesService implements OnModuleInit {
  private grpcArticleService!: ArticleServiceClient;
  private readonly availability$ = new Subject<ArticleAvailability>();

  constructor(
    @Inject('ARTICLE_SERVICE') private readonly grpcClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.grpcArticleService =
      this.grpcClient.getService<ArticleServiceClient>(ARTICLE_SERVICE);
  }

  getArticles(request: GetArticlesRequest): Promise<GetArticlesResponse> {
    return firstValueFrom(this.grpcArticleService.getArticles(request));
  }

  getAvailability(): Observable<ArticleAvailability> {
    return this.availability$.asObservable();
  }

  availabilityChanged(availability: ArticleAvailability): void {
    this.availability$.next(availability);
  }

  getArticleById(id: string): Promise<Article> {
    return firstValueFrom(this.grpcArticleService.findArticleById({ id: id }));
  }
}
