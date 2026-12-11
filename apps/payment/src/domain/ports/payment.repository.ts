import type { FinalStatus, NewPayment, Payment } from '../payment.js';

export abstract class PaymentRepository {
  /** Throws PaymentConflictError when the command already has a PENDING one */
  abstract create(data: NewPayment): Promise<Payment>;

  abstract findById(id: string): Promise<Payment | undefined>;

  abstract findPendingByCommandId(
    commandId: string,
  ): Promise<Payment | undefined>;

  abstract finalize(
    id: string,
    status: FinalStatus,
  ): Promise<Payment | undefined>;

  abstract setExternalId(
    id: string,
    externalId: string,
  ): Promise<Payment | undefined>;
}
