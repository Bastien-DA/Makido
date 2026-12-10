import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';

import { databaseOptions } from './core/database/database-options.js';
import { InitialOrders1760000000000 } from './migrations/initial-orders.js';
import { PaymentEventReceipts1765000000000 } from './migrations/payment-event-receipts.js';
import { TicketUrl1766000000000 } from './migrations/ticket-url.js';

const dataSource = new DataSource({
  ...databaseOptions(new ConfigService()),
  migrations: [
    InitialOrders1760000000000,
    PaymentEventReceipts1765000000000,
    TicketUrl1766000000000,
  ],
});
await dataSource.initialize();

try {
  await dataSource.runMigrations();
  console.log('Migrations du service Commande appliquées.');
} finally {
  await dataSource.destroy();
}
