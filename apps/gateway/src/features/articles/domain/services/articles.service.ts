import {
  COMMAND_SERVICE,
  type CommandServiceClient,
  type GetArticlesRequest,
  type GetArticlesResponse,
} from '@makido/contracts';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class ArticlesService implements OnModuleInit {
  private grpcCommandService!: CommandServiceClient;

  constructor(
    @Inject('COMMAND_SERVICE') private readonly grpcClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.grpcCommandService =
      this.grpcClient.getService<CommandServiceClient>(COMMAND_SERVICE);
  }

  getArticles(request: GetArticlesRequest): Promise<GetArticlesResponse> {
    return firstValueFrom(this.grpcCommandService.getArticles(request));
  }

  getArticleById(id: string): Promise<GetArticlesResponse> {
    return firstValueFrom(this.grpcCommandService.getArticles({}));
  }
}
