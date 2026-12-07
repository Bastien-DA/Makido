import type { Metadata } from '@grpc/grpc-js';
import type {
  CreateTicketRequest,
  CreateTicketResponse,
  GetTicketRequest,
  GetTicketResponse,
} from '@makido/contracts';
import type { Observable } from 'rxjs';

/** Commande service gRPC interface */
export type ICommandeGrpcService = object;

/** Ticket service gRPC interface */
export interface ITicketGrpcService {
  createTicket(
    request: CreateTicketRequest,
    metadata?: Metadata,
  ): Observable<CreateTicketResponse>;
  getTicket(request: GetTicketRequest): Observable<GetTicketResponse>;
}
