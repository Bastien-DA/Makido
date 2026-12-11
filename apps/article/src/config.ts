import { env, loadEnvFile } from '@makido/config';
import { grpcMtlsEnabled } from '@makido/contracts/grpc';

loadEnvFile();

export const config = {
  databaseUrl: env(
    'ARTICLE_DATABASE_URL',
    'postgres://article:local_dev_password@localhost:5433/article',
  ),
  grpcUrl: `0.0.0.0:${env('ARTICLE_GRPC_PORT', '50055')}`,
  grpcMtls: {
    certificatePath: process.env.GRPC_CERT_PATH,
    clientCaPath: process.env.GRPC_CLIENT_CA_PATH,
    enabled: grpcMtlsEnabled(),
    privateKeyPath: process.env.GRPC_PRIVATE_KEY_PATH,
  },
  /** How often the expired stock reservations are given back */
  reservationSweepMs: Number(env('ARTICLE_RESERVATION_SWEEP_MS', '60000')),
};
