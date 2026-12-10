import type { Observable } from 'rxjs';

export const COMMAND_SERVICE = 'CommandService';

export enum ArticleCategoryEnum {
  BURGER = 'BURGER',
  DESSERT = 'DESSERT',
  DRINK = 'DRINK',
  MENU = 'MENU',
  SAUCE = 'SAUCE',
  SIDE = 'SIDE',
}

export type ArticleCategory = `${ArticleCategoryEnum}`;

export interface ArticleCustomizationOption {
  id: string;
  name: string;
  additionalPrice: number;
  incompatibleWith?: { groupId: string; optionId: string }[];
}

export interface ArticleCustomizationGroup {
  id: string;
  name: string;
  minSelections: number;
  maxSelections: number;
  includedSelections: number;
  options: ArticleCustomizationOption[];
}

export interface Article {
  id: string;
  name: string;
  description: null | string;
  category: ArticleCategory;
  price: number;
  imageUrl: null | string;
  isAvailable: boolean;
  allergens: null | string[];
  ingredients: string[];
  customizations: ArticleCustomizationGroup[];
  createdAt: string;
  updatedAt: string;
}

export interface GetArticlesRequest {
  onlyAvailable?: boolean;
  category?: ArticleCategory;
}

export interface GetArticlesResponse {
  articles: Article[];
}

export interface RequestedCustomization {
  groupId: string;
  optionId: string;
  quantity: number;
  includedQuantity: number;
}

export interface RequestedLine {
  articleId: string;
  quantity: number;
  customizations: RequestedCustomization[];
}

export interface FinalizeCommandRequest {
  idempotencyKey: string;
  items: RequestedLine[];
  totalCents: string;
}

export interface FinalizeCommandResponse {
  shortReference: string;
}

export interface TicketReadyRequest {
  orderId: string;
  ticketUrl: string;
}

export type TicketReadyResponse = Record<string, never>;

export interface FindArticleByIdRequest {
  id: string;
}

export interface UpdateArticleAvailabilityRequest {
  id: string;
  isAvailable: boolean;
}

export interface RemoveArticleResponse {
  deleted: boolean;
}

export interface CommandServiceClient {
  finalizeCommand(
    request: FinalizeCommandRequest,
  ): Observable<FinalizeCommandResponse>;
  ticketReady(request: TicketReadyRequest): Observable<TicketReadyResponse>;
  getArticles(request: GetArticlesRequest): Observable<GetArticlesResponse>;
  findArticleById(request: FindArticleByIdRequest): Observable<Article>;
  updateArticleAvailability(
    request: UpdateArticleAvailabilityRequest,
  ): Observable<Article>;
  removeArticle(
    request: FindArticleByIdRequest,
  ): Observable<RemoveArticleResponse>;
}
