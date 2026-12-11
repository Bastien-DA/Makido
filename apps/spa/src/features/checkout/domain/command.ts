import type { ServiceMode } from '@/features/cart/domain/cart';
import type { PricedSelection } from '@/features/catalog/domain/customization';

export interface CommandDraft {
  /** Same key for the same cart: a retry never creates a second command */
  idempotencyKey: string;
  items: {
    articleId: string;
    customizations: PricedSelection[];
    quantity: number;
  }[];
  serviceMode: ServiceMode;
  totalCents: number;
}

export interface Command {
  /** "2026-01-15-000000042": identifies the command for the payment and its events */
  reference: string;
  /** Nine digits shown to the customer, see CreateCommandResponse in command.proto */
  shortReference: string;
  totalCents: number;
}

/** The ticket and the receipt come with the link to download their PDF */
export type CommandEvent =
  | { type: 'PAYMENT_CONFIRMED' }
  | { type: 'PAYMENT_PENDING' }
  | { type: 'RECEIPT_READY'; url: string }
  | { type: 'TICKET_READY'; url: string };

/** 000001047 -> #1047 */
export function formatCommandNumber(reference: string): string {
  return `#${reference.replace(/^0+(?=.)/, '')}`;
}
