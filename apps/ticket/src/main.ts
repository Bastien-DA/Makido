import { grpcOptions, grpcServerCredentials } from '@makido/contracts/grpc';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { config } from './config.js';

// gRPC for the services, HTTP for the ticket and receipt links
const app = await NestFactory.create(AppModule);
const grpcConfig = grpcOptions('ticket', config.grpcUrl);
app.connectMicroservice({
  ...grpcConfig,
  options: {
    ...grpcConfig.options,
    credentials: grpcServerCredentials(config.grpcMtls),
  },
});
app.enableShutdownHooks();

await app.startAllMicroservices();
await app.listen(config.httpPort);
