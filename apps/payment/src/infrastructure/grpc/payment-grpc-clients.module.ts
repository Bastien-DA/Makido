import { grpcClientCredentials, grpcOptions } from '@makido/contracts/grpc';
import { Global, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';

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
  return grpcClientCredentials({
    certificatePath: config.paymentGrpcCertPath,
    enabled: config.grpcMtls.enabled,
    privateKeyPath: config.paymentGrpcPrivateKeyPath,
    serverCaPath: config.gatewayGrpcServerCaPath,
  });
}
