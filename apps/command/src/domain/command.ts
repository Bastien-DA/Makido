export interface CommandCustomization {
  groupName: string;
  optionName: string;
  quantity: number;
  includedQuantity: number;
}

/** A priced line, frozen at command time: later catalogue changes do not touch it */
export interface CommandLine {
  articleId: string;
  name: string;
  quantity: number;
  /** In cents, including paid customizations */
  unitPrice: number;
  ingredients: string[];
  customizations: CommandCustomization[];
}

export interface Command {
  id: string;
  /** Sent by the kiosk: the same key twice is the same command */
  idempotencyKey: string;
  /** Hash of the request, to refuse a key reused for another command */
  requestHash: string;
  /** "2026-01-15-000000042": the day and the short reference */
  reference: string;
  /** Nine digits, shown to the customer, restarts every day */
  shortReference: string;
  createdAt: Date;
  /** In cents, as a string: bigint in the database */
  totalCents: string;
  items: CommandLine[];
  paymentConfirmed: boolean;
  ticketSent: boolean;
  stats: CommandStats;
}

/** When the command changed status: null until it does */
export interface CommandStats {
  paidAt: Date | null;
  ticketSentAt: Date | null;
  readyAt: Date | null;
  collectedAt: Date | null;
}

export type KitchenStatus = 'COLLECTED' | 'PREPARING' | 'READY';

export const NO_STATS: CommandStats = {
  collectedAt: null,
  paidAt: null,
  readyAt: null,
  ticketSentAt: null,
};

export function kitchenStatus({ stats }: Command): KitchenStatus {
  if (stats.collectedAt) return 'COLLECTED';

  return stats.readyAt ? 'READY' : 'PREPARING';
}

export type NewCommand = Pick<
  Command,
  'idempotencyKey' | 'items' | 'requestHash' | 'totalCents'
>;

export interface RequestedCustomization {
  groupId: string;
  optionId: string;
  quantity: number;
  includedQuantity: number;
}

export interface RequestedLine {
  articleId: string;
  quantity: number;
  customizations: RequestedCustomization[];
}

export interface CommandRequest {
  idempotencyKey: string;
  items: RequestedLine[];
  /** The total the kiosk shows, checked against the catalogue */
  totalCents: string;
}
