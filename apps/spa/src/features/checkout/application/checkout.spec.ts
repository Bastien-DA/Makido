import { describe, expect, it, vi } from 'vitest';

import type { BrowserStorage } from '@/core/storage/browser-storage';

import { addToCart, type Cart, EMPTY_CART } from '@/features/cart/domain/cart';
import { mockArticles } from '@/features/catalog/infrastructure/mock/articles.mock';

import type { CommandDraft } from '../domain/command';

import { type CheckoutSession, createCheckout } from './checkout';

function memoryStore(): BrowserStorage<CheckoutSession> {
  let value: CheckoutSession | null = null;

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
  const create = vi.fn((draft: CommandDraft) =>
    Promise.resolve({
      reference: '2026-01-15-000000042',
      shortReference: '000000042',
      totalCents: draft.totalCents,
    }),
  );
  const pay = vi.fn(() => Promise.resolve({ redirectUrl: null }));
  const session = memoryStore();
  const checkout = createCheckout({
    generateCommandKey: () => {
      ids += 1;

      return `key-${ids}`;
    },
    commands: { create, subscribe: vi.fn() },
    payments: { cancel: vi.fn(), create: pay },
    session,
  });

  return { checkout, create, pay, session };
}

const cart: Cart = {
  ...addToCart(EMPTY_CART, mockArticles[0]),
  serviceMode: 'EAT_IN',
};

describe('checkout', () => {
  it('creates the command, then its payment', async () => {
    const { checkout, create, pay, session } = setup();
    await checkout(cart, 'CARD');

    const command = {
      reference: '2026-01-15-000000042',
      shortReference: '000000042',
      totalCents: 1390,
    };
    expect(create).toHaveBeenCalledWith({
      idempotencyKey: 'key-1',
      items: [{ articleId: 'sakura-burger', customizations: [], quantity: 1 }],
      serviceMode: 'EAT_IN',
      totalCents: 1390,
    });
    expect(pay).toHaveBeenCalledWith(command, 'CARD');
    expect(session.load()?.command).toEqual(command);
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
