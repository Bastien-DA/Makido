import { Injectable, Logger } from '@nestjs/common';

import { config } from '../config.js';
import { commandTotal, priceLine } from './article-pricing.js';
import { ArticleNotFoundError, InvalidArticleError } from './article.errors.js';
import {
  type Article,
  ARTICLE_CATEGORIES,
  type ArticleCategory,
  type ArticleFilter,
  type CommandToValidate,
  type CommandValidation,
  type CustomizationGroup,
  type CustomizationOption,
  type NewArticle,
  type RequestedCustomization,
  type RequestedLine,
  type SelectedCustomization,
  type StockRequest,
  type StockShortage,
} from './article.js';
import { ArticleRepository } from './ports/article.repository.js';
import { AvailabilityNotifier } from './ports/availability-notifier.js';

export interface CreateArticle {
  name: string;
  price: number;
  category?: string;
  description?: null | string;
  imageUrl?: null | string;
  stock?: number;
  allergens?: string[];
  ingredients?: string[];
  customizations?: unknown;
}

@Injectable()
export class ArticleService {
  private readonly logger = new Logger(ArticleService.name);

  constructor(
    private readonly articles: ArticleRepository,
    private readonly availability: AvailabilityNotifier,
  ) {}

  async createArticle(request: CreateArticle): Promise<Article> {
    return this.articles.create(validateCreateArticle(request));
  }

  async findById(id: string): Promise<Article> {
    const validId = validateId(id);

    return await this.articles.findById(validId);
  }

  async findArticles(filter: {
    onlyAvailable: boolean;
    category?: string;
  }): Promise<Article[]> {
    const cleanFilter: ArticleFilter = { onlyAvailable: filter.onlyAvailable };
    if (filter.category !== undefined) {
      cleanFilter.category = validateCategory(filter.category);
    }

    return this.articles.list(cleanFilter);
  }

  async updateStock(id: string, stock: number): Promise<Article> {
    const validId = validateId(id);

    const article = await this.articles.updateStock(
      validId,
      validateStock(stock),
    );
    void this.notifyAvailability([article.id]);

    return article;
  }

  async remove(id: string): Promise<void> {
    const validId = validateId(id);
    await this.articles.remove(validId);
    void this.notifyAvailability([validId]);
  }

  async validateCommand(
    request: CommandToValidate,
  ): Promise<CommandValidation> {
    const { items } = validateCommandToValidate(request);
    const articles = await this.findAll(items);

    const priced = items.map((line, index) =>
      priceLine(
        articles[index],
        line.quantity,
        validateSelection(articles[index], line),
      ),
    );
    const total = String(commandTotal(priced));
    const invalidItems = stockShortages(items, articles);

    return {
      invalidItems,
      items: priced,
      totalCents: total,
      valid: invalidItems.length === 0,
    };
  }

  /**
   * Holds the stock of a command until it is paid. An article on several lines
   * counts once; the same key twice reserves once
   */
  async reserveStock(commandKey: string, items: StockRequest[]): Promise<void> {
    const quantities = totalQuantities(validateStockRequests(items));
    await this.articles.reserve({
      expiresAt: new Date(Date.now() + config.reservationTtlMinutes * 60_000),
      commandKey: validateCommandKey(commandKey),
      quantities,
    });
    void this.notifyAvailability([...quantities.keys()]);
  }

  /** The command could not be saved: its stock is no longer held */
  async releaseStock(commandKey: string): Promise<void> {
    const ids = await this.articles.release(validateCommandKey(commandKey));
    void this.notifyAvailability(ids);
  }

  /** The command is paid: the held stock is taken off for real */
  async confirmStock(commandKey: string): Promise<void> {
    const ids = await this.articles.confirm(validateCommandKey(commandKey));
    void this.notifyAvailability(ids);
  }

  /** Stops holding the stock of the commands not paid in time. Returns how many */
  async releaseExpired(now = new Date()): Promise<number> {
    const keys = await this.articles.findExpired(now);
    // One by one: release locks the reservation and checks it is still held
    const released = new Set<string>();
    for (const key of keys) {
      for (const id of await this.articles.release(key)) released.add(id);
    }
    void this.notifyAvailability([...released]);

    return keys.length;
  }

