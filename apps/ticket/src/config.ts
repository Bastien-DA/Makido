import { env, loadEnvFile } from '@makido/config';

loadEnvFile();

// S3 endpoint, region and credentials are not here: the AWS SDK reads the
// standard AWS_* variables itself (see .env.example)
export const config = {
  bucket: env('TICKET_S3_BUCKET', 'tickets'),
  grpcUrl: `0.0.0.0:${env('TICKET_GRPC_PORT', '50053')}`,
  mongoUrl: env('MONGO_TICKET_URL', 'mongodb://localhost:27019'),
};
