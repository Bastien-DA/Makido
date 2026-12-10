import { grpcOptions } from '@makido/contracts/grpc';
import { Global, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

for (const envPath of ['.env', '../../.env']) {
  if (existsSync(envPath)) loadEnvFile(envPath);
}

const grpcUrl = process.env.ARTICLE_GRPC_URL ?? 'localhost:50054';

// The article service listens without TLS, like payment and ticket
@Global()
@Module({
  imports: [
    ClientsModule.register([
      { name: 'ARTICLE_SERVICE', ...grpcOptions('article', grpcUrl) },
    ]),
  ],
  exports: [ClientsModule],
})
export class ArticleClientModule {}
