import type {
  Article,
  PricedLine,
  SelectedCustomization,
} from './article.js';

/**
 * Prices a line already validated by ArticleService, in cents. Only the
 * included selections are free, every other one pays its option
 */
export function priceLine(
  article: Article,
  quantity: number,
  customizations: SelectedCustomization[],
): PricedLine {
  let unitPrice = cents(article.price);
  for (const { includedQuantity, option, quantity: count } of customizations) {
    unitPrice += (count - includedQuantity) * cents(option.additionalPrice);
  }

  return {
    articleId: article.id,
    name: article.name,
    quantity,
    unitPrice,
    ingredients: article.ingredients,
    customizations: customizations.map((customization) => ({
      groupName: customization.groupName,
      optionName: customization.option.name,
      quantity: customization.quantity,
      includedQuantity: customization.includedQuantity,
    })),
  };
}

/** The command total, in cents. Throws beyond the safe integers */
export function commandTotal(lines: PricedLine[]): number {
  let total = 0;
  for (const { quantity, unitPrice } of lines) total += unitPrice * quantity;
  if (!Number.isSafeInteger(total)) {
    throw new RangeError('The command amount is too high.');
  }

  return total;
}

/** Euros to cents: the catalogue prices have two decimals at most */
function cents(price: number): number {
  return Math.round(price * 100);
}
