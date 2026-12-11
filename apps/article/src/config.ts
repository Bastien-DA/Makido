import { env, loadEnvFile } from '@makido/config';
import { grpcMtlsEnabled } from '@makido/contracts/grpc';

loadEnvFile();

export const config = {
  databaseUrl: env(
    'ARTICLE_DATABASE_URL',
    'postgres://article:local_dev_password@localhost:5433/article',
  ),
  gatewayGrpcUrl: env('GATEWAY_GRPC_URL', 'localhost:50054'),
  grpcUrl: `0.0.0.0:${env('ARTICLE_GRPC_PORT', '50055')}`,
  grpcMtls: {
    certificatePath: process.env.GRPC_CERT_PATH,
    clientCaPath: process.env.GRPC_CLIENT_CA_PATH,
    enabled: grpcMtlsEnabled(),
    privateKeyPath: process.env.GRPC_PRIVATE_KEY_PATH,
    serverCaPath: process.env.GRPC_SERVER_CA_PATH,
  },
  /**
   * How long the stock of an unpaid command stays held. Above
   * PAYMENT_CHECKOUT_TTL_MINUTES, or a late payment finds its stock given back
   */
  reservationTtlMinutes: Number(env('ARTICLE_RESERVATION_TTL_MINUTES', '35')),
  /** How often the expired stock reservations are given back */
  reservationSweepMs: Number(env('ARTICLE_RESERVATION_SWEEP_MS', '60000')),
};
