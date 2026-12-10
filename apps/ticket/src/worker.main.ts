import { NestFactory } from '@nestjs/core';

import { TicketWorkerModule } from './worker.module.js';

const worker = await NestFactory.createApplicationContext(TicketWorkerModule);
worker.enableShutdownHooks();
