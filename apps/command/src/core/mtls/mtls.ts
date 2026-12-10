import { credentials, ServerCredentials } from '@grpc/grpc-js';
import { readFileSync } from 'node:fs';

function requiredFile(name: string): Buffer {
  const path = process.env[name];
  if (!path) {
    throw new Error(`La variable ${name} est obligatoire pour le mTLS.`);
  }

  return readFileSync(path);
}

export function serverCredentials(): ServerCredentials {
  const trustedClients = Buffer.concat([
    requiredFile('GRPC_CLIENT_CA_PATH'),
    optionalFile('TICKET_CLIENT_CA_PATH'),
  ]);

  return ServerCredentials.createSsl(
    trustedClients,
    [
      {
        private_key: requiredFile('GRPC_PRIVATE_KEY_PATH'),
        cert_chain: requiredFile('GRPC_CERT_PATH'),
      },
    ],
    true,
  );
}

function optionalFile(name: string): Buffer {
  const path = process.env[name];

  return path ? readFileSync(path) : Buffer.alloc(0);
}

export function clientCredentials() {
  return credentials.createSsl(
    requiredFile('GRPC_SERVER_CA_PATH'),
    requiredFile('GRPC_PRIVATE_KEY_PATH'),
    requiredFile('GRPC_CERT_PATH'),
  );
}
