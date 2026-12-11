import type { Observable } from 'rxjs';

export const ARTICLE_SERVICE = 'ArticleService';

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
  stock: number;
  /** Units held by unpaid commands: stock - reserved can still be requested */
  reserved: number;
  allergens: null | string[];
  ingredients: string[];
  customizations: ArticleCustomizationGroup[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateArticleRequest {
  name: string;
  price: number;
  category?: ArticleCategory;
  description?: string;
  imageUrl?: string;
  stock?: number;
  allergens: string[];
  customizations: ArticleCustomizationGroup[];
  ingredients: string[];
}

export interface FindArticleByIdRequest {
  id: string;
}

export interface GetArticlesRequest {
  onlyAvailable?: boolean;
  category?: ArticleCategory;
}

export interface GetArticlesResponse {
  articles: Article[];
}

export interface UpdateArticleStockRequest {
  id: string;
  stock: number;
}

export interface RemoveArticleRequest {
  id: string;
}

export interface RemoveArticleResponse {
  deleted: boolean;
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

export interface ValidateCommandRequest {
  items: RequestedLine[];
  /** uint64 in cents, as a string (longs: String) */
  totalCents: string;
}

export interface InvalidStockItem {
  articleId: string;
  requestedQuantity: number;
  availableStock: number;
}

export interface PricedCustomization {
  groupName: string;
  optionName: string;
  quantity: number;
  includedQuantity: number;
}

export interface PricedLine {
  articleId: string;
  name: string;
  quantity: number;
  /** In cents, paid customizations included */
  unitPrice: number;
  ingredients: string[];
  customizations: PricedCustomization[];
}

export interface ValidateCommandResponse {
  valid: boolean;
  invalidItems: InvalidStockItem[];
  /** The catalogue total, uint64 in cents as a string */
  totalCents: string;
  items: PricedLine[];
}

export interface StockQuantity {
  articleId: string;
  quantity: number;
}

export interface ReserveStockRequest {
  /** The idempotency key of the command */
  commandKey: string;
  items: StockQuantity[];
}

export interface StockReservationRequest {
  commandKey: string;
}

export type StockReservationResponse = Record<string, never>;

export interface ArticleServiceClient {
  createArticle(request: CreateArticleRequest): Observable<Article>;
  findArticleById(request: FindArticleByIdRequest): Observable<Article>;
  getArticles(request: GetArticlesRequest): Observable<GetArticlesResponse>;
  updateArticleStock(request: UpdateArticleStockRequest): Observable<Article>;
  removeArticle(
    request: RemoveArticleRequest,
  ): Observable<RemoveArticleResponse>;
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
