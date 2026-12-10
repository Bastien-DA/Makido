import { grpcOptions } from '@makido/contracts/grpc';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { config } from './config.js';

// gRPC only, no HTTP server
const app = await NestFactory.createMicroservice(
  AppModule,
  grpcOptions('article', config.grpcUrl),
);
app.enableShutdownHooks();

await app.listen();
