import type {
  CreatePaymentReceiptRequest,
  CreateTicketRequest,
} from '@makido/contracts';

export const TICKET_DOCUMENTS_QUEUE = 'ticket-documents';

export type TicketDocumentJob =
  | { kind: 'command-ticket'; request: CreateTicketRequest }
  | { kind: 'payment-receipt'; request: CreatePaymentReceiptRequest };
