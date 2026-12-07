import type { Article } from '@/features/catalog/domain/article';

import {
  priceSelections,
  type Selection,
  unitPriceCents,
} from '@/features/catalog/domain/customization';

export type ServiceMode = 'EAT_IN' | 'TAKE_AWAY';

export interface CartLine {
  /** Same article and same customizations: same line */
  id: string;
  article: Article;
  quantity: number;
  selections: Selection[];
}

export interface Cart {
  lines: CartLine[];
  serviceMode: null | ServiceMode;
}

export const EMPTY_CART: Cart = { lines: [], serviceMode: null };

/** Priced selections come in a stable order, whatever the order of the taps */
function lineId(article: Article, selections: Selection[]): string {
  return JSON.stringify([article.id, priceSelections(article, selections)]);
}

export function addToCart(
  cart: Cart,
  article: Article,
  selections: Selection[] = [],
): Cart {
  const id = lineId(article, selections);
  const existing = cart.lines.find((line) => line.id === id);
  if (existing) {
    return setLineQuantity(cart, id, existing.quantity + 1);
  }

  return {
    ...cart,
    lines: [...cart.lines, { article, id, quantity: 1, selections }],
  };
}

/** A line whose quantity falls to zero leaves the cart */
export function setLineQuantity(
  cart: Cart,
  id: string,
  quantity: number,
): Cart {
  return {
    ...cart,
    lines: cart.lines
      .map((line) => (line.id === id ? { ...line, quantity } : line))
      .filter((line) => line.quantity > 0),
  };
}

export function lineTotalCents(line: CartLine): number {
  return unitPriceCents(line.article, line.selections) * line.quantity;
}

export function cartTotalCents(cart: Cart): number {
  return cart.lines.reduce((total, line) => total + lineTotalCents(line), 0);
}

export function countArticles(cart: Cart): number {
  return cart.lines.reduce((total, line) => total + line.quantity, 0);
}
