import { grpcOptions, grpcServerCredentials } from '@makido/contracts/grpc';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { config } from './config.js';

const app = await NestFactory.create(AppModule, { rawBody: true });
const grpcConfig = grpcOptions('payment', config.grpcUrl);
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
