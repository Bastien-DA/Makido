import { status } from '@grpc/grpc-js';
import {
  type CreatePaymentRequest,
  type CreatePaymentResponse,
  PAYMENT_SERVICE,
  type PaymentServiceClient,
} from '@makido/contracts';
import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';

@Injectable()
export class PaymentsService implements OnModuleInit {
  private readonly logger = new Logger(PaymentsService.name);
  private grpcPaymentService!: PaymentServiceClient;

  constructor(
    @Inject('PAYMENT_SERVICE') private readonly grpcClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.grpcPaymentService =
      this.grpcClient.getService<PaymentServiceClient>(PAYMENT_SERVICE);
  }

  async create(request: CreatePaymentRequest): Promise<CreatePaymentResponse> {
    try {
      return await firstValueFrom(
        this.grpcPaymentService.createPayment(request).pipe(timeout(15_000)),
      );
    } catch (error: unknown) {
      this.logger.error('Payment creation failed', error);
      if (typeof error === 'object' && error !== null && 'code' in error) {
        switch (error.code) {
          case status.INVALID_ARGUMENT:
            throw new BadRequestException('Invalid payment.');
          case status.FAILED_PRECONDITION:
            throw new ConflictException(
              'A payment is already in progress for this command.',
            );
          case status.UNAVAILABLE:
          case status.DEADLINE_EXCEEDED:
            throw new ServiceUnavailableException(
              'The payment service is unavailable.',
            );
        }
      }
      throw new BadGatewayException('Payment creation failed.');
    }
  }

  async cancel(commandId: string): Promise<void> {
    try {
      await firstValueFrom(
        this.grpcPaymentService
          .cancelPayment({ commandId })
          .pipe(timeout(15_000)),
      );
    } catch (error: unknown) {
      this.logger.error(`Payment cancel of ${commandId} failed`, error);
      if (typeof error === 'object' && error !== null && 'code' in error) {
        switch (error.code) {
          case status.INVALID_ARGUMENT:
            throw new BadRequestException('Invalid command.');
          case status.UNAVAILABLE:
          case status.DEADLINE_EXCEEDED:
            throw new ServiceUnavailableException(
              'The payment service is unavailable.',
            );
        }
      }
      throw new BadGatewayException('Payment cancel failed.');
    }
  }
}