  /** Read after the change: the kiosks get the units left, not a difference */
  private async notifyAvailability(ids: string[]): Promise<void> {
    try {
      const articles = await Promise.all(
        ids.map(async (articleId) => {
          try {
            const { reserved, stock } = await this.articles.findById(articleId);

            return { articleId, availableStock: Math.max(stock - reserved, 0) };
          } catch (error) {
            if (error instanceof ArticleNotFoundError) {
              return { articleId, availableStock: 0 };
            }
            throw error;
          }
        }),
      );
      await this.availability.changed(articles);
    } catch (error) {
      this.logger.warn(
        `Availability not computed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /** The article of every line, read once each. Throws ArticleNotFoundError */
  private findAll(lines: RequestedLine[]): Promise<Article[]> {
    const byId = new Map<string, Promise<Article>>();

    return Promise.all(
      lines.map(({ articleId }) => {
        const id = articleId.toLowerCase();
        const article = byId.get(id) ?? this.articles.findById(id);
        byId.set(id, article);

        return article;
      }),
    );
  }
}

const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const MAX_NAME_LENGTH = 120;
const DEFAULT_CATEGORY: ArticleCategory = 'BURGER';

function validateCreateArticle(request: CreateArticle): NewArticle {
  const ingredients = validateStrings(request.ingredients, 'ingredients');
  if (ingredients.length === 0) {
    throw new InvalidArticleError('Article ingredients are required.');
  }

  return {
    name: validateName(request.name),
    price: validatePrice(request.price),
    // gRPC sends an unset string as "": empty means "not given"
    category: isBlank(request.category)
      ? DEFAULT_CATEGORY
      : validateCategory(request.category),
    description: optionalText(request.description),
    imageUrl: optionalText(request.imageUrl),
    stock: validateStock(request.stock ?? 0),
    allergens: validateStrings(request.allergens, 'allergens'),
    ingredients,
    customizations: validateCustomizations(request.customizations ?? []),
  };
}

/** Article ids are UUIDs: the database refuses anything else */
function validateId(value: unknown): string {
  if (typeof value !== 'string' || !UUID.test(value)) {
    throw new InvalidArticleError('Invalid article id.');
  }

  return value;
}

const MAX_COMMAND_KEY_LENGTH = 200;

function validateCommandKey(value: unknown): string {
  if (!isNonEmptyString(value) || value.length > MAX_COMMAND_KEY_LENGTH) {
    throw new InvalidArticleError('Invalid command key.');
  }

  return value;
}

function validateStockRequests(items: StockRequest[]): StockRequest[] {
  if (!Array.isArray(items) || items.length === 0) {
    throw new InvalidArticleError('At least one line is required.');
  }
  for (const item of items) {
    if (!isRecord(item) || !isPositiveInteger(item.quantity)) {
      throw new InvalidArticleError('Invalid stock quantity.');
    }
    validateId(item.articleId);
  }

  return items;
}

/** By lowercase article id: the same article on several lines is summed */
function totalQuantities(items: StockRequest[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const { articleId, quantity } of items) {
    const id = articleId.toLowerCase();
    totals.set(id, (totals.get(id) ?? 0) + quantity);
  }

  return totals;
}

function validateCommandToValidate(
  request: CommandToValidate,
): CommandToValidate {
  if (
    !isRecord(request) ||
    !Array.isArray(request.items) ||
    request.items.length === 0
  ) {
    throw new InvalidArticleError('At least one line is required.');
  }
  for (const line of request.items) validateLine(line);

  return request;
}

function validateLine(line: RequestedLine): void {
  if (!isRecord(line) || !isPositiveInteger(line.quantity)) {
    throw new InvalidArticleError('Invalid command line.');
  }
  validateId(line.articleId);
  if (!Array.isArray(line.customizations)) {
    throw new InvalidArticleError('Invalid customizations.');
  }
  for (const customization of line.customizations) {
    validateRequestedCustomization(customization);
  }
}

function validateRequestedCustomization(
  customization: RequestedCustomization,
): void {
  if (
    !isRecord(customization) ||
    !isNonEmptyString(customization.groupId) ||
    !isNonEmptyString(customization.optionId)
  ) {
    throw new InvalidArticleError('Invalid customization.');
  }
  const { includedQuantity, quantity } = customization;
  if (
    !isPositiveInteger(quantity) ||
    !isNonNegativeInteger(includedQuantity) ||
    includedQuantity > quantity
  ) {
    throw new InvalidArticleError('Invalid customization quantity.');
  }
}

/**
 * Checks a line against its article: ingredients, no duplicate option, limits
 * of every group, known options. Returns the chosen options of the catalogue
 */
function validateSelection(
  article: Article,
  line: RequestedLine,
): SelectedCustomization[] {
  if (article.ingredients.length === 0) {
    throw new InvalidArticleError(
      `Article without ingredients: ${article.name}.`,
    );
  }
  const keys = line.customizations.map(
    ({ groupId, optionId }) => `${groupId}/${optionId}`,
  );
  if (new Set(keys).size !== keys.length) {
    throw new InvalidArticleError('Duplicate option.');
  }
  const selected = line.customizations.map((customization) =>
    findOption(article, customization),
  );
  for (const group of article.customizations) {
    validateGroupSelection(group, line.customizations);
  }

  return selected;
}

function findOption(
  article: Article,
  customization: RequestedCustomization,
): SelectedCustomization {
  const group = article.customizations.find(
    ({ id }) => id === customization.groupId,
  );
  const option = group?.options.find(({ id }) => id === customization.optionId);
  if (!group || !option) {
    throw new InvalidArticleError(
      `Unknown option "${customization.optionId}" for ${article.name}.`,
    );
  }

  return {
    groupName: group.name,
    includedQuantity: customization.includedQuantity,
    option,
    quantity: customization.quantity,
  };
}

/**
 * The quantities of a group stay within its limits, and the included part is
 * exactly what the article offers: nobody marks a paid extra as included
 */
function validateGroupSelection(
  group: CustomizationGroup,
  customizations: RequestedCustomization[],
): void {
  let total = 0;
  let included = 0;
  for (const customization of customizations) {
    if (customization.groupId !== group.id) continue;
    total += customization.quantity;
    included += customization.includedQuantity;
  }

  if (
    !Number.isSafeInteger(total) ||
    total < group.minSelections ||
    total > group.maxSelections ||
    included !== Math.min(total, group.includedSelections)
  ) {
    throw new InvalidArticleError(`Invalid selection for "${group.name}".`);
  }
}

/** The articles requested beyond their stock, quantities summed over every line */
function stockShortages(
  lines: RequestedLine[],
  articles: Article[],
): StockShortage[] {
  const byArticle = new Map<string, StockShortage>();
  for (const [index, { quantity }] of lines.entries()) {
    const { id, reserved, stock } = articles[index];
    const requested = (byArticle.get(id)?.requestedQuantity ?? 0) + quantity;
    byArticle.set(id, {
      articleId: id,
      availableStock: stock - reserved,
      requestedQuantity: requested,
    });
  }

  return [...byArticle.values()].filter(
    ({ availableStock, requestedQuantity }) =>
      requestedQuantity > availableStock,
  );
}

function validateName(value: unknown): string {
  const name = typeof value === 'string' ? value.trim() : '';
  if (name.length === 0 || name.length > MAX_NAME_LENGTH) {
    throw new InvalidArticleError('Article name is invalid.');
  }

  return name;
}

function validatePrice(value: unknown): number {
  if (!isNonNegativeNumber(value)) {
    throw new InvalidArticleError('Article price is invalid.');
  }

  return value;
}

function validateCategory(value: string): ArticleCategory {
  if (!(ARTICLE_CATEGORIES as readonly string[]).includes(value)) {
    throw new InvalidArticleError('Article category is invalid.');
  }

  return value as ArticleCategory;
}

function validateStock(value: unknown): number {
  if (!isNonNegativeInteger(value)) {
    throw new InvalidArticleError('Article stock must be a positive integer.');
  }

  return value;
}

function validateStrings(values: unknown, field: string): string[] {
  if (values === undefined) return [];
  if (!Array.isArray(values) || !values.every(isNonEmptyString)) {
    throw new InvalidArticleError(`Article ${field} are invalid.`);
  }

  return values.map((value) => value.trim());
}

/** Exported for the tests */
export function validateCustomizations(value: unknown): CustomizationGroup[] {
  if (!Array.isArray(value)) {
    throw new InvalidArticleError('Customizations must be a list.');
  }

  const ids = new Set<string>();

  return value.map((group: unknown, index) => {
    const valid = validateGroup(group, index);
    if (ids.has(valid.id)) {
      throw new InvalidArticleError(`Group ${index + 1} has a duplicate id.`);
    }
    ids.add(valid.id);

    return valid;
  });
}

function validateGroup(group: unknown, index: number): CustomizationGroup {
  if (!isRecord(group) || !isNonEmptyString(group.id)) {
    throw new InvalidArticleError(`Group ${index + 1} is invalid.`);
  }
  const { id, includedSelections, maxSelections, minSelections, name } = group;
  if (!isNonEmptyString(name)) {
    throw new InvalidArticleError(`Group ${index + 1} has no name.`);
  }
  if (
    !isNonNegativeInteger(minSelections) ||
    !isNonNegativeInteger(maxSelections) ||
    !isNonNegativeInteger(includedSelections) ||
    minSelections > maxSelections ||
    includedSelections > maxSelections
  ) {
    throw new InvalidArticleError(
      `The selection limits of group "${name}" are invalid.`,
    );
  }

  return {
    id,
    name,
    minSelections,
    maxSelections,
    includedSelections,
    options: validateOptions(group.options, name, maxSelections),
  };
}

function validateOptions(
  options: unknown,
  groupName: string,
  maxSelections: number,
): CustomizationOption[] {
  // A group the customer can pick from needs something to pick
  if (!Array.isArray(options) || (maxSelections > 0 && options.length === 0)) {
    throw new InvalidArticleError(
      `The options of group "${groupName}" are invalid.`,
    );
  }

  const ids = new Set<string>();

  return options.map((option: unknown, index) => {
    if (
      !isRecord(option) ||
      !isNonEmptyString(option.id) ||
      ids.has(option.id) ||
      !isNonEmptyString(option.name) ||
      !isNonNegativeNumber(option.additionalPrice)
    ) {
      throw new InvalidArticleError(
        `Option ${index + 1} of group "${groupName}" is invalid.`,
      );
    }
    ids.add(option.id);

    return {
      id: option.id,
      name: option.name,
      additionalPrice: option.additionalPrice,
    };
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

function isPositiveInteger(value: unknown): value is number {
  return isNonNegativeInteger(value) && value > 0;
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isBlank(
  value: null | string | undefined,
): value is '' | null | undefined {
  return ['', null, undefined].includes(value);
}

function optionalText(value: null | string | undefined): null | string {
  const text = value?.trim();

  return isBlank(text) ? null : text;
}
