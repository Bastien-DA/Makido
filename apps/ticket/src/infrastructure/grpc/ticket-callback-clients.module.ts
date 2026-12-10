import { credentials } from '@grpc/grpc-js';
import { grpcOptions } from '@makido/contracts/grpc';
import { Global, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { readFileSync } from 'node:fs';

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
          credentials: commandClientCredentials(),
        },
      },
      {
        name: PAYMENT_CALLBACK_CLIENT,
        ...paymentOptions,
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class TicketCallbackClientsModule {}

function commandClientCredentials() {
  return credentials.createSsl(
    requiredFile('COMMAND_GRPC_SERVER_CA_PATH', config.commandGrpcServerCaPath),
    requiredFile('TICKET_GRPC_CLIENT_KEY_PATH', config.grpcClientKeyPath),
    requiredFile('TICKET_GRPC_CLIENT_CERT_PATH', config.grpcClientCertPath),
  );
}

function requiredFile(name: string, path: string): Buffer {
  if (!path) {
    throw new Error(`${name} is required for the Command gRPC callback.`);
  }

  return readFileSync(path);
}
