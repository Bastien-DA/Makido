import {
  Server,
  ServerCredentials,
  status,
  type sendUnaryData,
  type ServerUnaryCall,
  type ServiceDefinition,
} from '@grpc/grpc-js';
import { loadSync } from '@grpc/proto-loader';
import { grpcOptions } from '@makido/contracts/grpc';
import type { INestApplication } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import request from 'supertest';

import { CommandService } from '../domain/services/command.service.js';
import { CommandController } from './command.controller.js';

const finalizeCommand = vi.fn();
const payload = {
  idempotencyKey: 'key-1',
  items: [
    {
      articleId: '11111111-1111-4111-8111-111111111101',
      quantity: 2,
      customizations: [
        {
          groupId: 'sauce',
          optionId: 'ketchup',
          quantity: 2,
          includedQuantity: 1,
        },
      ],
    },
  ],
  totalCents: '1530',
};

describe('POST /command/finalize', () => {
  let app: INestApplication;

  beforeEach(async () => {
    finalizeCommand.mockReset();
    Reflect.defineMetadata(
      'design:paramtypes',
      [CommandService],
      CommandController,
    );
    const module = await Test.createTestingModule({
      controllers: [CommandController],
      providers: [
        CommandService,
        {
          provide: 'COMMAND_SERVICE',
          useValue: { getService: () => ({ finalizeCommand }) },
        },
      ],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('passes a valid order to gRPC and returns its reference', async () => {
    finalizeCommand.mockReturnValue(of({ shortReference: '000000123' }));
    await request(app.getHttpServer())
      .post('/command/finalize')
      .send(payload)
      .expect(201)
      .expect({ shortReference: '000000123' });
    expect(finalizeCommand).toHaveBeenCalledWith(payload);
  });

  it('rejects invalid quantities before contacting gRPC', async () => {
    await request(app.getHttpServer())
      .post('/command/finalize')
      .send({ ...payload, items: [{ ...payload.items[0], quantity: 0 }] })
      .expect(400);
    expect(finalizeCommand).not.toHaveBeenCalled();
  });

  it('rejects totals that cannot be represented safely before gRPC serialization', async () => {
    await request(app.getHttpServer())
      .post('/command/finalize')
      .send({ ...payload, totalCents: '18446744073709551616' })
      .expect(400);
    expect(finalizeCommand).not.toHaveBeenCalled();
  });

  it('returns an error when the command service is unavailable', async () => {
    finalizeCommand.mockReturnValue(
      throwError(() => ({ code: status.UNAVAILABLE })),
    );
    await request(app.getHttpServer())
      .post('/command/finalize')
      .send(payload)
      .expect(503);
  });
});

describe('command gRPC serialization', () => {
  it('preserves selected quantities and does not invent a category filter', () => {
    const definition = loadSync(
      '../../packages/contracts/proto/command.proto',
      {
        arrays: true,
        defaults: true,
        enums: String,
        keepCase: false,
        longs: String,
      },
    )['command.CommandService'] as ServiceDefinition;

    expect(
      definition.FinalizeCommand.requestDeserialize(
        definition.FinalizeCommand.requestSerialize(payload),
      ),
    ).toEqual(payload);
    expect(
      definition.FinalizeCommand.requestSerialize({
        idempotencyKey: 'x',
        items: [],
        totalCents: '1530',
      }).toString('hex'),
    ).toBe('0a017818fa0b');
    expect(
      definition.GetArticles.requestDeserialize(
        definition.GetArticles.requestSerialize({ onlyAvailable: true }),
      ),
    ).toEqual({ onlyAvailable: true });
  });

  it('matches the feature/ms-commande wire format for the catalog and finalization', () => {
    const definition = loadSync(
      '../../packages/contracts/proto/command.proto',
      {
        arrays: true,
        defaults: true,
        enums: String,
        keepCase: false,
        longs: String,
      },
    )['command.CommandService'] as ServiceDefinition;

    expect(definition.GetArticles.path).toBe(
      '/command.CommandService/GetArticles',
    );
    expect(definition.FinalizeCommand.path).toBe(
      '/command.CommandService/FinalizeCommand',
    );
    expect(
      definition.GetArticles.requestSerialize({
        onlyAvailable: true,
        category: 'MENU',
      }).toString('hex'),
    ).toBe('08011001');
    expect(
      definition.FinalizeCommand.requestSerialize({
        idempotencyKey: 'k',
        items: [
          {
            articleId: 'a',
            quantity: 2,
            customizations: [
              { groupId: 'g', optionId: 'o', quantity: 2, includedQuantity: 1 },
            ],
          },
        ],
        totalCents: '1530',
      }).toString('hex'),
    ).toBe('0a016b12110a016110021a0a0a016712016f1802200118fa0b');

    const catalog = Buffer.from(
      '0a540a016112044d656e75200129cdcccccccccc254038015a360a0473696465120e4163636f6d7061676e656d656e7418012001280132180a056672696573120646726974657319000000000000000062047061696e',
      'hex',
    );
    expect(definition.GetArticles.responseDeserialize(catalog)).toMatchObject({
      articles: [
        {
          id: 'a',
          name: 'Menu',
          category: 'MENU',
          price: 10.9,
          isAvailable: true,
          ingredients: ['pain'],
          customizations: [
            {
              id: 'side',
              minSelections: 1,
              maxSelections: 1,
              includedSelections: 1,
              options: [{ id: 'fries', name: 'Frites' }],
            },
          ],
        },
      ],
    });
  });
});

describe('HTTP to gRPC integration', () => {
  it('transmits the order to a gRPC server and returns its response', async () => {
    const definition = loadSync(
      '../../packages/contracts/proto/command.proto',
      {
        arrays: true,
        defaults: true,
        enums: String,
        keepCase: false,
        longs: String,
      },
    )['command.CommandService'] as ServiceDefinition;
    const received = vi.fn();
    const server = new Server();
    server.addService(definition, {
      FinalizeCommand(
        call: ServerUnaryCall<unknown, unknown>,
        callback: sendUnaryData<unknown>,
      ) {
        received(call.request);
        callback(null, { shortReference: '000000123' });
      },
    });

    const port = await new Promise<number>((resolve, reject) => {
      server.bindAsync(
        '127.0.0.1:0',
        ServerCredentials.createInsecure(),
        (error, boundPort) => {
          if (error) reject(error);
          else resolve(boundPort);
        },
      );
    });

    let app: INestApplication | undefined;
    try {
      Reflect.defineMetadata(
        'design:paramtypes',
        [CommandService],
        CommandController,
      );
      const module = await Test.createTestingModule({
        imports: [
          ClientsModule.register([
            {
              name: 'COMMAND_SERVICE',
              ...grpcOptions('command', `127.0.0.1:${port}`),
            },
          ]),
        ],
        controllers: [CommandController],
        providers: [CommandService],
      }).compile();
      app = module.createNestApplication();
      await app.init();

      await request(app.getHttpServer())
        .post('/command/finalize')
        .send(payload)
        .expect(201)
        .expect({ shortReference: '000000123' });
      expect(received).toHaveBeenCalledWith(payload);
    } finally {
      await app?.close();
      server.forceShutdown();
    }
  });
});
