import type { ServiceMode } from '@/features/cart/domain/cart';
import type { PricedSelection } from '@/features/catalog/domain/customization';

export interface OrderDraft {
  /** Same key for the same cart: a retry never creates a second order */
  idempotencyKey: string;
  items: {
    articleId: string;
    customizations: PricedSelection[];
    quantity: number;
  }[];
  serviceMode: ServiceMode;
  totalCents: number;
}

export interface Order {
  /** Nine digits, see FinalizeCommandResponse in command.proto */
  reference: string;
  totalCents: number;
}

export type OrderEvent =
  'PAYMENT_FAILED' | 'PAYMENT_SUCCEEDED' | 'TICKET_READY';

/** 000001047 -> #1047 */
export function formatOrderNumber(reference: string): string {
  return `#${reference.replace(/^0+(?=.)/, '')}`;
}
