import { ServerCredentials } from '@grpc/grpc-js';
import { grpcOptions } from '@makido/contracts/grpc';
import { NestFactory } from '@nestjs/core';
import { existsSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

import { AppModule } from './app.module.js';

async function bootstrap() {
  for (const envPath of ['.env', '../../.env']) {
    if (existsSync(envPath)) loadEnvFile(envPath);
  }

  const app = await NestFactory.create(AppModule);
  const grpcPort = process.env.GATEWAY_GRPC_PORT ?? '50054';
  const grpcConfig = grpcOptions('gateway', `0.0.0.0:${grpcPort}`);
  app.connectMicroservice({
    ...grpcConfig,
    options: {
      ...grpcConfig.options,
      credentials: gatewayServerCredentials(),
    },
  });
  app.enableCors({
    origin: process.env.GATEWAY_CORS_ORIGIN ?? 'http://localhost:5173',
  });
  await app.startAllMicroservices();
  await app.listen(process.env.PORT ?? 3000);
}

function gatewayServerCredentials() {
  const clientCaPath = requiredEnv('PAYMENT_CLIENT_CA_PATH');
  const privateKeyPath = requiredEnv('GRPC_PRIVATE_KEY_PATH');
  const certificatePath = requiredEnv('GRPC_CERT_PATH');

  return ServerCredentials.createSsl(
    readFileSync(clientCaPath),
    [
      {
        private_key: readFileSync(privateKeyPath),
        cert_chain: readFileSync(certificatePath),
      },
    ],
    true,
  );
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required for Gateway gRPC.`);
  }

  return value;
}

await bootstrap();
