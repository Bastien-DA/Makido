import { type status } from '@grpc/grpc-js';
import {
  type GrpcOptions,
  RpcException,
  Transport,
} from '@nestjs/microservices';
import { fileURLToPath } from 'node:url';

<<<<<<< HEAD
export type GrpcPackage = 'command' | 'payment';
=======
export type GrpcPackage = 'payment';
>>>>>>> 26e78e5 (feat(contracts): add payment grpc contract)

const PROTO_DIR = fileURLToPath(new URL('../proto/', import.meta.url));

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

export function rpcError(code: status, message: string): RpcException {
  return new RpcException({ code, message });
}
