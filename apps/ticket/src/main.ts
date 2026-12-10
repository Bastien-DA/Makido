import { grpcOptions } from '@makido/contracts/grpc';
import { NestFactory } from '@nestjs/core';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

import { AppModule } from './app.module.js';
import { config } from './config.js';

for (const envPath of ['.env', '../../.env']) {
  if (existsSync(envPath)) loadEnvFile(envPath);
}

const app = await NestFactory.create(AppModule);
app.connectMicroservice(grpcOptions('ticket', config.grpcUrl));
app.enableShutdownHooks();

await app.startAllMicroservices();
await app.listen(config.httpPort);
