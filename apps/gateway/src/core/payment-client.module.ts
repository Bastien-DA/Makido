import {
  grpcClientCredentials,
  grpcMtlsEnabled,
  grpcOptions,
} from '@makido/contracts/grpc';
import { Global, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

for (const envPath of ['.env', '../../.env']) {
  if (existsSync(envPath)) loadEnvFile(envPath);
}

const grpcUrl = process.env.PAYMENT_GRPC_URL ?? 'localhost:50052';
const grpcClientOptions = grpcOptions('payment', grpcUrl);

@Global()
@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'PAYMENT_SERVICE',
        ...grpcClientOptions,
        options: {
          ...grpcClientOptions.options,
          credentials: grpcClientCredentials({
            certificatePath: process.env.GRPC_CERT_PATH,
            enabled: grpcMtlsEnabled(),
            privateKeyPath: process.env.GRPC_PRIVATE_KEY_PATH,
            serverCaPath: process.env.GRPC_SERVER_CA_PATH,
          }),
        },
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class PaymentClientModule {}
