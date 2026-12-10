import type { MicroserviceOptions } from '@nestjs/microservices';

import { grpcOptions } from '@makido/contracts/grpc';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { config } from './config.js';
import { serverCredentials } from './infrastructure/grpc/mtls.js';

const app = await NestFactory.create(AppModule);

const grpcConfig = grpcOptions('command', config.grpcUrl);
app.connectMicroservice<MicroserviceOptions>({
  ...grpcConfig,
  options: { ...grpcConfig.options, credentials: serverCredentials() },
});
app.enableShutdownHooks();

await app.startAllMicroservices();
await app.listen(config.httpPort);
