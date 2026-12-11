import { grpcOptions, grpcServerCredentials } from '@makido/contracts/grpc';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { config } from './config.js';

// gRPC only, no HTTP server
const grpcConfig = grpcOptions('article', config.grpcUrl);
const app = await NestFactory.createMicroservice(AppModule, {
  ...grpcConfig,
  options: {
    ...grpcConfig.options,
    credentials: grpcServerCredentials(config.grpcMtls),
  },
});
app.enableShutdownHooks();

await app.listen();
