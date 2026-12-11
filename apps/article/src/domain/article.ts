export const ARTICLE_CATEGORIES = [
  'BURGER',
  'MENU',
  'SIDE',
  'DRINK',
  'DESSERT',
  'SAUCE',
] as const;

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

export interface CustomizationOption {
  id: string;
  name: string;
  additionalPrice: number;
}

export interface CustomizationGroup {
  id: string;
  name: string;
  minSelections: number;
  maxSelections: number;
  /** How many selections of the group the base price already covers */
  includedSelections: number;
  options: CustomizationOption[];
}

export interface Article {
  id: string;
  name: string;
  description: null | string;
  category: ArticleCategory;
  /** In euros: 7.50 */
  price: number;
  imageUrl: null | string;
  /** Units on the shelf */
  stock: number;
  /** Units held by unpaid commands: stock - reserved can still be requested */
  reserved: number;
  allergens: string[];
  ingredients: string[];
  customizations: CustomizationGroup[];
  createdAt: Date;
  updatedAt: Date;
}

export type NewArticle = Omit<
  Article,
  'createdAt' | 'id' | 'reserved' | 'updatedAt'
>;

/** An option chosen on a requested line */
export interface RequestedCustomization {
  groupId: string;
  optionId: string;
  quantity: number;
  /** How many of them the base price covers */
  includedQuantity: number;
}

export interface RequestedLine {
  articleId: string;
  quantity: number;
  customizations: RequestedCustomization[];
}

/** A requested quantity of an article, to take off its stock */
export interface StockRequest {
  articleId: string;
  quantity: number;
}

export const RESERVATION_STATUSES = [
  'RESERVED',
  'CONFIRMED',
  'RELEASED',
] as const;

/**
 * RESERVED: the stock is held for the command. CONFIRMED: the command is paid.
 * RELEASED: given back, the command failed or was never paid in time
 */
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export interface NewReservation {
  /** The idempotency key of the command */
  commandKey: string;
  /** Article id → quantity, summed over the lines */
  quantities: Map<string, number>;
  expiresAt: Date;
}

export interface CommandToValidate {
  items: RequestedLine[];
}

/** A customization checked against the catalogue: its group and option are known */
export interface SelectedCustomization {
  groupName: string;
  option: CustomizationOption;
  quantity: number;
  includedQuantity: number;
}

/** A line priced from the catalogue, with its names: the command freezes it */
export interface PricedLine {
  articleId: string;
  name: string;
  quantity: number;
  /** In cents, paid customizations included */
  unitPrice: number;
  ingredients: string[];
  customizations: {
    groupName: string;
    optionName: string;
    quantity: number;
    includedQuantity: number;
  }[];
}

/** An article requested beyond its stock, quantities summed over every line */
export interface StockShortage {
  articleId: string;
  requestedQuantity: number;
  availableStock: number;
}

/** valid: every article is in stock and the catalogue total is the kiosk one */
export interface CommandValidation {
  valid: boolean;
  invalidItems: StockShortage[];
  /** The total computed from the catalogue, in cents */
  totalCents: string;
  items: PricedLine[];
}

export interface ArticleFilter {
  onlyAvailable: boolean;
  category?: ArticleCategory;
}
