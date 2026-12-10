import { credentials, ServerCredentials } from '@grpc/grpc-js';
import { readFileSync } from 'node:fs';
import {
  grpcClientCredentials,
  grpcMtlsEnabled,
  grpcServerCredentials,
} from '@makido/contracts/grpc';

export function serverCredentials(): ServerCredentials {
  return grpcServerCredentials(grpcCredentialOptions());
}

function optionalFile(name: string): Buffer {
  const path = process.env[name];

  return path ? readFileSync(path) : Buffer.alloc(0);
}

export function clientCredentials() {
  return grpcClientCredentials(grpcCredentialOptions());
}

function grpcCredentialOptions() {
  return {
    certificatePath: process.env.GRPC_CERT_PATH,
    clientCaPath: process.env.GRPC_CLIENT_CA_PATH,
    enabled: grpcMtlsEnabled(),
    privateKeyPath: process.env.GRPC_PRIVATE_KEY_PATH,
    serverCaPath: process.env.GRPC_SERVER_CA_PATH,
  };
}
