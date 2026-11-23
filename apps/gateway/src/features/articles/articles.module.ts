import { credentials } from '@grpc/grpc-js';
import { grpcOptions } from '@makido/contracts/grpc';
import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { readFileSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

import { articlesProviders } from './di/articles.provider.js';
import { ArticlesController } from './presentation/articles.controller.js';
import { OrdersController } from './presentation/orders.controller.js';
import { OrdersService } from './domain/services/orders.service.js';

for (const envPath of ['.env', '../../.env']) {
  if (existsSync(envPath)) loadEnvFile(envPath);
}

const grpcUrl = process.env.COMMAND_GRPC_URL ?? 'localhost:50051';
const grpcCredentials = commandClientCredentials();

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'COMMAND_SERVICE',
        ...grpcOptions('command', grpcUrl),
        options: {
          ...grpcOptions('command', grpcUrl).options,
          credentials: grpcCredentials,
        },
      },
    ]),
  ],
  controllers: [ArticlesController, OrdersController],
  providers: [...articlesProviders, OrdersService],
})
export class ArticlesModule {}

function commandClientCredentials() {
  const rootPath = requiredEnv('GRPC_SERVER_CA_PATH');
  const privateKeyPath = requiredEnv('GRPC_PRIVATE_KEY_PATH');
  const certificatePath = requiredEnv('GRPC_CERT_PATH');

  return credentials.createSsl(
    readFileSync(rootPath),
    readFileSync(privateKeyPath),
    readFileSync(certificatePath),
  );
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`La variable ${name} est obligatoire pour le gRPC command.`);
  }
  return value;
}
