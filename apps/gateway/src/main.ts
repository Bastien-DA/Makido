import { NestFactory } from '@nestjs/core';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

import { AppModule } from './app.module.js';

async function bootstrap() {
  for (const envPath of ['.env', '../../.env']) {
    if (existsSync(envPath)) loadEnvFile(envPath);
  }

  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: process.env.GATEWAY_CORS_ORIGIN ?? 'http://localhost:5173',
  });
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
