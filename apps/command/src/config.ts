import { env, loadEnvFile } from '@makido/config';

loadEnvFile();

// The mTLS certificate paths are not here: infrastructure/grpc/mtls.ts reads
// them when a gRPC server or client starts (see .env.example)
export const config = {
  articleGrpcUrl: env('ARTICLE_GRPC_URL', 'localhost:50055'),
  database: {
    database: env('DB_NAME', 'command_db'),
    host: env('DB_HOST', 'localhost'),
    password: env('DB_PASSWORD', 'local_dev_password'),
    port: Number(env('DB_PORT', '5432')),
    username: env('DB_USER', 'command_user'),
  },
  grpcUrl: env('GRPC_URL', '0.0.0.0:50051'),
  httpPort: Number(env('HTTP_PORT', '3000')),
  ticketGrpcUrl: env('TICKET_GRPC_URL', 'localhost:50053'),
};
