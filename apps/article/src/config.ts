import { env, loadEnvFile } from '@makido/config';

loadEnvFile();

export const config = {
  databaseUrl: env(
    'ARTICLE_DATABASE_URL',
    'postgres://article:local_dev_password@localhost:5433/article',
  ),
  grpcUrl: `0.0.0.0:${env('ARTICLE_GRPC_PORT', '50054')}`,
  /** How often the expired stock reservations are given back */
  reservationSweepMs: Number(env('ARTICLE_RESERVATION_SWEEP_MS', '60000')),
};
