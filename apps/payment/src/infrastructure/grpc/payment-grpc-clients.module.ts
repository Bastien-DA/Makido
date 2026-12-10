import { credentials } from '@grpc/grpc-js';
import { grpcOptions } from '@makido/contracts/grpc';
import { Global, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { readFileSync } from 'node:fs';

import { config } from '../../config.js';

export const TICKET_SERVICE_CLIENT = 'TICKET_SERVICE_CLIENT';
export const GATEWAY_SERVICE_CLIENT = 'GATEWAY_SERVICE_CLIENT';

const ticketOptions = grpcOptions('ticket', config.ticketGrpcUrl);
const gatewayOptions = grpcOptions('gateway', config.gatewayGrpcUrl);

@Global()
@Module({
  imports: [
    ClientsModule.register([
      {
        name: TICKET_SERVICE_CLIENT,
        ...ticketOptions,
      },
      {
        name: GATEWAY_SERVICE_CLIENT,
        ...gatewayOptions,
        options: {
          ...gatewayOptions.options,
          credentials: gatewayClientCredentials(),
        },
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class PaymentGrpcClientsModule {}

function gatewayClientCredentials() {
  const caPath = requiredPath(
    'GATEWAY_GRPC_SERVER_CA_PATH',
    config.gatewayGrpcServerCaPath,
  );
  const keyPath = requiredPath(
    'PAYMENT_GRPC_PRIVATE_KEY_PATH',
    config.paymentGrpcPrivateKeyPath,
  );
  const certificatePath = requiredPath(
    'PAYMENT_GRPC_CERT_PATH',
    config.paymentGrpcCertPath,
  );

  return credentials.createSsl(
    readFileSync(caPath),
    readFileSync(keyPath),
    readFileSync(certificatePath),
  );
}

function requiredPath(name: string, value: string): string {
  if (!value) throw new Error(`${name} is required for Gateway gRPC`);

  return value;
}
