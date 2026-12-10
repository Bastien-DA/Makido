import { env, loadEnvFile } from '@makido/config';

loadEnvFile();

// S3 endpoint, region and credentials are not here: the AWS SDK reads the
// standard AWS_* variables itself (see .env.example)
export const config = {
  bucket: env('TICKET_S3_BUCKET', 'tickets'),
  grpcUrl: `0.0.0.0:${env('TICKET_GRPC_PORT', '50053')}`,
  httpPort: Number(env('TICKET_HTTP_PORT', '3003')),
  mongoUrl: env('MONGO_TICKET_URL', 'mongodb://localhost:27019'),
  publicBaseUrl: env('TICKET_PUBLIC_BASE_URL', 'http://localhost:3003'),
  receiptLinkSecret: env('TICKET_RECEIPT_TOKEN_SECRET', ''),
  receiptLinkTtlSeconds: Number(
    env('TICKET_RECEIPT_LINK_TTL_SECONDS', '86400'),
  ),
};
