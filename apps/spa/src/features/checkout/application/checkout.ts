import type { BrowserStorage } from '@/core/storage/browser-storage';

import { type Cart, cartTotalCents } from '@/features/cart/domain/cart';
import { priceSelections } from '@/features/catalog/domain/customization';

import type { Command, CommandDraft } from '../domain/command';
import type { CommandRepository } from '../domain/command-repository';
import type { PaymentIntent, PaymentMethod } from '../domain/payment';
import type { PaymentRepository } from '../domain/payment-repository';

/** The command being paid, kept while the customer is on the Stripe page */
export interface CheckoutSession {
  /** Content of the command the key was created for */
  fingerprint: string;
  idempotencyKey: string;
  /** Null until the command is created */
  command: Command | null;
}

interface CheckoutDependencies {
  generateCommandKey: () => string;
  commands: CommandRepository;
  payments: PaymentRepository;
  session: BrowserStorage<CheckoutSession>;
}

export type Checkout = (
  cart: Cart,
  method: PaymentMethod,
) => Promise<PaymentIntent>;

/**
 * Creates the command, then its payment (see the flow diagram in the README).
 * Trying again with the same cart reuses the idempotency key, so a network
 * error or a refused card does not duplicate the command.
 */
export function createCheckout({
  generateCommandKey,
  commands,
  payments,
  session,
}: CheckoutDependencies): Checkout {
  return async (cart, method) => {
    if (cart.lines.length === 0 || cart.serviceMode === null) {
      throw new Error('La commande est incomplète.');
    }

    const content: Omit<CommandDraft, 'idempotencyKey'> = {
      items: cart.lines.map((line) => ({
        articleId: line.article.id,
        customizations: priceSelections(line.article, line.selections),
        quantity: line.quantity,
      })),
      serviceMode: cart.serviceMode,
      totalCents: cartTotalCents(cart),
    };
    const fingerprint = JSON.stringify(content);
    const previous = session.load();
    const idempotencyKey =
      previous?.fingerprint === fingerprint
        ? previous.idempotencyKey
        : generateCommandKey();

    session.save({ fingerprint, idempotencyKey, command: null });
    const command = await commands.create({ ...content, idempotencyKey });
    session.save({ fingerprint, idempotencyKey, command });

    return payments.create(command, method);
  };
}
