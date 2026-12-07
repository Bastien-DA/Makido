import { credentials } from '@grpc/grpc-js';
import { grpcOptions } from '@makido/contracts/grpc';
import { Global, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { existsSync, readFileSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

for (const envPath of ['.env', '../../.env']) {
  if (existsSync(envPath)) loadEnvFile(envPath);
}

const grpcUrl = process.env.COMMAND_GRPC_URL ?? 'localhost:50051';
const grpcClientOptions = grpcOptions('command', grpcUrl);
const grpcCredentials = commandClientCredentials();

@Global()
@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'COMMAND_SERVICE',
        ...grpcClientOptions,
        options: {
          ...grpcClientOptions.options,
          credentials: grpcCredentials,
        },
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class CommandClientModule {}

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
    throw new Error(
      `La variable ${name} est obligatoire pour le gRPC command.`,
    );
  }
  return value;
}
