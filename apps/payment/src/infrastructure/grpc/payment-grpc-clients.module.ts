import { grpcClientCredentials, grpcOptions } from '@makido/contracts/grpc';
import { Global, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';

import { config } from '../../config.js';

export const COMMAND_SERVICE_CLIENT = 'COMMAND_SERVICE_CLIENT';
export const TICKET_SERVICE_CLIENT = 'TICKET_SERVICE_CLIENT';
export const GATEWAY_SERVICE_CLIENT = 'GATEWAY_SERVICE_CLIENT';

const commandOptions = grpcOptions('command', config.commandGrpcUrl);
const ticketOptions = grpcOptions('ticket', config.ticketGrpcUrl);
const gatewayOptions = grpcOptions('gateway', config.gatewayGrpcUrl);

@Global()
@Module({
  imports: [
    ClientsModule.register([
      {
        name: COMMAND_SERVICE_CLIENT,
        ...commandOptions,
        options: {
          ...commandOptions.options,
          credentials: serviceClientCredentials(),
        },
      },
      {
        name: TICKET_SERVICE_CLIENT,
        ...ticketOptions,
        options: {
          ...ticketOptions.options,
          credentials: serviceClientCredentials(),
        },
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

function serviceClientCredentials() {
  return grpcClientCredentials(config.grpcMtls);
}

function gatewayClientCredentials() {
  return grpcClientCredentials({
    certificatePath: config.paymentGrpcCertPath,
    enabled: config.grpcMtls.enabled,
    privateKeyPath: config.paymentGrpcPrivateKeyPath,
    serverCaPath: config.gatewayGrpcServerCaPath,
  });
}
