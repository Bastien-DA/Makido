import { describe, expect, it } from 'vitest';

import { mockArticles } from '@/features/catalog/infrastructure/mock/articles.mock';

import {
  addToCart,
  cartTotalCents,
  countArticles,
  EMPTY_CART,
  setLineQuantity,
  unavailableArticleIds,
} from './cart';

const [burger] = mockArticles;
const cheddar = { groupId: 'supplements', optionId: 'cheddar', quantity: 1 };
const bacon = { groupId: 'supplements', optionId: 'bacon', quantity: 1 };

describe('cart', () => {
  it('groups the same customizations, whatever their order', () => {
    let cart = addToCart(EMPTY_CART, burger, [cheddar, bacon]);
    cart = addToCart(cart, burger, [bacon, cheddar]);

    expect(cart.lines).toHaveLength(1);
    expect(countArticles(cart)).toBe(2);
    expect(cartTotalCents(cart)).toBe(2 * (1390 + 100));
  });

  it('separates different customizations', () => {
    let cart = addToCart(EMPTY_CART, burger);
    cart = addToCart(cart, burger, [bacon]);

    expect(cart.lines).toHaveLength(2);
    expect(cartTotalCents(cart)).toBe(1390 + 1440);
  });

  it('removes a line whose quantity falls to zero', () => {
    const cart = addToCart(EMPTY_CART, burger);

    expect(setLineQuantity(cart, cart.lines[0].id, 0).lines).toEqual([]);
  });
});

describe('unavailableArticleIds', () => {
  const [burger, other] = mockArticles;

  it('flags an article asked beyond its units left, summed over its lines', () => {
    const cart = setLineQuantity(
      addToCart(addToCart(EMPTY_CART, burger), other),
      JSON.stringify([burger.id, []]),
      2,
    );
    const left = new Map([
      [burger.id, 1],
      [other.id, 1],
    ]);

    expect(
      unavailableArticleIds(cart, (article) => left.get(article.id) ?? 0),
    ).toEqual(new Set([burger.id]));
  });

  it('accepts a cart within the units left', () => {
    const cart = addToCart(EMPTY_CART, burger);

    expect(unavailableArticleIds(cart, () => 1)).toEqual(new Set());
  });
});
