import type { Cart } from '@/features/cart/domain/cart';
import type { ArticleRepository } from '@/features/catalog/domain/article-repository';
import type { CommandRepository } from '@/features/checkout/domain/command-repository';
import type { PaymentRepository } from '@/features/checkout/domain/payment-repository';
import type { KitchenRepository } from '@/features/kitchen/domain/kitchen-repository';

import { HttpArticleRepository } from '@/features/catalog/infrastructure/http/http-article.repository';
import { MockArticleRepository } from '@/features/catalog/infrastructure/mock/mock-article.repository';
import {
  type Checkout,
  type CheckoutSession,
  createCheckout,
} from '@/features/checkout/application/checkout';
import { HttpCommandRepository } from '@/features/checkout/infrastructure/http/http-command.repository';
import { HttpPaymentRepository } from '@/features/checkout/infrastructure/http/http-payment.repository';
import { MockCommandRepository } from '@/features/checkout/infrastructure/mock/mock-command.repository';
import { MockPaymentRepository } from '@/features/checkout/infrastructure/mock/mock-payment.repository';
import { HttpKitchenRepository } from '@/features/kitchen/infrastructure/http/http-kitchen.repository';
import { MockKitchenRepository } from '@/features/kitchen/infrastructure/mock/mock-kitchen.repository';

import { config } from '../config/env';
import { HttpClient } from '../http/http-client';
import {
  type BrowserStorage,
  SessionBrowserStorage,
} from '../storage/browser-storage';
import { generateCommandKey } from '../utils/generate-command-key';

interface Repositories {
  articles: ArticleRepository;
  kitchen: KitchenRepository;
  commands: CommandRepository;
  payments: PaymentRepository;
}

export interface Dependencies {
  articles: ArticleRepository;
  savedCart: BrowserStorage<Cart>;
  checkout: Checkout;
  session: BrowserStorage<CheckoutSession>;
  kitchen: KitchenRepository;
  commands: CommandRepository;
  payments: PaymentRepository;
}

function createRepositories(): Repositories {
  if (config.useMocks) {
    return {
      articles: new MockArticleRepository(),
      kitchen: new MockKitchenRepository(),
      commands: new MockCommandRepository(),
      payments: new MockPaymentRepository(),
    };
  }
  const http = new HttpClient(config.apiUrl);

  return {
    articles: new HttpArticleRepository(http),
    kitchen: new HttpKitchenRepository(http),
    commands: new HttpCommandRepository(http),
    payments: new HttpPaymentRepository(http),
  };
}

/** Composition root: the only place that knows the concrete implementations */
export function createDependencies(): Dependencies {
  const { articles, kitchen, commands, payments } = createRepositories();
  const session = new SessionBrowserStorage<CheckoutSession>('makido.command');

  return {
    articles,
    savedCart: new SessionBrowserStorage<Cart>('makido.cart'),
    checkout: createCheckout({
      generateCommandKey,
      commands,
      payments,
      session,
    }),
    session,
    kitchen,
    commands,
    payments,
  };
}
