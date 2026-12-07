import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';

import { config } from '../../../config.js';
import { TicketStorage } from '../../../domain/ports/ticket.storage.js';

@Injectable()
export class S3TicketStorage extends TicketStorage {
  // Endpoint, region and credentials: the SDK reads the standard AWS_*
  // variables itself. Path-style URLs (host/bucket/key) for S3-compatible
  // servers such as RustFS, AWS accepts them too
  private readonly s3 = new S3Client({ forcePathStyle: true });

  async read(key: string): Promise<Buffer> {
    const { Body } = await this.s3.send(
      new GetObjectCommand({ Bucket: config.bucket, Key: key }),
    );
    if (!Body) throw new Error(`S3 object ${key} has no content`);

    return Buffer.from(await Body.transformToByteArray());
  }

  async save(key: string, pdf: Buffer): Promise<void> {
    await this.s3.send(
      new PutObjectCommand({
        Body: pdf,
        Bucket: config.bucket,
        ContentType: 'application/pdf',
        Key: key,
      }),
    );
  }
}
