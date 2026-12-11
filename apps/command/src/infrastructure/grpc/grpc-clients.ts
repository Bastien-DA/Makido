import type { GrpcPackage } from '@makido/contracts/grpc';
import type { ClientProviderOptions } from '@nestjs/microservices';

import { grpcOptions } from '@makido/contracts/grpc';

import { config } from '../../config.js';
import { clientCredentials } from './mtls.js';

export const ARTICLE_GRPC_CLIENT = 'ARTICLE_GRPC_CLIENT';
export const TICKET_GRPC_CLIENT = 'TICKET_GRPC_CLIENT';
export const GATEWAY_GRPC_CLIENT = 'GATEWAY_GRPC_CLIENT';

function grpcClient(
  name: string,
  pkg: GrpcPackage,
  url: string,
): ClientProviderOptions {
  const base = grpcOptions(pkg, url);

  return {
    name,
    ...base,
    options: { ...base.options, credentials: clientCredentials() },
  };
}

/** The gRPC services the command service calls, over mTLS */
export function grpcClients(): ClientProviderOptions[] {
  return [
    grpcClient(ARTICLE_GRPC_CLIENT, 'article', config.articleGrpcUrl),
    grpcClient(TICKET_GRPC_CLIENT, 'ticket', config.ticketGrpcUrl),
    grpcClient(GATEWAY_GRPC_CLIENT, 'gateway', config.gatewayGrpcUrl),
  ];
}
