// Business errors: they say what went wrong, not how to answer it.
// The gRPC controller turns them into gRPC status codes

/** The request itself is wrong (missing command id, no lines…) */
export class InvalidTicketError extends Error {
  override name = 'InvalidTicketError';
}

export class TicketNotFoundError extends Error {
  override name = 'TicketNotFoundError';
}
