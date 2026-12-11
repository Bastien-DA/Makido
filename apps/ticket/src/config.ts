import { env, loadEnvFile } from '@makido/config';
import { grpcMtlsEnabled } from '@makido/contracts/grpc';

loadEnvFile();

// S3 endpoint, region and credentials are not here: the AWS SDK reads the
// standard AWS_* variables itself (see .env.example)
export const config = {
  bucket: env('TICKET_S3_BUCKET', 'tickets'),
  commandGrpcUrl: env('COMMAND_GRPC_URL', 'localhost:50051'),
  commandGrpcServerCaPath: env('COMMAND_GRPC_SERVER_CA_PATH', ''),
  grpcClientCertPath: env('TICKET_GRPC_CLIENT_CERT_PATH', ''),
  grpcClientKeyPath: env('TICKET_GRPC_CLIENT_KEY_PATH', ''),
  grpcUrl: `0.0.0.0:${env('TICKET_GRPC_PORT', '50053')}`,
  grpcMtls: {
    certificatePath: process.env.GRPC_CERT_PATH,
    clientCaPath: process.env.GRPC_CLIENT_CA_PATH,
    enabled: grpcMtlsEnabled(),
    privateKeyPath: process.env.GRPC_PRIVATE_KEY_PATH,
  },
  httpPort: Number(env('TICKET_HTTP_PORT', '3003')),
  mongoUrl: env('MONGO_TICKET_URL', 'mongodb://localhost:27018'),
  paymentGrpcUrl: env('PAYMENT_GRPC_URL', 'localhost:50052'),
  publicBaseUrl: env('TICKET_PUBLIC_BASE_URL', 'http://localhost:3003'),
  receiptLinkSecret: env('TICKET_RECEIPT_TOKEN_SECRET', ''),
  redisUrl: env('TICKET_REDIS_URL', 'redis://localhost:6379'),
  receiptLinkTtlSeconds: Number(
    env('TICKET_RECEIPT_LINK_TTL_SECONDS', '86400'),
  ),
};
