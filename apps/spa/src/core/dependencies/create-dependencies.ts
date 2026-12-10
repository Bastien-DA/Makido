import type { Cart } from '@/features/cart/domain/cart';
import type { ArticleRepository } from '@/features/catalog/domain/article-repository';
import type { OrderRepository } from '@/features/checkout/domain/order-repository';
import type { PaymentRepository } from '@/features/checkout/domain/payment-repository';
import type { KitchenRepository } from '@/features/kitchen/domain/kitchen-repository';

import { HttpArticleRepository } from '@/features/catalog/infrastructure/http/http-article.repository';
import { MockArticleRepository } from '@/features/catalog/infrastructure/mock/mock-article.repository';
import {
  type Checkout,
  type Command,
  createCheckout,
} from '@/features/checkout/application/checkout';
import { HttpOrderRepository } from '@/features/checkout/infrastructure/http/http-order.repository';
import { HttpPaymentRepository } from '@/features/checkout/infrastructure/http/http-payment.repository';
import { MockOrderRepository } from '@/features/checkout/infrastructure/mock/mock-order.repository';
import { MockPaymentRepository } from '@/features/checkout/infrastructure/mock/mock-payment.repository';
import { HttpKitchenRepository } from '@/features/kitchen/infrastructure/http/http-kitchen.repository';
import { MockKitchenRepository } from '@/features/kitchen/infrastructure/mock/mock-kitchen.repository';

import { config } from '../config/env';
import { HttpClient } from '../http/http-client';
import {
  type BrowserStorage,
  SessionBrowserStorage,
} from '../storage/browser-storage';
import { generateOrderKey } from '../utils/generate-order-key';

interface Repositories {
  articles: ArticleRepository;
  kitchen: KitchenRepository;
  orders: OrderRepository;
  payments: PaymentRepository;
}

export interface Dependencies {
  articles: ArticleRepository;
  savedCart: BrowserStorage<Cart>;
  checkout: Checkout;
  command: BrowserStorage<Command>;
  kitchen: KitchenRepository;
  orders: OrderRepository;
}

function createRepositories(): Repositories {
  if (config.useMocks) {
    return {
      articles: new MockArticleRepository(),
      kitchen: new MockKitchenRepository(),
      orders: new MockOrderRepository(),
      payments: new MockPaymentRepository(),
    };
  }
  const http = new HttpClient(config.apiUrl);

  return {
    articles: new HttpArticleRepository(http),
    kitchen: new HttpKitchenRepository(http),
    orders: new HttpOrderRepository(http),
    payments: new HttpPaymentRepository(http),
  };
}

/** Composition root: the only place that knows the concrete implementations */
export function createDependencies(): Dependencies {
  const { articles, kitchen, orders, payments } = createRepositories();
  const command = new SessionBrowserStorage<Command>('makido.command');

  return {
    articles,
    savedCart: new SessionBrowserStorage<Cart>('makido.cart'),
    checkout: createCheckout({
      generateOrderKey,
      orders,
      payments,
      command,
    }),
    command,
    kitchen,
    orders,
  };
}
