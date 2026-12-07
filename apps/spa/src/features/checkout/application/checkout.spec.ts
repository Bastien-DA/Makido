import { describe, expect, it, vi } from 'vitest';

import type { BrowserStorage } from '@/core/storage/browser-storage';

import { addToCart, type Cart, EMPTY_CART } from '@/features/cart/domain/cart';
import { mockArticles } from '@/features/catalog/infrastructure/mock/articles.mock';

import type { OrderDraft } from '../domain/order';

import { type Command, createCheckout } from './checkout';

function memoryStore(): BrowserStorage<Command> {
  let value: Command | null = null;

  return {
    clear: () => {
      value = null;
    },
    load: () => value,
    save: (next) => {
      value = next;
    },
  };
}

function setup() {
  let ids = 0;
  const create = vi.fn((draft: OrderDraft) =>
    Promise.resolve({ reference: '000000042', totalCents: draft.totalCents }),
  );
  const pay = vi.fn(() => Promise.resolve({ redirectUrl: null }));
  const command = memoryStore();
  const checkout = createCheckout({
    generateOrderKey: () => {
      ids += 1;

      return `key-${ids}`;
    },
    orders: { create, subscribe: vi.fn() },
    payments: { create: pay },
    command,
  });

  return { checkout, create, pay, command };
}

const cart: Cart = {
  ...addToCart(EMPTY_CART, mockArticles[0]),
  serviceMode: 'EAT_IN',
};

describe('checkout', () => {
  it('creates the order, then its payment', async () => {
    const { checkout, create, pay, command } = setup();
    await checkout(cart, 'CARD');

    const order = { reference: '000000042', totalCents: 1390 };
    expect(create).toHaveBeenCalledWith({
      idempotencyKey: 'key-1',
      items: [{ articleId: 'sakura-burger', customizations: [], quantity: 1 }],
      serviceMode: 'EAT_IN',
      totalCents: 1390,
    });
    expect(pay).toHaveBeenCalledWith(order, 'CARD');
    expect(command.load()?.order).toEqual(order);
  });

  it('keeps the key on a retry and changes it with the cart', async () => {
    const { checkout, create, pay } = setup();
    pay.mockRejectedValueOnce(new Error('refused'));

    await expect(checkout(cart, 'CARD')).rejects.toThrow('refused');
    await checkout(cart, 'CARD');
    await checkout({ ...cart, serviceMode: 'TAKE_AWAY' }, 'CARD');

    expect(create.mock.calls.map(([draft]) => draft.idempotencyKey)).toEqual([
      'key-1',
      'key-1',
      'key-2',
    ]);
  });

  it('refuses an incomplete cart', async () => {
    const { checkout, create } = setup();

    await expect(checkout(EMPTY_CART, 'CARD')).rejects.toThrow('incomplète');
    expect(create).not.toHaveBeenCalled();
  });
});
