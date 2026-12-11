import {
  grpcMtlsEnabled,
  grpcOptions,
  grpcServerCredentials,
} from '@makido/contracts/grpc';
import { NestFactory } from '@nestjs/core';
import { existsSync } from 'node:fs';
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
      credentials: grpcServerCredentials({
        certificatePath: process.env.GRPC_CERT_PATH,
        clientCaPath: process.env.PAYMENT_CLIENT_CA_PATH,
        enabled: grpcMtlsEnabled(),
        privateKeyPath: process.env.GRPC_PRIVATE_KEY_PATH,
      }),
    },
  });
  app.enableCors({
    origin: process.env.GATEWAY_CORS_ORIGIN ?? 'http://localhost:5173',
  });
  await app.startAllMicroservices();
  await app.listen(process.env.PORT ?? 3000);
}

await bootstrap();
