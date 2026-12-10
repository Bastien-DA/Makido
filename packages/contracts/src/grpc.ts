import { credentials, ServerCredentials, type status } from '@grpc/grpc-js';

import {
  type GrpcOptions,
  RpcException,
  Transport,
} from '@nestjs/microservices';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export type GrpcPackage = 'article' | 'command' | 'payment' | 'ticket';

const PROTO_DIR = fileURLToPath(new URL('../proto/', import.meta.url));

interface GrpcCredentialsOptions {
  certificatePath?: string;
  clientCaPath?: string;
  enabled: boolean;
  privateKeyPath?: string;
  serverCaPath?: string;
}

export function grpcMtlsEnabled(
  value = process.env.GRPC_MTLS_ENABLED,
): boolean {
  return value === 'true';
}

export function grpcClientCredentials({
  certificatePath,
  enabled,
  privateKeyPath,
  serverCaPath,
}: GrpcCredentialsOptions) {
  if (!enabled) return credentials.createInsecure();

  return credentials.createSsl(
    requiredFile(serverCaPath, 'GRPC_SERVER_CA_PATH'),
    requiredFile(privateKeyPath, 'GRPC_PRIVATE_KEY_PATH'),
    requiredFile(certificatePath, 'GRPC_CERT_PATH'),
  );
}

export function grpcServerCredentials({
  certificatePath,
  clientCaPath,
  enabled,
  privateKeyPath,
}: GrpcCredentialsOptions): ServerCredentials {
  if (!enabled) return ServerCredentials.createInsecure();

  return ServerCredentials.createSsl(
    requiredFile(clientCaPath, 'GRPC_CLIENT_CA_PATH'),
    [
      {
        private_key: requiredFile(privateKeyPath, 'GRPC_PRIVATE_KEY_PATH'),
        cert_chain: requiredFile(certificatePath, 'GRPC_CERT_PATH'),
      },
    ],
    true,
  );
}

export function grpcOptions(pkg: GrpcPackage, url: string): GrpcOptions {
  return {
    options: {
      loader: {
        arrays: true,
        defaults: true,
        enums: String,
        keepCase: false,
        longs: String,
      },
      package: pkg,
      protoPath: `${PROTO_DIR}${pkg}.proto`,
      url,
    },
    transport: Transport.GRPC,
  };
}

/** A gRPC error, with its status code, that the gateway turns into an HTTP error */
export function rpcError(code: status, message: string): RpcException {
  return new RpcException({ code, message });
}

function requiredFile(path: string | undefined, name: string): Buffer {
  if (!path) {
    throw new Error(`La variable ${name} est obligatoire pour le mTLS.`);
  }

  return readFileSync(path);
}
