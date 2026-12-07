import type { BrowserStorage } from '@/core/storage/browser-storage';

import { type Cart, cartTotalCents } from '@/features/cart/domain/cart';
import { priceSelections } from '@/features/catalog/domain/customization';

import type { Order, OrderDraft } from '../domain/order';
import type { OrderRepository } from '../domain/order-repository';
import type { PaymentIntent, PaymentMethod } from '../domain/payment';
import type { PaymentRepository } from '../domain/payment-repository';

/** The order being paid, kept while the customer is on the Stripe page */
export interface Command {
  /** Content of the order the key was created for */
  fingerprint: string;
  idempotencyKey: string;
  /** Null until the order is created */
  order: null | Order;
}

interface CheckoutDependencies {
  generateOrderKey: () => string;
  orders: OrderRepository;
  payments: PaymentRepository;
  command: BrowserStorage<Command>;
}

export type Checkout = (
  cart: Cart,
  method: PaymentMethod,
) => Promise<PaymentIntent>;

/**
 * Creates the order, then its payment (see the flow diagram in the README).
 * Trying again with the same cart reuses the idempotency key, so a network
 * error or a refused card does not duplicate the order.
 */
export function createCheckout({
  generateOrderKey,
  orders,
  payments,
  command,
}: CheckoutDependencies): Checkout {
  return async (cart, method) => {
    if (cart.lines.length === 0 || cart.serviceMode === null) {
      throw new Error('La commande est incomplète.');
    }

    const content: Omit<OrderDraft, 'idempotencyKey'> = {
      items: cart.lines.map((line) => ({
        articleId: line.article.id,
        customizations: priceSelections(line.article, line.selections),
        quantity: line.quantity,
      })),
      serviceMode: cart.serviceMode,
      totalCents: cartTotalCents(cart),
    };
    const fingerprint = JSON.stringify(content);
    const previous = command.load();
    const idempotencyKey =
      previous?.fingerprint === fingerprint
        ? previous.idempotencyKey
        : generateOrderKey();

    command.save({ fingerprint, idempotencyKey, order: null });
    const order = await orders.create({ ...content, idempotencyKey });
    command.save({ fingerprint, idempotencyKey, order });

    return payments.create(order, method);
  };
}
