import { grpcOptions, grpcServerCredentials } from '@makido/contracts/grpc';
import { NestFactory } from '@nestjs/core';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

import { AppModule } from './app.module.js';
import { config } from './config.js';

// gRPC only, no HTTP server
const grpcConfig = grpcOptions('ticket', config.grpcUrl);
const app = await NestFactory.createMicroservice(AppModule, {
  ...grpcConfig,
  options: {
    ...grpcConfig.options,
    credentials: grpcServerCredentials(config.grpcMtls),
  },
});
app.enableShutdownHooks();

await app.startAllMicroservices();
await app.listen(config.httpPort);
