import type { Article, CustomizationGroup, OptionReference } from './article';

export interface Selection extends OptionReference {
  quantity: number;
}

/** A selection with the part of its quantity covered by the article price */
export interface PricedSelection extends Selection {
  includedQuantity: number;
}

function isSame(a: OptionReference, b: OptionReference): boolean {
  return a.groupId === b.groupId && a.optionId === b.optionId;
}

function findOption(article: Article, reference: OptionReference) {
  return article.customizations
    .find((group) => group.id === reference.groupId)
    ?.options.find((option) => option.id === reference.optionId);
}

export function quantityOf(
  selections: Selection[],
  reference: OptionReference,
): number {
  return (
    selections.find((selection) => isSame(selection, reference))?.quantity ?? 0
  );
}

export function countInGroup(selections: Selection[], groupId: string): number {
  let total = 0;
  for (const selection of selections) {
    if (selection.groupId === groupId) {
      total += selection.quantity;
    }
  }

  return total;
}

/** A mandatory group with a single option leaves nothing to choose: preselect it */
export function defaultSelections(article: Article): Selection[] {
  return article.customizations
    .filter((group) => group.minSelections > 0 && group.options.length === 1)
    .map((group) => ({
      groupId: group.id,
      optionId: group.options[0].id,
      quantity: group.minSelections,
    }));
}

/** Incompatibilities may be declared on one side only: both are checked */
export function isIncompatible(
  article: Article,
  selections: Selection[],
  reference: OptionReference,
): boolean {
  const excluded = findOption(article, reference)?.incompatibleWith ?? [];

  return selections.some((selection) => {
    const excludedBack = findOption(article, selection)?.incompatibleWith ?? [];

    return (
      excluded.some((item) => isSame(item, selection)) ||
      excludedBack.some((item) => isSame(item, reference))
    );
  });
}

/**
 * Sets the quantity of an option. In a group limited to one selection, the new
 * choice replaces the previous one; elsewhere a quantity over the limit of the
 * group is ignored.
 */
export function selectOption(
  group: CustomizationGroup,
  selections: Selection[],
  optionId: string,
  quantity: number,
): Selection[] {
  const reference = { groupId: group.id, optionId };
  const others = selections.filter((selection) =>
    group.maxSelections === 1
      ? selection.groupId !== group.id
      : !isSame(selection, reference),
  );
  if (quantity <= 0) {
    return others;
  }
  if (countInGroup(others, group.id) + quantity > group.maxSelections) {
    return selections;
  }

  return [...others, { ...reference, quantity }];
}

export function findIncompleteGroup(
  article: Article,
  selections: Selection[],
): CustomizationGroup | null {
  return (
    article.customizations.find(
      (group) => countInGroup(selections, group.id) < group.minSelections,
    ) ?? null
  );
}

/**
 * Spreads the included selections of each group, starting with the most
 * expensive options so the customer always pays the lowest price.
 */
export function priceSelections(
  article: Article,
  selections: Selection[],
): PricedSelection[] {
  const priced: PricedSelection[] = [];
  for (const group of article.customizations) {
    let included = group.includedSelections;
    const options = group.options.toSorted(
      (a, b) => b.additionalPriceCents - a.additionalPriceCents,
    );
    for (const option of options) {
      const reference = { groupId: group.id, optionId: option.id };
      const quantity = quantityOf(selections, reference);
      if (quantity > 0) {
        const includedQuantity = Math.min(included, quantity);
        included -= includedQuantity;
        priced.push({ ...reference, includedQuantity, quantity });
      }
    }
  }

  return priced;
}

export function unitPriceCents(
  article: Article,
  selections: Selection[],
): number {
  let total = article.priceCents;
  for (const selection of priceSelections(article, selections)) {
    const price = findOption(article, selection)?.additionalPriceCents ?? 0;
    total += (selection.quantity - selection.includedQuantity) * price;
  }

  return total;
}

export function describeSelections(
  article: Article,
  selections: Selection[],
): string {
  return priceSelections(article, selections)
    .map((selection) => {
      const name = findOption(article, selection)?.name ?? '';

      return selection.quantity > 1 ? `${name} x${selection.quantity}` : name;
    })
    .join(', ');
}
