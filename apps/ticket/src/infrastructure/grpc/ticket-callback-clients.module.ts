import { grpcClientCredentials, grpcOptions } from '@makido/contracts/grpc';
import { Global, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';

import { config } from '../../config.js';

export const COMMAND_CALLBACK_CLIENT = 'COMMAND_CALLBACK_CLIENT';
export const PAYMENT_CALLBACK_CLIENT = 'PAYMENT_CALLBACK_CLIENT';

const commandOptions = grpcOptions('command', config.commandGrpcUrl);
const paymentOptions = grpcOptions('payment', config.paymentGrpcUrl);

@Global()
@Module({
  imports: [
    ClientsModule.register([
      {
        name: COMMAND_CALLBACK_CLIENT,
        ...commandOptions,
        options: {
          ...commandOptions.options,
          credentials: grpcClientCredentials({
            certificatePath: config.grpcClientCertPath,
            enabled: config.grpcMtls.enabled,
            privateKeyPath: config.grpcClientKeyPath,
            serverCaPath: config.commandGrpcServerCaPath,
          }),
        },
      },
      {
        name: PAYMENT_CALLBACK_CLIENT,
        ...paymentOptions,
        options: {
          ...paymentOptions.options,
          credentials: grpcClientCredentials({
            certificatePath: config.grpcMtls.certificatePath,
            enabled: config.grpcMtls.enabled,
            privateKeyPath: config.grpcMtls.privateKeyPath,
            serverCaPath: process.env.GRPC_SERVER_CA_PATH,
          }),
        },
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class TicketCallbackClientsModule {}
