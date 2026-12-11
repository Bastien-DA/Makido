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
  gatewayGrpcUrl: env('GATEWAY_GRPC_URL', 'localhost:50054'),
  grpcUrl: `0.0.0.0:${env('COMMAND_GRPC_PORT', '50051')}`,
  httpPort: Number(env('COMMAND_HTTP_PORT', '3001')),
  ticketGrpcUrl: env('TICKET_GRPC_URL', 'localhost:50053'),
};
