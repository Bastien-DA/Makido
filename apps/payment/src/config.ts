import { env, loadEnvFile } from '@makido/config';
import { grpcMtlsEnabled } from '@makido/contracts/grpc';

loadEnvFile();

export const config = {
  payment_webhook_urls: env('PAYMENT_WEBHOOK_URLS', '')
    .split(',')
    .map((url: string) => url.trim())
    .filter(Boolean),
  checkout: {
    cancelUrl: env(
      'PAYMENT_CANCEL_URL',
      'http://localhost:5173/payment/cancel',
    ),
    successUrl: env(
      'PAYMENT_SUCCESS_URL',
      'http://localhost:5173/payment/success',
    ),
    ttlMinutes: Number(env('PAYMENT_CHECKOUT_TTL_MINUTES', '30')),
  },
  grpcUrl: `0.0.0.0:${env('PAYMENT_GRPC_PORT', '50052')}`,
  grpcMtls: {
    certificatePath: process.env.GRPC_CERT_PATH,
    clientCaPath: process.env.GRPC_CLIENT_CA_PATH,
    enabled: grpcMtlsEnabled(),
    privateKeyPath: process.env.GRPC_PRIVATE_KEY_PATH,
  },
  gatewayGrpcUrl: env('GATEWAY_GRPC_URL', 'localhost:50054'),
  ticketGrpcUrl: env('TICKET_GRPC_URL', 'localhost:50053'),
  gatewayGrpcServerCaPath: env('GATEWAY_GRPC_SERVER_CA_PATH', ''),
  paymentGrpcPrivateKeyPath: env('PAYMENT_GRPC_PRIVATE_KEY_PATH', ''),
  paymentGrpcCertPath: env('PAYMENT_GRPC_CERT_PATH', ''),
  httpPort: Number(env('PAYMENT_HTTP_PORT', '3002')),
  mongoUrl: env('MONGO_PAYMENT_URL', 'mongodb://localhost:27018'),
  stripe: {
    secretKey: env('STRIPE_SECRET_KEY'),
    webhookSecret: env('STRIPE_WEBHOOK_SECRET'),
  },
};
